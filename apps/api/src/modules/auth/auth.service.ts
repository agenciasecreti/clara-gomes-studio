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

/** Issue #12. 72 é o limite do bcrypt: o que passar disso seria ignorado sem aviso. */
export const esquemaTrocaSenha = z
  .object({
    senhaAtual: z.string().min(1, 'Informe a senha atual'),
    novaSenha: z
      .string()
      .min(8, 'A nova senha precisa ter ao menos 8 caracteres')
      .max(72, 'A nova senha pode ter no máximo 72 caracteres'),
  })
  .refine((d) => d.novaSenha !== d.senhaAtual, {
    message: 'A nova senha precisa ser diferente da atual',
    path: ['novaSenha'],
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

  /**
   * Troca a senha do próprio usuário. Senha atual errada responde 400, não 401:
   * no front, 401 significa sessão expirada e encerraria a sessão.
   */
  async alterarSenha(id: string, dados: unknown) {
    const { senhaAtual, novaSenha } = esquemaTrocaSenha.parse(dados);
    const usuario = await authRepository.buscarPorId(id);
    if (!usuario || !usuario.ativo) throw erros.naoAutenticado();
    if (!(await bcrypt.compare(senhaAtual, usuario.senhaHash))) throw erros.validacao('Senha atual incorreta');
    await authRepository.atualizarSenha(id, await bcrypt.hash(novaSenha, 10));
  },

  async me(id: string) {
    const usuario = await authRepository.buscarPorId(id);
    if (!usuario || !usuario.ativo) throw erros.naoAutenticado();
    return { usuario: usuarioPublico(usuario) };
  },
};
