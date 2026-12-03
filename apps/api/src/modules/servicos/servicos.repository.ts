import type { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';

export const servicosRepository = {
  listar(apenasAtivos: boolean) {
    return prisma.servico.findMany({
      where: apenasAtivos ? { ativo: true } : undefined,
      orderBy: [{ categoria: 'asc' }, { nome: 'asc' }],
    });
  },
  buscarPorId(id: string) {
    return prisma.servico.findUnique({ where: { id } });
  },
  criar(dados: Prisma.ServicoCreateInput) {
    return prisma.servico.create({ data: dados });
  },
  atualizar(id: string, dados: Prisma.ServicoUpdateInput) {
    return prisma.servico.update({ where: { id }, data: dados });
  },
};
