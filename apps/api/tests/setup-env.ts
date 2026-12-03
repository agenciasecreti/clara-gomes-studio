import { config } from 'dotenv';
import { urlDoBancoDeTeste } from './banco-de-teste.js';

// Roda antes de cada arquivo de teste, antes de importar o código da API.
config();
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = urlDoBancoDeTeste();
process.env.WHATSAPP_PROVIDER = 'console'; // testes NUNCA enviam mensagens reais
process.env.NOTIFICACOES_CRON_ATIVO = 'false';
process.env.PERCENTUAL_COMISSAO = '40';
process.env.APP_UTC_OFFSET = '-03:00';
process.env.JWT_SECRET ??= 'segredo-apenas-para-testes-automatizados';
