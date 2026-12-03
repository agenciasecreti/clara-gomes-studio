// Testa o cliente HTTP real (sem vi.mock): um adaptador falso substitui a rede.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { consultarDisponibilidade, criarAgendamento, http, login, obterAgenda } from '../services/api';
import { EVENTO_SESSAO_EXPIRADA, lerSessao, salvarSessao } from '../services/sessao';
import { usuarioAdmin } from '../test/fixtures';

let ultimaRequisicao: InternalAxiosRequestConfig | null = null;
const adaptadorOriginal = http.defaults.adapter;

function responder(status: number, data: unknown): AxiosAdapter {
  return async (config) => {
    ultimaRequisicao = config;
    const resposta = { status, statusText: String(status), data, headers: {}, config };
    if (status >= 400) throw new AxiosError(`HTTP ${status}`, 'ERR_BAD_REQUEST', config, null, resposta);
    return resposta;
  };
}

describe('services/api', () => {
  beforeEach(() => {
    ultimaRequisicao = null;
  });
  afterEach(() => {
    http.defaults.adapter = adaptadorOriginal;
  });

  it('"Qualquer profissional": omite profissionalId da URL de disponibilidade', async () => {
    http.defaults.adapter = responder(200, { data: '2026-12-05', horarios: [] });
    await consultarDisponibilidade({ servicoId: 's1', data: '2026-12-05', profissionalId: null });
    const url = http.getUri(ultimaRequisicao!);
    expect(url).toContain('/publico/disponibilidade?servicoId=s1&data=2026-12-05');
    expect(url).not.toContain('profissionalId');
  });

  it('envia profissionalId null no corpo do agendamento', async () => {
    http.defaults.adapter = responder(201, {});
    await criarAgendamento({
      servicoId: 's1',
      profissionalId: null,
      data: '2026-12-05',
      hora: '09:00',
      nome: 'Maria Silva',
      whatsapp: '83999990000',
      consentimento: true,
    });
    expect(JSON.parse(ultimaRequisicao!.data as string)).toMatchObject({ profissionalId: null, consentimento: true });
  });

  it('injeta Authorization: Bearer <token> quando há sessão', async () => {
    salvarSessao({ token: 'abc123', usuario: usuarioAdmin });
    http.defaults.adapter = responder(200, { data: '2026-12-05', itens: [], ociosos: [] });
    await obterAgenda('2026-12-05');
    expect(ultimaRequisicao!.headers.get('Authorization')).toBe('Bearer abc123');
  });

  it('401 numa rota admin limpa a sessão e avisa a aplicação', async () => {
    salvarSessao({ token: 'expirado', usuario: usuarioAdmin });
    const ouvinte = vi.fn();
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, ouvinte);
    http.defaults.adapter = responder(401, { erro: 'Token inválido' });

    await expect(obterAgenda('2026-12-05')).rejects.toBeInstanceOf(AxiosError);
    expect(lerSessao()).toBeNull();
    expect(ouvinte).toHaveBeenCalledTimes(1);
    window.removeEventListener(EVENTO_SESSAO_EXPIRADA, ouvinte);
  });

  it('401 no login (senha errada) não mexe na sessão', async () => {
    salvarSessao({ token: 'valido', usuario: usuarioAdmin });
    http.defaults.adapter = responder(401, { erro: 'Credenciais inválidas' });
    await expect(login('x@exemplo.com', 'errada')).rejects.toBeInstanceOf(AxiosError);
    expect(lerSessao()?.token).toBe('valido');
  });
});
