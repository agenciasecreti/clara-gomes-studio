import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';

const somaRetiradas = (tx: Prisma.TransactionClient, profissionalId: string) =>
  tx.retirada.aggregate({ where: { profissionalId }, _sum: { valor: true } });
const somaComissoes = (tx: Prisma.TransactionClient, profissionalId: string) =>
  tx.agendamento.aggregate({ where: { profissionalId, status: 'CONCLUIDO' }, _sum: { comissaoProf: true } });

const somaPendentes = (tx: Prisma.TransactionClient, profissionalId: string) =>
  tx.pedidoSaque.aggregate({ where: { profissionalId, status: 'PENDENTE' }, _sum: { valor: true } });

const incluirPedido = {
  profissional: { select: { id: true, nome: true, funcao: true } },
  decididoPor: { select: { nome: true } },
} as const;

/** Saldo = Σ comissões dos concluídos (= pagos — US04) − Σ retiradas. */
async function saldoDe(tx: Prisma.TransactionClient, profissionalId: string) {
  const [c, r] = await Promise.all([somaComissoes(tx, profissionalId), somaRetiradas(tx, profissionalId)]);
  const comissoes = new Prisma.Decimal(c._sum.comissaoProf ?? 0);
  const retiradas = new Prisma.Decimal(r._sum.valor ?? 0);
  return { comissoes, retiradas, saldo: comissoes.minus(retiradas) };
}

export const caixaRepository = {
  profissional(id: string) {
    return prisma.profissional.findUnique({ where: { id }, select: { id: true, nome: true, funcao: true, ativo: true, ordem: true } });
  },

  profissionais(somenteId?: string) {
    return prisma.profissional.findMany({
      where: somenteId ? { id: somenteId } : {},
      select: { id: true, nome: true, funcao: true, ativo: true },
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
    });
  },

  comissoesPorProfissional() {
    return prisma.agendamento.groupBy({ by: ['profissionalId'], where: { status: 'CONCLUIDO' }, _sum: { comissaoProf: true } });
  },

  retiradasPorProfissional() {
    return prisma.retirada.groupBy({ by: ['profissionalId'], _sum: { valor: true } });
  },

  saldo(profissionalId: string) {
    return saldoDe(prisma, profissionalId);
  },

  comissoesDoProfissional(profissionalId: string) {
    return prisma.agendamento.findMany({
      where: { profissionalId, status: 'CONCLUIDO' },
      select: { inicio: true, comissaoProf: true },
      orderBy: { inicio: 'desc' },
    });
  },

  retiradasDoProfissional(profissionalId: string) {
    return prisma.retirada.findMany({
      where: { profissionalId },
      include: { usuario: { select: { nome: true } } },
      orderBy: { registradaEm: 'desc' },
    });
  },

  /**
   * Registra a retirada sem deixar o saldo negativo, mesmo com acessos simultâneos:
   * 1. trava a linha do profissional (SELECT ... FOR UPDATE, mesmo padrão da L11);
   * 2. recalcula o saldo já com as retiradas que foram confirmadas antes;
   * 3. grava só se o valor couber no saldo. Devolve `null` + saldo quando não couber.
   */
  registrarComTrava(d: { profissionalId: string; valor: Prisma.Decimal; observacao: string | null; usuarioId: string }) {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM profissionais WHERE id = ${d.profissionalId} FOR UPDATE`;
      const { saldo } = await saldoDe(tx, d.profissionalId);
      if (d.valor.greaterThan(saldo)) return { retirada: null, saldo };
      const retirada = await tx.retirada.create({
        data: { profissionalId: d.profissionalId, valor: d.valor, observacao: d.observacao, registradaPor: d.usuarioId },
      });
      return { retirada, saldo: saldo.minus(d.valor) };
    });
  },

  remover(id: string) {
    return prisma.retirada.deleteMany({ where: { id } });
  },

  // ---------- Pedidos de saque (L28) ----------

  /** Saldo do caixa, valor reservado por pedidos pendentes e disponível para novos pedidos. */
  async disponivel(profissionalId: string) {
    return disponivelDe(prisma, profissionalId);
  },

  pendentesPorProfissional() {
    return prisma.pedidoSaque.groupBy({ by: ['profissionalId'], where: { status: 'PENDENTE' }, _sum: { valor: true } });
  },

  pedidosPendentes() {
    return prisma.pedidoSaque.findMany({ where: { status: 'PENDENTE' }, include: incluirPedido, orderBy: { solicitadoEm: 'asc' } });
  },

  pedidosDoProfissional(profissionalId: string, limite: number) {
    return prisma.pedidoSaque.findMany({ where: { profissionalId }, include: incluirPedido, orderBy: { solicitadoEm: 'desc' }, take: limite });
  },

  pedido(id: string) {
    return prisma.pedidoSaque.findUnique({ where: { id }, include: incluirPedido });
  },

  /** Retirada que veio de um pedido pago (não pode ser excluída solta). */
  pedidoDaRetirada(retiradaId: string) {
    return prisma.pedidoSaque.findUnique({ where: { retiradaId }, select: { id: true } });
  },

  /**
   * Cria o pedido sem ultrapassar o disponível, mesmo com pedidos simultâneos:
   * trava a linha do profissional (padrão da L11) e recalcula o disponível na transação.
   */
  solicitarComTrava(d: { profissionalId: string; valor: Prisma.Decimal; observacao: string | null }) {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM profissionais WHERE id = ${d.profissionalId} FOR UPDATE`;
      const { disponivel } = await disponivelDe(tx, d.profissionalId);
      if (d.valor.greaterThan(disponivel)) return { pedido: null, disponivel };
      const pedido = await tx.pedidoSaque.create({
        data: { profissionalId: d.profissionalId, valor: d.valor, observacao: d.observacao },
        include: incluirPedido,
      });
      return { pedido, disponivel: disponivel.minus(d.valor) };
    });
  },

  /**
   * Paga o pedido: com a linha do profissional travada, confere se o pedido ainda está PENDENTE e se o
   * saldo cobre o valor (uma retirada direta pode ter consumido o saldo), grava a Retirada e liga ao pedido.
   */
  pagarComTrava(d: { pedidoId: string; profissionalId: string; usuarioId: string; observacao: string | null }) {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM profissionais WHERE id = ${d.profissionalId} FOR UPDATE`;
      const pedido = await tx.pedidoSaque.findUnique({ where: { id: d.pedidoId } });
      if (!pedido || pedido.status !== 'PENDENTE') return { resultado: 'JA_DECIDIDO' as const };
      const { saldo } = await saldoDe(tx, d.profissionalId);
      if (pedido.valor.greaterThan(saldo)) return { resultado: 'SEM_SALDO' as const, saldo };
      const retirada = await tx.retirada.create({
        data: {
          profissionalId: d.profissionalId,
          valor: pedido.valor,
          observacao: d.observacao ?? pedido.observacao ?? 'Pedido de saque',
          registradaPor: d.usuarioId,
        },
      });
      await tx.pedidoSaque.update({
        where: { id: pedido.id },
        data: { status: 'PAGO', decididoEm: new Date(), decididoPorId: d.usuarioId, retiradaId: retirada.id },
      });
      return { resultado: 'PAGO' as const };
    });
  },

  /** Recusa ou cancela, só se o pedido ainda estiver PENDENTE. Devolve false se já foi decidido. */
  async encerrar(id: string, d: { status: 'RECUSADO' | 'CANCELADO'; usuarioId: string; motivoRecusa?: string }) {
    const r = await prisma.pedidoSaque.updateMany({
      where: { id, status: 'PENDENTE' },
      data: { status: d.status, decididoEm: new Date(), decididoPorId: d.usuarioId, motivoRecusa: d.motivoRecusa ?? null },
    });
    return r.count === 1;
  },
};

async function disponivelDe(tx: Prisma.TransactionClient, profissionalId: string) {
  const [{ saldo }, p] = await Promise.all([saldoDe(tx, profissionalId), somaPendentes(tx, profissionalId)]);
  const emAnalise = new Prisma.Decimal(p._sum.valor ?? 0);
  return { saldo, emAnalise, disponivel: saldo.minus(emAnalise) };
}
