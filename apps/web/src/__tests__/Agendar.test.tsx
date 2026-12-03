import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import * as api from '../services/api';
import { Agendar } from '../pages/Agendar';
import { Confirmacao } from '../pages/Confirmacao';
import { parseDataLocal } from '../utils/formatacao';
import { agendamentoCriado, erroHttp, servicosPublicos } from '../test/fixtures';

// Nenhuma chamada HTTP real: o módulo de serviços é substituído por mocks.
vi.mock('../services/api');

function renderizar() {
  return render(
    <MemoryRouter initialEntries={['/']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/" element={<Agendar />} />
        <Route path="/confirmacao" element={<Confirmacao />} />
      </Routes>
    </MemoryRouter>,
  );
}

/** Preenche tudo, menos o consentimento. */
async function preencherFormulario(user: ReturnType<typeof userEvent.setup>, profissional = '') {
  await screen.findByRole('option', { name: 'Pé e Mão (R$ 55,00)' });
  await user.selectOptions(screen.getByLabelText('Serviço'), 's1');
  if (profissional) {
    await screen.findByRole('option', { name: 'Ana (Manicure)' });
    await user.selectOptions(screen.getByLabelText('Profissional'), profissional);
  }
  await user.click(await screen.findByRole('button', { name: '09:00' }));
  await user.type(screen.getByLabelText('Seu nome'), 'Maria Silva');
  await user.type(screen.getByLabelText('Seu WhatsApp'), '83999990000');
}

describe('Tela 1 — Agendar Horário', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.listarServicosPublicos).mockResolvedValue(servicosPublicos);
    vi.mocked(api.listarProfissionaisPublicos).mockResolvedValue([{ id: 'p1', nome: 'Ana', funcao: 'Manicure' }]);
    vi.mocked(api.consultarDisponibilidade).mockResolvedValue({ data: '2026-12-05', horarios: ['09:00', '10:00', '14:30'] });
    vi.mocked(api.criarAgendamento).mockResolvedValue(agendamentoCriado);
  });

  it('agrupa os serviços por categoria (optgroup)', async () => {
    renderizar();
    await screen.findByRole('option', { name: 'Pé e Mão (R$ 55,00)' });
    const grupos = screen.getByLabelText('Serviço').querySelectorAll('optgroup');
    expect([...grupos].map((g) => g.label)).toEqual(['Unhas', 'Cabelo']);
  });

  it('lista de datas não contém domingo (RN01)', async () => {
    renderizar();
    await screen.findByRole('option', { name: 'Pé e Mão (R$ 55,00)' });
    const botoes = within(screen.getByTestId('faixa-datas')).getAllByRole('button');
    // 14 dias corridos sempre incluem exatamente 2 domingos.
    expect(botoes).toHaveLength(12);
    for (const botao of botoes) {
      expect(botao).not.toHaveTextContent(/^Dom/);
      expect(parseDataLocal(botao.getAttribute('data-data')!).getDay()).not.toBe(0);
    }
  });

  it('"Confirmar Reserva" só habilita com tudo preenchido e consentimento marcado', async () => {
    const user = userEvent.setup();
    renderizar();
    const botao = screen.getByRole('button', { name: 'Confirmar Reserva' });
    expect(botao).toBeDisabled();

    await preencherFormulario(user);
    expect(botao).toBeDisabled(); // falta só o consentimento (LGPD)

    await user.click(screen.getByLabelText(/Autorizo o uso do meu nome e WhatsApp/));
    expect(botao).toBeEnabled();
  });

  it('com "Qualquer profissional" envia profissionalId null (RN04) e vai para a confirmação', async () => {
    const user = userEvent.setup();
    renderizar();
    await preencherFormulario(user);

    // Disponibilidade consultada sem profissional (Qualquer).
    expect(api.consultarDisponibilidade).toHaveBeenLastCalledWith(expect.objectContaining({ servicoId: 's1', profissionalId: null }));

    await user.click(screen.getByLabelText(/Autorizo o uso/));
    await user.click(screen.getByRole('button', { name: 'Confirmar Reserva' }));

    await waitFor(() =>
      expect(api.criarAgendamento).toHaveBeenCalledWith({
        servicoId: 's1',
        profissionalId: null,
        data: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        hora: '09:00',
        nome: 'Maria Silva',
        whatsapp: '83999990000',
        consentimento: true,
      }),
    );
    expect(await screen.findByText('Tudo Certo!')).toBeInTheDocument();
    expect(screen.getByText(agendamentoCriado.mensagemConfirmacao)).toBeInTheDocument();
  });

  it('com profissional escolhido, consulta e envia o id dela (RN04)', async () => {
    const user = userEvent.setup();
    renderizar();
    await preencherFormulario(user, 'p1');
    expect(api.consultarDisponibilidade).toHaveBeenLastCalledWith(expect.objectContaining({ profissionalId: 'p1' }));

    await user.click(screen.getByLabelText(/Autorizo o uso/));
    await user.click(screen.getByRole('button', { name: 'Confirmar Reserva' }));
    await waitFor(() => expect(api.criarAgendamento).toHaveBeenCalledWith(expect.objectContaining({ profissionalId: 'p1' })));
  });

  it('mostra "Sem horários disponíveis neste dia" quando a API devolve lista vazia', async () => {
    vi.mocked(api.consultarDisponibilidade).mockResolvedValue({ data: '2026-12-05', horarios: [] });
    const user = userEvent.setup();
    renderizar();
    await screen.findByRole('option', { name: 'Pé e Mão (R$ 55,00)' });
    await user.selectOptions(screen.getByLabelText('Serviço'), 's1');
    expect(await screen.findByText('Sem horários disponíveis neste dia')).toBeInTheDocument();
  });

  it('409: avisa que o horário foi ocupado e recarrega os horários (RF04)', async () => {
    vi.mocked(api.criarAgendamento).mockRejectedValue(erroHttp(409, 'Conflito de horário'));
    const user = userEvent.setup();
    renderizar();
    await preencherFormulario(user);
    await user.click(screen.getByLabelText(/Autorizo o uso/));
    const chamadasAntes = vi.mocked(api.consultarDisponibilidade).mock.calls.length;

    await user.click(screen.getByRole('button', { name: 'Confirmar Reserva' }));

    expect(await screen.findByText('Este horário acabou de ser reservado. Escolha outro.')).toBeInTheDocument();
    await waitFor(() => expect(vi.mocked(api.consultarDisponibilidade).mock.calls.length).toBeGreaterThan(chamadasAntes));
    // O horário escolhido é desmarcado: precisa escolher outro.
    expect(screen.getByRole('button', { name: 'Confirmar Reserva' })).toBeDisabled();
    expect(screen.queryByText('Tudo Certo!')).not.toBeInTheDocument();
  });

  it('422: mostra a mensagem de erro da API', async () => {
    vi.mocked(api.criarAgendamento).mockRejectedValue(erroHttp(422, 'Fora do horário de funcionamento.'));
    const user = userEvent.setup();
    renderizar();
    await preencherFormulario(user);
    await user.click(screen.getByLabelText(/Autorizo o uso/));
    await user.click(screen.getByRole('button', { name: 'Confirmar Reserva' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Fora do horário de funcionamento.');
  });
});
