import { criarApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { criarProvedor } from './modules/notificacoes/criar-provedor.js';
import { iniciarJobNotificacoes } from './modules/notificacoes/notificacoes.job.js';

const app = criarApp();
const servidor = app.listen(env.PORT, () => {
  console.info(`API do Clara Gomes Studio em http://localhost:${env.PORT}/api`);
});

const provedor = criarProvedor();
const job = env.NOTIFICACOES_CRON_ATIVO ? iniciarJobNotificacoes(provedor) : null;
console.info(`WhatsApp: provedor "${provedor.nome}"; fila de mensagens ${job ? 'ativa' : 'desligada'}`);

async function encerrar() {
  job?.stop();
  servidor.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
