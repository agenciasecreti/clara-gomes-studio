import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { emTeste } from '../../config/env.js';
import { rota } from '../../http/rota.js';
import { autenticar, exigirPapel } from '../../middlewares/autenticacao.js';
import { profissionaisService } from '../profissionais/profissionais.service.js';
import { servicosService } from '../servicos/servicos.service.js';
import { agendamentosService } from './agendamentos.service.js';

/** L22 — limite de reservas por IP na rota pública (desligado nos testes automatizados). */
const limiteReservas = rateLimit({
  windowMs: 15 * 60_000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => emTeste,
  message: { erro: 'Muitas tentativas de agendamento. Tente novamente em alguns minutos.' },
});

/** Área pública — sem login (RF01, US01). */
export const publicoRouter = Router();

publicoRouter.get(
  '/servicos',
  rota(async (_req, res) => {
    res.json(await servicosService.listarPublico());
  }),
);

publicoRouter.get(
  '/profissionais',
  rota(async (req, res) => {
    res.json(await profissionaisService.listarPorServico(req.query.servicoId));
  }),
);

publicoRouter.get(
  '/disponibilidade',
  rota(async (req, res) => {
    res.json(await agendamentosService.disponibilidade(req.query));
  }),
);

publicoRouter.post(
  '/agendamentos',
  limiteReservas,
  rota(async (req, res) => {
    res.status(201).json(await agendamentosService.criar(req.body));
  }),
);

/** Área administrativa — agenda (US02) e status (L05). */
export const agendaRouter = Router();
agendaRouter.use(autenticar);

agendaRouter.get(
  '/agenda',
  rota(async (req, res) => {
    res.json(await agendamentosService.agenda(req.query, req.usuario!));
  }),
);

agendaRouter.patch(
  '/agendamentos/:id/status',
  exigirPapel('ADMIN'),
  rota(async (req, res) => {
    res.json(await agendamentosService.alterarStatus(req.params.id, req.body));
  }),
);
