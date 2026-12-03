import { Router } from 'express';
import { rota } from '../../http/rota.js';
import { autenticar, exigirPapel } from '../../middlewares/autenticacao.js';
import { servicosService } from './servicos.service.js';

/** Rotas administrativas do catálogo (US05 — somente ADMIN). */
export const servicosRouter = Router();
servicosRouter.use(autenticar, exigirPapel('ADMIN'));

servicosRouter.get(
  '/',
  rota(async (_req, res) => {
    res.json(await servicosService.listarTodos());
  }),
);

servicosRouter.post(
  '/',
  rota(async (req, res) => {
    res.status(201).json(await servicosService.criar(req.body));
  }),
);

servicosRouter.put(
  '/:id',
  rota(async (req, res) => {
    res.json(await servicosService.atualizar(req.params.id, req.body));
  }),
);

servicosRouter.delete(
  '/:id',
  rota(async (req, res) => {
    await servicosService.inativar(req.params.id);
    res.status(204).end();
  }),
);
