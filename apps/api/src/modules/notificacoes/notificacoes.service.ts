import { dataCurta, dataLocal, horaLocal } from '../../lib/tempo.js';
import { notificacoesRepository as repo } from './notificacoes.repository.js';
import type { ProvedorMensagens } from './provedores/provedor.js';

export const MAX_TENTATIVAS = 5;
const ESPERA_ENTRE_TENTATIVAS_MS = 5 * 60_000;

/**
 * Processa a fila de mensagens (L09 — "fila assíncrona de reenvio" da Arquitetura).
 * - Envia as vencidas; em falha reagenda com espera crescente; após MAX_TENTATIVAS marca FALHOU.
 * - Não envia para agendamentos cancelados/faltas, nem lembretes de horários que já passaram.
 */
export async function processarFila(provedor: ProvedorMensagens, agora: Date = new Date(), limite = 20) {
  const resumo = { enviadas: 0, falhas: 0, canceladas: 0 };
  for (const n of await repo.pendentesVencidas(agora, limite)) {
    const a = n.agendamento;
    const agendamentoInvalido = a.status === 'CANCELADO' || a.status === 'NAO_COMPARECEU';
    const lembreteAtrasado = n.tipo === 'LEMBRETE_24H' && a.inicio.getTime() <= agora.getTime();
    if (agendamentoInvalido || lembreteAtrasado) {
      await repo.cancelar(n.id);
      resumo.canceladas += 1;
      continue;
    }
    try {
      const { idMensagem } = await provedor.enviar({
        para: a.cliente.whatsapp,
        texto: n.mensagem,
        tipo: n.tipo,
        parametros: [a.cliente.nome, a.servico.nome, dataCurta(dataLocal(a.inicio)), horaLocal(a.inicio), a.profissional.nome],
      });
      await repo.marcarEnviada(n.id, idMensagem, agora);
      resumo.enviadas += 1;
    } catch (e) {
      const tentativas = n.tentativas + 1;
      const erro = (e instanceof Error ? e.message : String(e)).slice(0, 500);
      if (tentativas >= MAX_TENTATIVAS) {
        await repo.marcarFalha(n.id, tentativas, erro);
      } else {
        await repo.reagendar(n.id, tentativas, erro, new Date(agora.getTime() + tentativas * ESPERA_ENTRE_TENTATIVAS_MS));
      }
      resumo.falhas += 1;
    }
  }
  return resumo;
}
