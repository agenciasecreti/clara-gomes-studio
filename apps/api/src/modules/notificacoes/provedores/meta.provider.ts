import type { MensagemWhatsapp, ProvedorMensagens } from './provedor.js';

export interface ConfigMeta {
  token: string;
  phoneNumberId: string;
  /** Nome do template aprovado por tipo de mensagem (mensagens iniciadas pela empresa exigem template) */
  templates: { CONFIRMACAO: string; LEMBRETE_24H: string };
  idioma: string;
}

/**
 * Adaptador da WhatsApp Cloud API (oficial — RNF03).
 * Com template configurado envia o template com os parâmetros da US03; sem template envia texto
 * (a Meta só entrega texto livre dentro da janela de 24h de atendimento).
 */
export class MetaCloudProvider implements ProvedorMensagens {
  readonly nome = 'meta';

  constructor(
    private readonly config: ConfigMeta,
    private readonly fetchFn: typeof fetch = fetch,
  ) {
    if (!config.token || !config.phoneNumberId) {
      throw new Error('WHATSAPP_TOKEN e WHATSAPP_PHONE_NUMBER_ID são obrigatórios para o provedor "meta"');
    }
  }

  montarCorpo(mensagem: MensagemWhatsapp): Record<string, unknown> {
    const template = this.config.templates[mensagem.tipo];
    if (template) {
      return {
        messaging_product: 'whatsapp',
        to: mensagem.para,
        type: 'template',
        template: {
          name: template,
          language: { code: this.config.idioma },
          components: [{ type: 'body', parameters: mensagem.parametros.map((text) => ({ type: 'text', text })) }],
        },
      };
    }
    return { messaging_product: 'whatsapp', to: mensagem.para, type: 'text', text: { body: mensagem.texto } };
  }

  async enviar(mensagem: MensagemWhatsapp): Promise<{ idMensagem: string }> {
    const resposta = await this.fetchFn(`https://graph.facebook.com/v21.0/${this.config.phoneNumberId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.config.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(this.montarCorpo(mensagem)),
      signal: AbortSignal.timeout(10_000),
    });
    const corpo = (await resposta.json().catch(() => ({}))) as {
      messages?: { id: string }[];
      error?: { message?: string };
    };
    if (!resposta.ok) {
      // Nunca inclui o token na mensagem de erro
      throw new Error(`WhatsApp Cloud API respondeu ${resposta.status}: ${corpo.error?.message ?? 'erro desconhecido'}`);
    }
    return { idMensagem: corpo.messages?.[0]?.id ?? '' };
  }
}
