import { Router } from 'express';
import { rota } from '../../http/rota.js';
import { autenticar, exigirPapel } from '../../middlewares/autenticacao.js';
import { caixaService } from './caixa.service.js';

/** Caixa individual do profissional (L28). Montado em '/caixa'; todas as rotas exigem login. */
export const caixaRouter = Router();
caixaRouter.use(autenticar);

/** Saldos de todos e pedidos pendentes — somente ADMIN. */
caixaRouter.get(
  '/',
  exigirPapel('ADMIN'),
  rota(async (_req, res) => {
    res.json(await caixaService.visaoGeral());
  }),
);

/** Caixa e extrato de um profissional — ADMIN ou o próprio profissional. */
caixaRouter.get(
  '/profissionais/:id',
  rota(async (req, res) => {
    res.json(await caixaService.caixaDoProfissional(req.params.id, req.usuario!));
  }),
);

/** Repasse do saldo inteiro (fechamento por período) — somente ADMIN. */
caixaRouter.post(
  '/profissionais/:id/repassar',
  exigirPapel('ADMIN'),
  rota(async (req, res) => {
    res.status(201).json(await caixaService.repassar(req.params.id, req.body, req.usuario!));
  }),
);

/** Pedido de saque — o profissional, do próprio caixa. */
caixaRouter.post(
  '/saques',
  rota(async (req, res) => {
    res.status(201).json(await caixaService.solicitar(req.body, req.usuario!));
  }),
);

caixaRouter.post(
  '/saques/:id/cancelar',
  rota(async (req, res) => {
    res.json(await caixaService.cancelar(req.params.id, req.usuario!));
  }),
);

caixaRouter.post(
  '/saques/:id/pagar',
  exigirPapel('ADMIN'),
  rota(async (req, res) => {
    res.json(await caixaService.pagar(req.params.id, req.body, req.usuario!));
  }),
);

caixaRouter.post(
  '/saques/:id/recusar',
  exigirPapel('ADMIN'),
  rota(async (req, res) => {
    res.json(await caixaService.recusar(req.params.id, req.body, req.usuario!));
  }),
);
