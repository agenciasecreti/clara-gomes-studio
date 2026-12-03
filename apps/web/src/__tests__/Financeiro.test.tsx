import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import * as api from '../services/api';
import { balancoPrototipo, usuarioAdmin, usuarioProfissional } from '../test/fixtures';
import { logarComo, renderizarApp } from '../test/renderizar';

vi.mock('../services/api');

describe('Tela 4 — Balanço do Dia (US04, RN02)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.obterBalanco).mockResolvedValue(balancoPrototipo);
    vi.mocked(api.obterResumoRelatorios).mockResolvedValue({
      data: '2026-12-05',
      faturamentoDia: '230.00',
      servicosMaisVendidos: [{ servico: { id: 's1', nome: 'Pé e Mão' }, quantidade: 12, total: '660.00' }],
      horariosOciosos: [],
    });
  });

  it('ADMIN vê o caixa (60%) e os repasses com os números do protótipo', async () => {
    logarComo(usuarioAdmin);
    renderizarApp('/admin/financeiro');

    expect(await screen.findByText('R$ 138,00')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Caixa (60%)' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Repasse / Comissões (40%)' })).toBeInTheDocument();
    expect(screen.getByText('Ana (Manicure)')).toBeInTheDocument();
    expect(screen.getByText('R$ 66,00')).toBeInTheDocument();
    expect(screen.getByText(/3 atendimentos/)).toBeInTheDocument();
    expect(screen.getByText('Juliana (Estética)')).toBeInTheDocument();
    expect(screen.getByText('R$ 26,00')).toBeInTheDocument();
    expect(screen.getByText(/1 atendimento\b/)).toBeInTheDocument();

    // Relatórios (RF07) só para ADMIN.
    expect(await screen.findByRole('heading', { name: 'Relatórios' })).toBeInTheDocument();
    expect(screen.getByText('R$ 660,00', { exact: false })).toBeInTheDocument();
  });

  it('se os relatórios falharem, o balanço continua visível', async () => {
    vi.mocked(api.obterResumoRelatorios).mockRejectedValue(new Error('falha'));
    logarComo(usuarioAdmin);
    renderizarApp('/admin/financeiro');

    expect(await screen.findByText('R$ 138,00')).toBeInTheDocument();
    expect(screen.getByText('R$ 66,00')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Relatórios' })).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeEmptyDOMElement();
  });

  it('usa o percentual parametrizado vindo da API nos rótulos', async () => {
    vi.mocked(api.obterBalanco).mockResolvedValue({ ...balancoPrototipo, percentualComissao: '30.00' });
    logarComo(usuarioAdmin);
    renderizarApp('/admin/financeiro');

    expect(await screen.findByRole('heading', { name: 'Caixa (70%)' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Repasse / Comissões (30%)' })).toBeInTheDocument();
  });

  it('PROFISSIONAL vê só o repasse e não chama a rota de relatórios (só ADMIN)', async () => {
    vi.mocked(api.obterBalanco).mockResolvedValue({ ...balancoPrototipo, repasses: [balancoPrototipo.repasses[0]] });
    logarComo(usuarioProfissional);
    renderizarApp('/admin/financeiro');

    expect(await screen.findByText('R$ 66,00')).toBeInTheDocument();
    expect(screen.queryByText('R$ 138,00')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Relatórios' })).not.toBeInTheDocument();
    expect(api.obterResumoRelatorios).not.toHaveBeenCalled();
  });
});
