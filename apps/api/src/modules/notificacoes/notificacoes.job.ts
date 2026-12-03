import cron from 'node-cron';
import { processarFila } from './notificacoes.service.js';
import type { ProvedorMensagens } from './provedores/provedor.js';

/** Job que roda a cada minuto e envia a fila (RN03). A API precisa ficar sempre ativa (L26). */
export function iniciarJobNotificacoes(provedor: ProvedorMensagens) {
  let emExecucao = false;
  return cron.schedule('* * * * *', async () => {
    if (emExecucao) return; // evita execuções sobrepostas
    emExecucao = true;
    try {
      const resumo = await processarFila(provedor);
      if (resumo.enviadas || resumo.falhas || resumo.canceladas) console.info('[notificações]', resumo);
    } catch (e) {
      console.error('[notificações] erro no job:', e instanceof Error ? e.message : e);
    } finally {
      emExecucao = false;
    }
  });
}
