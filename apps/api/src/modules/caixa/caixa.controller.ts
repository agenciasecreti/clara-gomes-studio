import { Router } from 'express';
import { rota } from '../../http/rota.js';
import { autenticar, exigirPapel } from '../../middlewares/autenticacao.js';
import { caixaService } from './caixa.service.js';

/**
 * Caixa por profissional (issue #24). Montado em '/': autenticação por rota (DEF-01).
 * ADMIN vê e movimenta todos os caixas; PROFISSIONAL só consulta o próprio.
 */
export const caixaRouter = Router();

caixaRouter.get(
  '/financeiro/caixas',
  autenticar,
  rota(async (req, res) => {
    res.json(await caixaService.listar(req.usuario!));
  }),
);

caixaRouter.get(
  '/financeiro/caixas/:profissionalId/extrato',
  autenticar,
  rota(async (req, res) => {
    res.json(await caixaService.extrato(req.params.profissionalId, req.usuario!));
  }),
);

caixaRouter.post(
  '/financeiro/caixas/:profissionalId/retiradas',
  autenticar,
  exigirPapel('ADMIN'),
  rota(async (req, res) => {
    res.status(201).json(await caixaService.registrarRetirada(req.params.profissionalId, req.body, req.usuario!));
  }),
);

caixaRouter.delete(
  '/financeiro/retiradas/:id',
  autenticar,
  exigirPapel('ADMIN'),
  rota(async (req, res) => {
    await caixaService.removerRetirada(req.params.id);
    res.status(204).end();
  }),
);

// ---------- Pedidos de saque (L28) ----------

/** ADMIN: pendentes de todos. PROFISSIONAL: resumo e histórico dos próprios pedidos. */
caixaRouter.get(
  '/financeiro/pedidos-saque',
  autenticar,
  rota(async (req, res) => {
    res.json(await caixaService.pedidos(req.usuario!));
  }),
);

/** O profissional pede saque do próprio caixa. */
caixaRouter.post(
  '/financeiro/pedidos-saque',
  autenticar,
  rota(async (req, res) => {
    res.status(201).json(await caixaService.solicitarSaque(req.body, req.usuario!));
  }),
);

caixaRouter.post(
  '/financeiro/pedidos-saque/:id/cancelar',
  autenticar,
  rota(async (req, res) => {
    res.json(await caixaService.cancelarPedido(req.params.id, req.usuario!));
  }),
);

caixaRouter.post(
  '/financeiro/pedidos-saque/:id/pagar',
  autenticar,
  exigirPapel('ADMIN'),
  rota(async (req, res) => {
    res.json(await caixaService.pagarPedido(req.params.id, req.body, req.usuario!));
  }),
);

caixaRouter.post(
  '/financeiro/pedidos-saque/:id/recusar',
  autenticar,
  exigirPapel('ADMIN'),
  rota(async (req, res) => {
    res.json(await caixaService.recusarPedido(req.params.id, req.body, req.usuario!));
  }),
);
