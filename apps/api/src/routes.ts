import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { emTeste } from './config/env.js';
import { agendaRouter, publicoRouter } from './modules/agendamentos/agendamentos.controller.js';
import { authRouter } from './modules/auth/auth.controller.js';
import { bloqueiosRouter } from './modules/bloqueios/bloqueios.controller.js';
import { caixaRouter } from './modules/caixa/caixa.controller.js';
import { financeiroRouter } from './modules/financeiro/financeiro.controller.js';
import { profissionaisRouter } from './modules/profissionais/profissionais.controller.js';
import { servicosRouter } from './modules/servicos/servicos.controller.js';

/** Limite de tentativas de login por IP (proteção contra força bruta). */
const limiteLogin = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => emTeste,
  message: { erro: 'Muitas tentativas de login. Tente novamente em alguns minutos.' },
});

/** Mesmo limite para a troca de senha: evita tentativa e erro da senha atual (issue #12). */
const limiteTrocaSenha = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => emTeste,
  message: { erro: 'Muitas tentativas de troca de senha. Tente novamente em alguns minutos.' },
});

export const rotas = Router();

rotas.use('/publico', publicoRouter);
rotas.use('/auth/login', limiteLogin);
rotas.use('/auth/senha', limiteTrocaSenha);
rotas.use('/auth', authRouter);
rotas.use('/servicos', servicosRouter);
rotas.use('/profissionais', profissionaisRouter);
rotas.use('/bloqueios', bloqueiosRouter);
rotas.use('/caixa', caixaRouter);
rotas.use('/', agendaRouter);
rotas.use('/', financeiroRouter);
rotas.use('/', caixaRouter);
