import 'dotenv/config';
import { z } from 'zod';

/**
 * Variáveis de ambiente validadas na inicialização.
 * Segredos ficam só no .env (nunca versionado) — ver .env.example e lacuna L19.
 */
const esquema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().int().positive().default(3333),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET precisa ter ao menos 16 caracteres'),
  JWT_EXPIRES_IN: z.string().default('8h'),
  APP_UTC_OFFSET: z
    .string()
    .regex(/^[+-]\d{2}:\d{2}$/, 'Use o formato -03:00')
    .default('-03:00'),
  PERCENTUAL_COMISSAO: z.coerce.number().min(0).max(100).default(40),
  WHATSAPP_PROVIDER: z.enum(['console', 'meta']).default('console'),
  WHATSAPP_TOKEN: z.string().default(''),
  WHATSAPP_PHONE_NUMBER_ID: z.string().default(''),
  WHATSAPP_TEMPLATE_CONFIRMACAO: z.string().default(''),
  WHATSAPP_TEMPLATE_LEMBRETE: z.string().default(''),
  WHATSAPP_TEMPLATE_IDIOMA: z.string().default('pt_BR'),
  NOTIFICACOES_CRON_ATIVO: z
    .string()
    .default('true')
    .transform((v) => v === 'true'),
});

export const env = esquema.parse(process.env);
export const emTeste = env.NODE_ENV === 'test';
