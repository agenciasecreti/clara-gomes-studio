import { mascararWhatsapp } from '../../../domain/regras.js';
import type { MensagemWhatsapp, ProvedorMensagens } from './provedor.js';

/** Provedor simulado: não envia nada de verdade. Usado em desenvolvimento, testes e demonstração. */
export class ConsoleProvider implements ProvedorMensagens {
  readonly nome = 'console';
  private contador = 0;

  constructor(private readonly silencioso = false) {}

  async enviar(mensagem: MensagemWhatsapp): Promise<{ idMensagem: string }> {
    this.contador += 1;
    const idMensagem = `console-${Date.now()}-${this.contador}`;
    if (!this.silencioso) {
      // LGPD: só tipo e número mascarado no log; o texto fica registrado na tabela notificacoes
      console.info(`[WhatsApp simulado] ${mensagem.tipo} para ${mascararWhatsapp(mensagem.para)} (${idMensagem})`);
    }
    return { idMensagem };
  }
}
