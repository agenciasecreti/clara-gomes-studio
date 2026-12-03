import { Router } from 'express';
import { rota } from '../../http/rota.js';
import { autenticar, exigirPapel } from '../../middlewares/autenticacao.js';
import { financeiroService } from './financeiro.service.js';

export const financeiroRouter = Router();
financeiroRouter.use(autenticar);

/** Balanço do dia (US04) — ADMIN vê tudo; PROFISSIONAL só o próprio repasse. */
financeiroRouter.get(
  '/financeiro/balanco',
  rota(async (req, res) => {
    res.json(await financeiroService.balanco(req.query, req.usuario!));
  }),
);

/** Relatórios básicos (RF07) — somente ADMIN. */
financeiroRouter.get(
  '/relatorios/resumo',
  exigirPapel('ADMIN'),
  rota(async (req, res) => {
    res.json(await financeiroService.resumo(req.query));
  }),
);
