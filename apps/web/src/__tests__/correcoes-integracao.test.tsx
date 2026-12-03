// Testes de regressão dos defeitos encontrados na integração da interface com a API (TestCasePlan.md §7).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, screen } from '@testing-library/react';
import * as api from '../services/api';
import { agendaPrototipo, balancoPrototipo, usuarioAdmin } from '../test/fixtures';
import { logarComo, renderizarApp } from '../test/renderizar';

vi.mock('../services/api');

const profissional = (id: string, nome: string, ordem: number) => ({
  id,
  nome,
  funcao: 'Fictícia',
  ordem,
  ativo: true,
  servicoIds: [],
  horarios: [],
});

const corDaBorda = (elemento: Element | null) => /border-l-(?!4\b)([a-z]+-\d+)/.exec(elemento?.className ?? '')?.[1];

describe('DEF-03 — credenciais de demonstração no login', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('ficam ocultas quando o ambiente não pede (ex.: aplicação publicada)', async () => {
    vi.stubEnv('VITE_MOSTRAR_ACESSO_DEMO', 'false');
    renderizarApp('/admin/login');
    expect(await screen.findByRole('heading', { name: 'Entrar no painel' })).toBeInTheDocument();
    expect(screen.queryByText(/admin123/)).not.toBeInTheDocument();
  });

  it('aparecem só com VITE_MOSTRAR_ACESSO_DEMO=true (ambiente local)', async () => {
    vi.stubEnv('VITE_MOSTRAR_ACESSO_DEMO', 'true');
    renderizarApp('/admin/login');
    expect(await screen.findByText(/admin@exemplo.com \/ admin123/)).toBeInTheDocument();
  });
});

describe('DEF-04 — cor da profissional igual em todas as telas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Lista fora de ordem de propósito: a cor deve seguir o campo `ordem` (Ana = 1)
    vi.mocked(api.listarProfissionais).mockResolvedValue([
      profissional('p2', 'Juliana', 3),
      profissional('p3', 'Clara', 2),
      profissional('p1', 'Ana', 1),
    ]);
    vi.mocked(api.obterAgenda).mockResolvedValue(agendaPrototipo);
    vi.mocked(api.obterBalanco).mockResolvedValue(balancoPrototipo);
    vi.mocked(api.obterResumoRelatorios).mockResolvedValue({
      data: '2026-12-05',
      faturamentoDia: '0.00',
      servicosMaisVendidos: [],
      horariosOciosos: [],
    });
    logarComo(usuarioAdmin);
  });

  it('Ana e Juliana têm a mesma cor na agenda e no financeiro', async () => {
    renderizarApp('/admin/agenda');
    const naAgenda = corDaBorda((await screen.findByText('09:00 - Maria Silva')).closest('li'));
    cleanup();

    renderizarApp('/admin/financeiro');
    const anaNoFinanceiro = corDaBorda((await screen.findByText('Ana (Manicure)')).closest('li'));
    const julianaNoFinanceiro = corDaBorda(screen.getByText('Juliana (Estética)').closest('li'));

    expect(naAgenda).toBeDefined();
    expect(anaNoFinanceiro).toBe(naAgenda);
    expect(julianaNoFinanceiro).not.toBe(anaNoFinanceiro);
  });
});
