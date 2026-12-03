import { Link, Navigate, useLocation } from 'react-router-dom';
import { Cabecalho } from '../components/Cabecalho';
import type { AgendamentoCriado } from '../services/tipos';
import { formatarDataLonga, formatarMoeda } from '../utils/formatacao';

/** Tela 2 — Reserva Concluída (US01, US03). */
export function Confirmacao() {
  const local = useLocation();
  const agendamento = (local.state as { agendamento?: AgendamentoCriado } | null)?.agendamento;

  // Acesso direto (sem passar pelo agendamento): volta ao início.
  if (!agendamento) return <Navigate to="/" replace />;

  const linhas: [string, string][] = [
    ['Serviço', `${agendamento.servico.nome} (${formatarMoeda(agendamento.servico.valor)})`],
    ['Profissional', agendamento.profissional.nome],
    ['Data', formatarDataLonga(agendamento.data)],
    ['Horário', agendamento.horaFim ? `${agendamento.hora} às ${agendamento.horaFim}` : agendamento.hora],
  ];

  return (
    <div className="min-h-screen bg-creme-50">
      <Cabecalho titulo="Reserva Concluída" />
      <main className="mx-auto max-w-md px-4 pb-10 pt-8 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100" aria-hidden="true">
          <svg viewBox="0 0 24 24" className="h-12 w-12 text-green-600" fill="none" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="mt-4 font-titulo text-3xl font-semibold text-marca-800">Tudo Certo!</h1>
        <p className="mt-2 text-sm text-stone-600">Você receberá um lembrete via WhatsApp 24h antes do horário.</p>

        <dl className="mt-6 divide-y divide-stone-100 rounded-lg bg-white text-left shadow-sm">
          {linhas.map(([titulo, valor]) => (
            <div key={titulo} className="flex justify-between gap-3 px-4 py-3 text-sm">
              <dt className="text-stone-600">{titulo}</dt>
              <dd className="text-right font-medium text-stone-800">{valor}</dd>
            </div>
          ))}
        </dl>

        <section className="mt-5 rounded-lg border border-green-200 bg-green-100 p-4 text-left" aria-labelledby="titulo-mensagem">
          <h2 id="titulo-mensagem" className="text-sm font-semibold text-green-800">
            Mensagem enviada
          </h2>
          <p className="mt-1 whitespace-pre-line text-sm text-green-900">{agendamento.mensagemConfirmacao}</p>
        </section>

        <Link
          to="/"
          className="mt-8 flex h-12 w-full items-center justify-center rounded-lg border-2 border-marca-700 bg-white text-base font-semibold text-marca-700 hover:bg-marca-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600 focus-visible:ring-offset-2"
        >
          Voltar ao Início
        </Link>
      </main>
    </div>
  );
}
