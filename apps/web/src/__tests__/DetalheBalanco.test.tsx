import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as api from '../services/api';
import { balancoPrototipo, caixasExemplo, extratoAna, usuarioAdmin } from '../test/fixtures';
import { logarComo, renderizarApp } from '../test/renderizar';

vi.mock('../services/api');

/** Issue #26 — detalhe dos atendimentos no Balanço do Dia e link do extrato do caixa. */
describe('Detalhe do Balanço do Dia (issue #26)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.obterBalanco).mockResolvedValue(balancoPrototipo);
    vi.mocked(api.obterResumoRelatorios).mockRejectedValue(new Error('sem relatórios neste teste'));
    vi.mocked(api.listarCaixas).mockResolvedValue(caixasExemplo);
    vi.mocked(api.obterExtratoCaixa).mockResolvedValue(extratoAna);
    logarComo(usuarioAdmin);
  });

  it('tocar no nome do profissional mostra cliente, serviço, valor e comissão de cada atendimento', async () => {
    renderizarApp('/admin/financeiro');
    const usuario = userEvent.setup();
    const botaoAna = await screen.findByRole('button', { name: /Ana \(Manicure\)/ });
    expect(botaoAna).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Maria Silva')).not.toBeInTheDocument();

    await usuario.click(botaoAna);
    expect(botaoAna).toHaveAttribute('aria-expanded', 'true');
    const lista = within(screen.getByRole('list', { name: 'Atendimentos de Ana' }));
    expect(lista.getAllByRole('listitem')).toHaveLength(3);
    const primeiro = within(lista.getAllByRole('listitem')[0]);
    expect(primeiro.getByText('08:30')).toBeInTheDocument();
    expect(primeiro.getByText('Maria Silva')).toBeInTheDocument();
    expect(primeiro.getByText(/Pé e Mão/)).toBeInTheDocument();
    expect(primeiro.getByText(/R\$ 55,00/)).toBeInTheDocument();
    expect(primeiro.getByText(/comissão R\$ 22,00/)).toBeInTheDocument();

    await usuario.click(botaoAna);
    expect(screen.queryByRole('list', { name: 'Atendimentos de Ana' })).not.toBeInTheDocument();
  });

  it('com data e profissional na URL, abre o dia certo só com aquele profissional, já detalhado', async () => {
    renderizarApp('/admin/financeiro?data=2026-12-05&profissional=p1');
    expect(await screen.findByRole('list', { name: 'Atendimentos de Ana' })).toBeInTheDocument();
    expect(api.obterBalanco).toHaveBeenCalledWith('2026-12-05');
    expect(screen.getByLabelText('Data')).toHaveValue('2026-12-05');
    expect(screen.queryByText('Juliana (Estética)')).not.toBeInTheDocument();

    await userEvent.setup().click(screen.getByRole('button', { name: 'Ver todos os profissionais' }));
    expect(await screen.findByText('Juliana (Estética)')).toBeInTheDocument();
  });

  it('no extrato do caixa, os atendimentos do dia levam ao Balanço do dia filtrado', async () => {
    renderizarApp('/admin/financeiro?aba=caixa');
    const usuario = userEvent.setup();
    expect(await screen.findByRole('tab', { name: 'Caixa dos profissionais', selected: true })).toBeInTheDocument();

    const ana = within((await screen.findByRole('heading', { name: /^Ana/ })).closest('li')!);
    await usuario.click(ana.getByRole('button', { name: 'Ver extrato' }));
    await usuario.click(await ana.findByRole('link', { name: /2 atendimentos/ }));

    expect(await screen.findByRole('tab', { name: 'Balanço do dia', selected: true })).toBeInTheDocument();
    expect(await screen.findByRole('list', { name: 'Atendimentos de Ana' })).toBeInTheDocument();
    expect(api.obterBalanco).toHaveBeenLastCalledWith('2026-12-05');
    expect(screen.queryByText('Juliana (Estética)')).not.toBeInTheDocument();
  });
});
