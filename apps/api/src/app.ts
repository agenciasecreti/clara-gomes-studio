import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { tratarErros } from './middlewares/tratar-erros.js';
import { rotas } from './routes.js';

/** Cria a aplicação Express (separada do listen para os testes usarem com Supertest). */
export function criarApp() {
  const app = express();
  app.set('trust proxy', 1); // atrás do proxy da hospedagem (rate limit por IP real)
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()) }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/saude', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api', rotas);
  app.use('/api', (_req, res) => {
    res.status(404).json({ erro: 'Rota não encontrada' });
  });
  app.use(tratarErros);
  return app;
}
