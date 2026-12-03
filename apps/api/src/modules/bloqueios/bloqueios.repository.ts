import { prisma } from '../../lib/prisma.js';

export const bloqueiosRepository = {
  listarNoPeriodo(inicio: Date, fim: Date) {
    return prisma.bloqueio.findMany({
      where: { inicio: { lt: fim }, fim: { gt: inicio } },
      include: { profissional: { select: { id: true, nome: true } } },
      orderBy: { inicio: 'asc' },
    });
  },
  criar(dados: { profissionalId: string | null; inicio: Date; fim: Date; motivo: string }) {
    return prisma.bloqueio.create({ data: dados, include: { profissional: { select: { id: true, nome: true } } } });
  },
  buscarPorId(id: string) {
    return prisma.bloqueio.findUnique({ where: { id } });
  },
  remover(id: string) {
    return prisma.bloqueio.delete({ where: { id } });
  },
};
