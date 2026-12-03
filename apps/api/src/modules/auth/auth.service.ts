import type { Usuario } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { erros } from '../../http/erros.js';
import { authRepository } from './auth.repository.js';

export const esquemaLogin = z.object({
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido'),
  senha: z.string().min(1, 'Informe a senha'),
});

function usuarioPublico(u: Usuario) {
  return { id: u.id, email: u.email, nome: u.nome, papel: u.papel, profissionalId: u.profissionalId };
}

export const authService = {
  async login(dados: unknown) {
    const { email, senha } = esquemaLogin.parse(dados);
    const usuario = await authRepository.buscarPorEmail(email);
    // Mesma mensagem para e-mail inexistente e senha errada (não revela quais e-mails existem)
    const senhaConfere = usuario ? await bcrypt.compare(senha, usuario.senhaHash) : false;
    if (!usuario || !usuario.ativo || !senhaConfere) throw erros.naoAutenticado('E-mail ou senha inválidos');

    const token = jwt.sign({ papel: usuario.papel, profissionalId: usuario.profissionalId }, env.JWT_SECRET, {
      subject: usuario.id,
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    });
    return { token, usuario: usuarioPublico(usuario) };
  },

  async me(id: string) {
    const usuario = await authRepository.buscarPorId(id);
    if (!usuario || !usuario.ativo) throw erros.naoAutenticado();
    return { usuario: usuarioPublico(usuario) };
  },
};
