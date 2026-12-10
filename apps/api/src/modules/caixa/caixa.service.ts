import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { erros } from '../../http/erros.js';
import { dinheiro } from '../../http/formatar.js';
import { caixaRepository as repo, type Totais } from './caixa.repository.js';

type Usuario = { id: string; papel: string; profissionalId: string | null };
type SaqueComRelacoes = NonNullable<Awaited<ReturnType<typeof repo.buscarSaque>>>;

/** Quantos créditos e saques entram no extrato (os mais recentes). */
const LIMITE_EXTRATO = 30;

const valorEmReais = z.coerce
  .number({ invalid_type_error: 'Valor inválido' })
  .positive('O valor deve ser maior que zero')
  .max(99_999_999)
  .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'Use no máximo 2 casas decimais');
const observacao = z.string().trim().max(200, 'No máximo 200 caracteres').optional();
const forma = z.enum(['PIX', 'DINHEIRO'], { errorMap: () => ({ message: 'Informe a forma de pagamento (PIX ou DINHEIRO)' }) });

const esquemaSolicitar = z.object({ valor: valorEmReais, observacao });
const esquemaPagar = z.object({ forma, observacao });
const esquemaRecusar = z.object({ motivo: z.string().trim().min(3, 'Informe o motivo da recusa').max(200) });

function resumo(t: Totais) {
  const saldo = t.creditos.minus(t.pagos);
  return {
    totalCreditos: dinheiro(t.creditos),
    totalPago: dinheiro(t.pagos),
    saldo: dinheiro(saldo),
    emAberto: dinheiro(t.emAberto),
    disponivel: dinheiro(saldo.minus(t.emAberto)),
  };
}

function serializarSaque(s: SaqueComRelacoes) {
  return {
    id: s.id,
    profissional: s.profissional,
    valor: dinheiro(s.valor),
    status: s.status,
    forma: s.forma,
    observacao: s.observacao,
    solicitadoEm: s.solicitadoEm.toISOString(),
    decididoEm: s.decididoEm?.toISOString() ?? null,
    decididoPor: s.decididoPor,
  };
}

/** ADMIN acessa qualquer caixa; PROFISSIONAL só o próprio. */
function garantirAcesso(usuario: Usuario, profissionalId: string) {
  if (usuario.papel !== 'ADMIN' && usuario.profissionalId !== profissionalId) {
    throw erros.proibido('Você só pode ver o seu próprio caixa');
  }
}

async function profissionalOu404(id: string) {
  const p = await repo.buscarProfissional(id);
  if (!p) throw erros.naoEncontrado('Profissional não encontrado');
  return p;
}

async function saqueOu404(id: string) {
  const s = await repo.buscarSaque(id);
  if (!s) throw erros.naoEncontrado('Saque não encontrado');
  return s;
}

const SEM_SALDO = 'Valor maior que o saldo disponível';

export const caixaService = {
  /** Visão da administradora: saldo de cada profissional e pedidos de saque pendentes. */
  async visaoGeral() {
    const [todos, pendentes] = await Promise.all([repo.totaisDeTodos(), repo.saquesPendentes()]);
    return {
      profissionais: todos
        // Inativos só aparecem se ainda houver algo a acertar
        .filter((p) => p.profissional.ativo || !p.totais.creditos.minus(p.totais.pagos).isZero())
        .map((p) => ({ profissional: p.profissional, ...resumo(p.totais) })),
      pendentes: pendentes.map(serializarSaque),
    };
  },

  /** Caixa de um profissional: totais e extrato (créditos por atendimento e saques), mais recentes primeiro. */
  async caixaDoProfissional(profissionalId: string, usuario: Usuario) {
    garantirAcesso(usuario, profissionalId);
    const profissional = await profissionalOu404(profissionalId);
    const [totais, creditos, saques] = await Promise.all([
      repo.totais(profissionalId),
      repo.creditosRecentes(profissionalId, LIMITE_EXTRATO),
      repo.saquesRecentes(profissionalId, LIMITE_EXTRATO),
    ]);
    const extrato = [
      ...creditos.map((c) => ({
        tipo: 'CREDITO' as const,
        id: c.id,
        data: (c.concluidoEm ?? c.inicio).toISOString(),
        descricao: c.servico.nome,
        valor: dinheiro(c.comissaoProf),
        valorServico: dinheiro(c.valorFinal),
      })),
      ...saques.map((s) => ({ tipo: 'SAQUE' as const, ...serializarSaque(s), data: s.solicitadoEm.toISOString() })),
    ]
      .sort((a, b) => b.data.localeCompare(a.data))
      .slice(0, LIMITE_EXTRATO);
    return { profissional, ...resumo(totais), extrato };
  },

  /** PROFISSIONAL pede um saque de até o disponível (saque parcial, sem mínimo — L28). */
  async solicitar(dados: unknown, usuario: Usuario) {
    if (!usuario.profissionalId) {
      throw erros.proibido('Só o profissional pode solicitar saque do próprio caixa');
    }
    const { valor, observacao } = esquemaSolicitar.parse(dados);
    const criado = await repo.criarComTrava({
      profissionalId: usuario.profissionalId,
      valor: new Prisma.Decimal(valor.toFixed(2)),
      status: 'SOLICITADO',
      observacao: observacao || undefined,
    });
    if (!criado) throw erros.regraDeNegocio(SEM_SALDO);
    return serializarSaque(criado);
  },

  /** O próprio profissional desiste do pedido enquanto ele está em aberto. */
  async cancelar(id: string, usuario: Usuario) {
    const saque = await saqueOu404(id);
    if (usuario.profissionalId !== saque.profissionalId) throw erros.proibido('Você só pode cancelar os seus pedidos');
    return this.decidir(id, { status: 'CANCELADO', decididoPorId: usuario.id });
  },

  /** ADMIN marca como pago (etapa única — L28). */
  async pagar(id: string, dados: unknown, usuario: Usuario) {
    const { forma, observacao } = esquemaPagar.parse(dados);
    await saqueOu404(id);
    return this.decidir(id, { status: 'PAGO', forma, observacao: observacao || undefined, decididoPorId: usuario.id });
  },

  /** ADMIN recusa com motivo; o valor volta para o disponível. */
  async recusar(id: string, dados: unknown, usuario: Usuario) {
    const { motivo } = esquemaRecusar.parse(dados);
    await saqueOu404(id);
    return this.decidir(id, { status: 'RECUSADO', observacao: motivo, decididoPorId: usuario.id });
  },

  async decidir(id: string, dados: Parameters<typeof repo.decidir>[1]) {
    const mudou = await repo.decidir(id, dados);
    if (!mudou) throw erros.conflito('Este pedido já foi decidido');
    return serializarSaque(await saqueOu404(id));
  },

  /** ADMIN repassa todo o disponível de uma vez (fechamento por período — L28): grava um saque já PAGO. */
  async repassar(profissionalId: string, dados: unknown, usuario: Usuario) {
    const { forma, observacao } = esquemaPagar.parse(dados);
    await profissionalOu404(profissionalId);
    const criado = await repo.criarComTrava({
      profissionalId,
      valor: null,
      status: 'PAGO',
      forma,
      observacao: observacao || undefined,
      decididoPorId: usuario.id,
    });
    if (!criado) throw erros.regraDeNegocio('Não há saldo disponível para repassar');
    return serializarSaque(criado);
  },
};
