import { Router } from 'express';
import { rota } from '../../http/rota.js';
import { autenticar, exigirPapel } from '../../middlewares/autenticacao.js';
import { bloqueiosService } from './bloqueios.service.js';

/** Bloqueios pontuais de agenda (L04) — somente ADMIN. */
export const bloqueiosRouter = Router();
bloqueiosRouter.use(autenticar, exigirPapel('ADMIN'));

bloqueiosRouter.get(
  '/',
  rota(async (req, res) => {
    res.json(await bloqueiosService.listar(req.query.data));
  }),
);

bloqueiosRouter.post(
  '/',
  rota(async (req, res) => {
    res.status(201).json(await bloqueiosService.criar(req.body));
  }),
);

bloqueiosRouter.delete(
  '/:id',
  rota(async (req, res) => {
    await bloqueiosService.remover(req.params.id);
    res.status(204).end();
  }),
);
