import { prisma } from '../../lib/prisma.js';

export const authRepository = {
  buscarPorEmail(email: string) {
    return prisma.usuario.findUnique({ where: { email } });
  },
  buscarPorId(id: string) {
    return prisma.usuario.findUnique({ where: { id } });
  },
};
