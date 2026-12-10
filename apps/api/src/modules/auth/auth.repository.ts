import { prisma } from '../../lib/prisma.js';

export const authRepository = {
  buscarPorEmail(email: string) {
    return prisma.usuario.findUnique({ where: { email } });
  },
  buscarPorId(id: string) {
    return prisma.usuario.findUnique({ where: { id } });
  },
  atualizarSenha(id: string, senhaHash: string) {
    return prisma.usuario.update({ where: { id }, data: { senhaHash } });
  },
};
