import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Confirmacao } from '../pages/Confirmacao';
import { agendamentoCriado } from '../test/fixtures';

function renderizar(entrada: string | { pathname: string; state?: unknown }) {
  return render(
    <MemoryRouter initialEntries={[entrada]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/" element={<p>Tela de agendamento</p>} />
        <Route path="/confirmacao" element={<Confirmacao />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('Tela 2 — Reserva Concluída', () => {
  it('exibe o resumo e a mensagem de confirmação recebida da API', () => {
    renderizar({ pathname: '/confirmacao', state: { agendamento: agendamentoCriado } });

    expect(screen.getByRole('heading', { name: 'Tudo Certo!' })).toBeInTheDocument();
    expect(screen.getByText('Você receberá um lembrete via WhatsApp 24h antes do horário.')).toBeInTheDocument();
    expect(screen.getByText('Pé e Mão (R$ 55,00)')).toBeInTheDocument();
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('Sábado, 05 de dezembro')).toBeInTheDocument();
    expect(screen.getByText('09:00 às 10:00')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mensagem enviada' })).toBeInTheDocument();
    expect(screen.getByText(agendamentoCriado.mensagemConfirmacao)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar ao Início' })).toHaveAttribute('href', '/');
  });

  it('sem dados do agendamento, redireciona para o início', () => {
    renderizar('/confirmacao');
    expect(screen.getByText('Tela de agendamento')).toBeInTheDocument();
    expect(screen.queryByText('Tudo Certo!')).not.toBeInTheDocument();
  });
});
