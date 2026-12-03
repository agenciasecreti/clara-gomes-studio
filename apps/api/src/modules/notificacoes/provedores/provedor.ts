import type { TipoNotificacao } from '@prisma/client';

/** Contrato de envio de mensagens (L12) — isola o provedor externo do resto do sistema. */
export interface MensagemWhatsapp {
  /** Somente dígitos com DDI (ex.: 5583999990000) */
  para: string;
  texto: string;
  tipo: TipoNotificacao;
  /** Parâmetros para templates aprovados: nome, serviço, data, hora, profissional (US03) */
  parametros: string[];
}

export interface ProvedorMensagens {
  readonly nome: string;
  enviar(mensagem: MensagemWhatsapp): Promise<{ idMensagem: string }>;
}
