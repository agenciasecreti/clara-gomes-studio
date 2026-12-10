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
