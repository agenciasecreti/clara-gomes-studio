import { prisma } from '../../lib/prisma.js';

export const financeiroRepository = {
  /** Agendamentos concluídos (= pagos — US04) no período. */
  concluidosNoPeriodo(inicio: Date, fim: Date, profissionalId?: string) {
    return prisma.agendamento.findMany({
      where: { status: 'CONCLUIDO', inicio: { gte: inicio, lt: fim }, ...(profissionalId ? { profissionalId } : {}) },
      include: { profissional: { select: { id: true, nome: true, funcao: true } } },
    });
  },

  servicosMaisVendidos(inicio: Date, fim: Date) {
    return prisma.agendamento.groupBy({
      by: ['servicoId'],
      where: { status: 'CONCLUIDO', inicio: { gte: inicio, lt: fim } },
      _count: { _all: true },
      _sum: { valorFinal: true },
    });
  },

  nomesDosServicos(ids: string[]) {
    return prisma.servico.findMany({ where: { id: { in: ids } }, select: { id: true, nome: true } });
  },
};
