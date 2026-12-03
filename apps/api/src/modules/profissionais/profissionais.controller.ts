import { Router } from 'express';
import { rota } from '../../http/rota.js';
import { autenticar, exigirPapel } from '../../middlewares/autenticacao.js';
import { profissionaisService } from './profissionais.service.js';

/** Profissionais, serviços que prestam e horários (RF03, PB-03). */
export const profissionaisRouter = Router();
profissionaisRouter.use(autenticar);

// Leitura liberada aos dois papéis (o front usa a lista no filtro da agenda)
profissionaisRouter.get(
  '/',
  rota(async (_req, res) => {
    res.json(await profissionaisService.listarTodos());
  }),
);

profissionaisRouter.post(
  '/',
  exigirPapel('ADMIN'),
  rota(async (req, res) => {
    res.status(201).json(await profissionaisService.criar(req.body));
  }),
);

profissionaisRouter.put(
  '/:id',
  exigirPapel('ADMIN'),
  rota(async (req, res) => {
    res.json(await profissionaisService.atualizar(req.params.id, req.body));
  }),
);

profissionaisRouter.delete(
  '/:id',
  exigirPapel('ADMIN'),
  rota(async (req, res) => {
    await profissionaisService.inativar(req.params.id);
    res.status(204).end();
  }),
);
