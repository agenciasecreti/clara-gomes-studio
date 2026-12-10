import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';

const somaRetiradas = (tx: Prisma.TransactionClient, profissionalId: string) =>
  tx.retirada.aggregate({ where: { profissionalId }, _sum: { valor: true } });
const somaComissoes = (tx: Prisma.TransactionClient, profissionalId: string) =>
  tx.agendamento.aggregate({ where: { profissionalId, status: 'CONCLUIDO' }, _sum: { comissaoProf: true } });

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
};
