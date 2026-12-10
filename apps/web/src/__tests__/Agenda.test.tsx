import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as api from '../services/api';
import { agendaPrototipo, usuarioAdmin, usuarioProfissional } from '../test/fixtures';
import { logarComo, renderizarApp } from '../test/renderizar';

vi.mock('../services/api');

const profissionais = [
  { id: 'p1', nome: 'Ana', funcao: 'Manicure', ordem: 1, ativo: true, servicoIds: ['s1'], horarios: [] },
  { id: 'p3', nome: 'Clara', funcao: 'Cabeleireira', ordem: 2, ativo: true, servicoIds: ['s2'], horarios: [] },
];

describe('Tela 3 — Gestão - Agenda (US02)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.obterAgenda).mockResolvedValue(agendaPrototipo);
    vi.mocked(api.listarProfissionais).mockResolvedValue(profissionais);
    vi.mocked(api.atualizarStatusAgendamento).mockResolvedValue(undefined);
  });

  it('mostra cartões, bloqueio e horários ociosos', async () => {
    logarComo(usuarioAdmin);
    renderizarApp('/admin/agenda');

    expect(await screen.findByText('09:00 - Maria Silva')).toBeInTheDocument();
    expect(screen.getByText('Pé e Mão (R$ 55,00) • Prof: Ana')).toBeInTheDocument();
    expect(screen.getByText('10:00 - Luiza Dias')).toBeInTheDocument();
    expect(screen.getByText('12:00 - Almoço')).toBeInTheDocument();
    expect(screen.getByText(/Horário Bloqueado/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Horários ociosos' })).toBeInTheDocument();
    expect(screen.getByText('6h livres')).toBeInTheDocument();
  });

  it('ADMIN conclui um atendimento com confirmação inline (sem window.confirm)', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm');
    const user = userEvent.setup();
    logarComo(usuarioAdmin);
    renderizarApp('/admin/agenda');
    await screen.findByText('09:00 - Maria Silva');

    // Só o agendamento PENDENTE tem ações (o CONCLUIDO não).
    expect(screen.getAllByRole('button', { name: 'Concluir/Pago' })).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Concluir/Pago' }));
    expect(api.atualizarStatusAgendamento).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Sim, confirmar' }));

    await waitFor(() => expect(api.atualizarStatusAgendamento).toHaveBeenCalledWith('a1', 'CONCLUIDO'));
    expect(await screen.findByText('09:00 - Maria Silva: Concluído/Pago.')).toBeInTheDocument();
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(api.obterAgenda).toHaveBeenCalledTimes(2); // recarregou depois de salvar
  });

  // Issue #2: com duas classes de fundo no mesmo botão, vence a que vem depois no CSS do Tailwind
  // (não a que vem depois no atributo class). O "Sim, confirmar" ficava bg-white com texto branco.
  it('botões de ação e de confirmação têm uma única cor de fundo (texto sempre legível)', async () => {
    const user = userEvent.setup();
    logarComo(usuarioAdmin);
    renderizarApp('/admin/agenda');
    await screen.findByText('09:00 - Maria Silva');

    const fundos = (el: HTMLElement) => [...el.classList].filter((c) => /^bg-/.test(c));

    for (const rotulo of ['Concluir/Pago', 'Faltou', 'Cancelar']) {
      expect(fundos(screen.getByRole('button', { name: rotulo }))).toEqual(['bg-white']);
    }

    await user.click(screen.getByRole('button', { name: 'Faltou' }));
    const confirmar = screen.getByRole('button', { name: 'Sim, confirmar' });
    expect(fundos(confirmar)).toEqual(['bg-marca-600']);
    expect(confirmar).toHaveClass('text-white');
    expect(fundos(screen.getByRole('button', { name: 'Voltar' }))).toEqual(['bg-white']);
  });

  it('ADMIN filtra a agenda por profissional', async () => {
    const user = userEvent.setup();
    logarComo(usuarioAdmin);
    renderizarApp('/admin/agenda');
    await screen.findByRole('option', { name: 'Ana' });

    await user.selectOptions(screen.getByLabelText('Profissional'), 'p1');
    await waitFor(() => expect(api.obterAgenda).toHaveBeenLastCalledWith(expect.any(String), 'p1'));
  });

  it('PROFISSIONAL vê a agenda sem filtro e sem ações de status', async () => {
    logarComo(usuarioProfissional);
    renderizarApp('/admin/agenda');
    await screen.findByText('09:00 - Maria Silva');
    expect(screen.queryByLabelText('Profissional')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Concluir/Pago' })).not.toBeInTheDocument();
  });
});
