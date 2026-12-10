import { Router } from 'express';
import { rota } from '../../http/rota.js';
import { autenticar } from '../../middlewares/autenticacao.js';
import { authService } from './auth.service.js';

export const authRouter = Router();

authRouter.post(
  '/login',
  rota(async (req, res) => {
    res.json(await authService.login(req.body));
  }),
);

authRouter.get(
  '/me',
  autenticar,
  rota(async (req, res) => {
    res.json(await authService.me(req.usuario!.id));
  }),
);

authRouter.patch(
  '/senha',
  autenticar,
  rota(async (req, res) => {
    await authService.alterarSenha(req.usuario!.id, req.body);
    res.status(204).end();
  }),
);
