import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { erros } from '../../http/erros.js';
import { dinheiro } from '../../http/formatar.js';
import { dataLocal } from '../../lib/tempo.js';
import { caixaRepository as repo } from './caixa.repository.js';

type UsuarioLogado = { id: string; papel: string; profissionalId: string | null };

const esquemaRetirada = z.object({
  valor: z.coerce
    .number({ invalid_type_error: 'Valor inválido' })
    .positive('O valor deve ser maior que zero')
    .max(99_999_999)
    .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'Use no máximo 2 casas decimais'),
  observacao: z
    .string()
    .trim()
    .max(200, 'Observação com no máximo 200 caracteres')
    .optional()
    .nullable()
    .transform((v) => v || null),
});

const esquemaPedido = esquemaRetirada;
const esquemaPagarPedido = z.object({
  observacao: z.string().trim().max(200, 'Observação com no máximo 200 caracteres').optional().nullable().transform((v) => v || null),
});
const esquemaRecusa = z.object({
  motivo: z.string({ required_error: 'Informe o motivo da recusa' }).trim().min(3, 'Informe o motivo da recusa').max(200),
});

/** Quantos pedidos o profissional vê no histórico. */
const LIMITE_PEDIDOS = 20;

type PedidoComRelacoes = NonNullable<Awaited<ReturnType<typeof repo.pedido>>>;

function serializarPedido(p: PedidoComRelacoes) {
  return {
    id: p.id,
    profissional: p.profissional,
    valor: dinheiro(p.valor),
    status: p.status,
    observacao: p.observacao,
    motivoRecusa: p.motivoRecusa,
    solicitadoEm: p.solicitadoEm.toISOString(),
    decididoEm: p.decididoEm?.toISOString() ?? null,
    decididoPor: p.decididoPor?.nome ?? null,
  };
}

/** "1234.50" → "1234,50" para mensagens ao usuário. */
const reais = (valor: Prisma.Decimal) => `R$ ${dinheiro(valor).replace('.', ',')}`;

/** O profissional só enxerga o próprio caixa; o ADMIN enxerga todos. */
function garantirAcesso(usuario: UsuarioLogado, profissionalId: string) {
  if (usuario.papel !== 'ADMIN' && usuario.profissionalId !== profissionalId) {
    throw erros.proibido('Você só pode ver o seu próprio caixa');
  }
}

export const caixaService = {
  /** Saldo de cada profissional (issue #24). PROFISSIONAL recebe só o próprio. */
  async listar(usuario: UsuarioLogado) {
    const somenteProprio = usuario.papel !== 'ADMIN';
    if (somenteProprio && !usuario.profissionalId) return [];

    const [profissionais, comissoes, retiradas, pendentes] = await Promise.all([
      repo.profissionais(somenteProprio ? usuario.profissionalId! : undefined),
      repo.comissoesPorProfissional(),
      repo.retiradasPorProfissional(),
      repo.pendentesPorProfissional(),
    ]);
    const somaP = new Map(pendentes.map((p) => [p.profissionalId, new Prisma.Decimal(p._sum.valor ?? 0)]));
    const somaC = new Map(comissoes.map((c) => [c.profissionalId, new Prisma.Decimal(c._sum.comissaoProf ?? 0)]));
    const somaR = new Map(retiradas.map((r) => [r.profissionalId, new Prisma.Decimal(r._sum.valor ?? 0)]));

    return profissionais
      .map((p) => {
        const totalComissoes = somaC.get(p.id) ?? new Prisma.Decimal(0);
        const totalRetiradas = somaR.get(p.id) ?? new Prisma.Decimal(0);
        return { p, totalComissoes, totalRetiradas, saldo: totalComissoes.minus(totalRetiradas) };
      })
      .filter((x) => x.p.ativo || !x.saldo.isZero()) // inativos só aparecem se ainda houver o que pagar
      .map(({ p, totalComissoes, totalRetiradas, saldo }) => ({
        profissional: { id: p.id, nome: p.nome, funcao: p.funcao, ativo: p.ativo },
        totalComissoes: dinheiro(totalComissoes),
        totalRetiradas: dinheiro(totalRetiradas),
        saldo: dinheiro(saldo),
        // L28: valor reservado por pedidos de saque pendentes
        emAnalise: dinheiro(somaP.get(p.id) ?? 0),
      }));
  },

  /** Extrato: comissões agrupadas por dia do atendimento + retiradas, do mais recente ao mais antigo. */
  async extrato(profissionalId: string, usuario: UsuarioLogado) {
    garantirAcesso(usuario, profissionalId);
    const profissional = await repo.profissional(profissionalId);
    if (!profissional) throw erros.naoEncontrado('Profissional não encontrado');

    const [comissoes, retiradas, totais] = await Promise.all([
      repo.comissoesDoProfissional(profissionalId),
      repo.retiradasDoProfissional(profissionalId),
      repo.saldo(profissionalId),
    ]);

    const porDia = new Map<string, { atendimentos: number; valor: Prisma.Decimal }>();
    for (const a of comissoes) {
      const dia = dataLocal(a.inicio);
      const atual = porDia.get(dia) ?? { atendimentos: 0, valor: new Prisma.Decimal(0) };
      atual.atendimentos += 1;
      atual.valor = atual.valor.plus(a.comissaoProf);
      porDia.set(dia, atual);
    }

    const movimentos = [
      ...[...porDia].map(([data, d]) => ({ tipo: 'COMISSAO' as const, data, atendimentos: d.atendimentos, valor: dinheiro(d.valor) })),
      ...retiradas.map((r) => ({
        tipo: 'RETIRADA' as const,
        id: r.id,
        data: dataLocal(r.registradaEm),
        registradaEm: r.registradaEm.toISOString(),
        valor: dinheiro(r.valor),
        observacao: r.observacao,
        registradaPor: r.usuario?.nome ?? null,
      })),
    ].sort((a, b) => b.data.localeCompare(a.data) || (a.tipo === b.tipo ? 0 : a.tipo === 'RETIRADA' ? -1 : 1));

    return {
      profissional: { id: profissional.id, nome: profissional.nome, funcao: profissional.funcao, ativo: profissional.ativo },
      totalComissoes: dinheiro(totais.comissoes),
      totalRetiradas: dinheiro(totais.retiradas),
      saldo: dinheiro(totais.saldo),
      movimentos,
    };
  },

  /** Registra uma retirada (pagamento ao profissional). Nunca deixa o saldo negativo. */
  async registrarRetirada(profissionalId: string, corpo: unknown, usuario: UsuarioLogado) {
    const d = esquemaRetirada.parse(corpo);
    const profissional = await repo.profissional(profissionalId);
    if (!profissional) throw erros.naoEncontrado('Profissional não encontrado');

    const valor = new Prisma.Decimal(d.valor.toFixed(2));
    const { retirada, saldo } = await repo.registrarComTrava({ profissionalId, valor, observacao: d.observacao, usuarioId: usuario.id });
    if (!retirada) {
      throw erros.conflito(`Saldo insuficiente: o caixa de ${profissional.nome} tem ${reais(saldo)} disponível.`);
    }
    return {
      id: retirada.id,
      profissionalId,
      valor: dinheiro(retirada.valor),
      observacao: retirada.observacao,
      registradaEm: retirada.registradaEm.toISOString(),
      saldo: dinheiro(saldo),
    };
  },

  /** Exclui uma retirada lançada por engano (o valor volta ao saldo). */
  async removerRetirada(id: string) {
    // L28: a retirada de um pedido pago faz parte do histórico do pedido.
    if (await repo.pedidoDaRetirada(id)) {
      throw erros.conflito('Esta retirada veio de um pedido de saque pago e não pode ser excluída.');
    }
    const { count } = await repo.remover(id);
    if (count === 0) throw erros.naoEncontrado('Retirada não encontrada');
  },

  // ---------- Pedidos de saque (L28) ----------

  /**
   * ADMIN: pedidos pendentes de todos os profissionais.
   * PROFISSIONAL: o próprio resumo (saldo, em análise, disponível) e o histórico recente dos seus pedidos.
   */
  async pedidos(usuario: UsuarioLogado) {
    if (usuario.papel === 'ADMIN') {
      return { resumo: null, pedidos: (await repo.pedidosPendentes()).map(serializarPedido) };
    }
    if (!usuario.profissionalId) return { resumo: null, pedidos: [] };
    const [t, pedidos] = await Promise.all([
      repo.disponivel(usuario.profissionalId),
      repo.pedidosDoProfissional(usuario.profissionalId, LIMITE_PEDIDOS),
    ]);
    return {
      resumo: { saldo: dinheiro(t.saldo), emAnalise: dinheiro(t.emAnalise), disponivel: dinheiro(t.disponivel) },
      pedidos: pedidos.map(serializarPedido),
    };
  },

  /** O profissional pede um saque de até o disponível (parcial, sem mínimo). */
  async solicitarSaque(corpo: unknown, usuario: UsuarioLogado) {
    if (!usuario.profissionalId) throw erros.proibido('Só o profissional pode pedir saque do próprio caixa');
    const d = esquemaPedido.parse(corpo);
    const valor = new Prisma.Decimal(d.valor.toFixed(2));
    const { pedido, disponivel } = await repo.solicitarComTrava({ profissionalId: usuario.profissionalId, valor, observacao: d.observacao });
    if (!pedido) throw erros.conflito(`Valor maior que o disponível (${reais(disponivel)}).`);
    return serializarPedido(pedido);
  },

  /** O próprio profissional desiste do pedido enquanto ele está pendente. */
  async cancelarPedido(id: string, usuario: UsuarioLogado) {
    const pedido = await repo.pedido(id);
    if (!pedido) throw erros.naoEncontrado('Pedido não encontrado');
    if (pedido.profissionalId !== usuario.profissionalId) throw erros.proibido('Você só pode cancelar os seus pedidos');
    if (!(await repo.encerrar(id, { status: 'CANCELADO', usuarioId: usuario.id }))) throw erros.conflito('Este pedido já foi decidido');
    return serializarPedido((await repo.pedido(id))!);
  },

  /** ADMIN paga o pedido em uma etapa: vira uma retirada no caixa. */
  async pagarPedido(id: string, corpo: unknown, usuario: UsuarioLogado) {
    const { observacao } = esquemaPagarPedido.parse(corpo ?? {});
    const pedido = await repo.pedido(id);
    if (!pedido) throw erros.naoEncontrado('Pedido não encontrado');
    const r = await repo.pagarComTrava({ pedidoId: id, profissionalId: pedido.profissionalId, usuarioId: usuario.id, observacao });
    if (r.resultado === 'JA_DECIDIDO') throw erros.conflito('Este pedido já foi decidido');
    if (r.resultado === 'SEM_SALDO') {
      throw erros.conflito(`Saldo insuficiente: o caixa de ${pedido.profissional.nome} tem ${reais(r.saldo)} disponível.`);
    }
    return serializarPedido((await repo.pedido(id))!);
  },

  /** ADMIN recusa com motivo; o valor volta para o disponível do profissional. */
  async recusarPedido(id: string, corpo: unknown, usuario: UsuarioLogado) {
    const { motivo } = esquemaRecusa.parse(corpo ?? {});
    if (!(await repo.pedido(id))) throw erros.naoEncontrado('Pedido não encontrado');
    if (!(await repo.encerrar(id, { status: 'RECUSADO', usuarioId: usuario.id, motivoRecusa: motivo }))) {
      throw erros.conflito('Este pedido já foi decidido');
    }
    return serializarPedido((await repo.pedido(id))!);
  },
};
