import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConsoleProvider } from '../../src/modules/notificacoes/provedores/console.provider.js';
import { MetaCloudProvider } from '../../src/modules/notificacoes/provedores/meta.provider.js';
import type { MensagemWhatsapp } from '../../src/modules/notificacoes/provedores/provedor.js';

const mensagem: MensagemWhatsapp = {
  para: '5583900000001',
  texto: 'Olá, Cliente Teste!',
  tipo: 'LEMBRETE_24H',
  parametros: ['Cliente Teste', 'Pé e Mão', '05/12', '09:00', 'Ana'],
};

afterEach(() => vi.restoreAllMocks());

describe('L12 — provedores de mensagem (nenhum envio real nos testes)', () => {
  it('ConsoleProvider não registra o número completo nem o texto no log (LGPD)', async () => {
    const log = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const { idMensagem } = await new ConsoleProvider().enviar(mensagem);
    expect(idMensagem).toMatch(/^console-/);
    const linha = String(log.mock.calls[0][0]);
    expect(linha).not.toContain(mensagem.para);
    expect(linha).not.toContain('Cliente Teste');
    expect(linha).toContain('5583*****0001');
  });

  it('MetaCloudProvider monta o template com os parâmetros da US03 (fetch simulado)', async () => {
    const fetchFalso = vi.fn().mockResolvedValue(new Response(JSON.stringify({ messages: [{ id: 'wamid.TESTE' }] }), { status: 200 }));
    const provedor = new MetaCloudProvider(
      { token: 'token-falso', phoneNumberId: '123', templates: { CONFIRMACAO: 'confirmacao', LEMBRETE_24H: 'lembrete' }, idioma: 'pt_BR' },
      fetchFalso,
    );
    const { idMensagem } = await provedor.enviar(mensagem);
    expect(idMensagem).toBe('wamid.TESTE');
    const [url, opcoes] = fetchFalso.mock.calls[0];
    expect(url).toBe('https://graph.facebook.com/v21.0/123/messages');
    const corpo = JSON.parse(opcoes.body);
    expect(corpo.template.name).toBe('lembrete');
    expect(corpo.template.components[0].parameters.map((p: { text: string }) => p.text)).toEqual(mensagem.parametros);
  });

  it('MetaCloudProvider sem template envia texto simples', () => {
    const provedor = new MetaCloudProvider(
      { token: 't', phoneNumberId: '1', templates: { CONFIRMACAO: '', LEMBRETE_24H: '' }, idioma: 'pt_BR' },
      vi.fn(),
    );
    expect(provedor.montarCorpo(mensagem)).toMatchObject({ type: 'text', text: { body: mensagem.texto } });
  });

  it('erro da API não vaza o token', async () => {
    const fetchFalso = vi.fn(async () => new Response(JSON.stringify({ error: { message: 'Invalid' } }), { status: 401 }));
    const provedor = new MetaCloudProvider(
      { token: 'token-secreto', phoneNumberId: '1', templates: { CONFIRMACAO: '', LEMBRETE_24H: '' }, idioma: 'pt_BR' },
      fetchFalso,
    );
    const erro = await provedor.enviar(mensagem).catch((e: Error) => e);
    expect(String(erro)).toMatch(/401: Invalid/);
    expect(String(erro)).not.toContain('token-secreto');
  });

  it('exige token e número configurados', () => {
    expect(
      () => new MetaCloudProvider({ token: '', phoneNumberId: '', templates: { CONFIRMACAO: '', LEMBRETE_24H: '' }, idioma: 'pt_BR' }),
    ).toThrow(/obrigatórios/);
  });
});
