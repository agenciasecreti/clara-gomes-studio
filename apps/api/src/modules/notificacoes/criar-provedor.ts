import { env } from '../../config/env.js';
import { ConsoleProvider } from './provedores/console.provider.js';
import { MetaCloudProvider } from './provedores/meta.provider.js';
import type { ProvedorMensagens } from './provedores/provedor.js';

/** Escolhe o provedor pela variável WHATSAPP_PROVIDER (L12). */
export function criarProvedor(): ProvedorMensagens {
  if (env.WHATSAPP_PROVIDER === 'meta') {
    return new MetaCloudProvider({
      token: env.WHATSAPP_TOKEN,
      phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID,
      templates: { CONFIRMACAO: env.WHATSAPP_TEMPLATE_CONFIRMACAO, LEMBRETE_24H: env.WHATSAPP_TEMPLATE_LEMBRETE },
      idioma: env.WHATSAPP_TEMPLATE_IDIOMA,
    });
  }
  return new ConsoleProvider();
}
