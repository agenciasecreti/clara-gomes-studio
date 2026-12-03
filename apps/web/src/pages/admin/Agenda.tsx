import { useCallback, useEffect, useMemo, useState } from 'react';
import { Cabecalho } from '../../components/Cabecalho';
import { Aviso } from '../../components/Aviso';
import { Carregando } from '../../components/Carregando';
import { ListaOciosos } from '../../components/ListaOciosos';
import { SeletorData } from '../../components/SeletorData';
import { SeloStatus } from '../../components/SeloStatus';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../services/api';
import { mensagemDoErro } from '../../services/erros';
import type { Agenda as AgendaDia, ItemAgendamento, NovoStatus, Profissional } from '../../services/tipos';
import { corDoIndice } from '../../utils/cores';
import { formatarMoeda, hojeISO } from '../../utils/formatacao';

const ACOES: { status: NovoStatus; rotulo: string; resultado: string; estilo: string }[] = [
  { status: 'CONCLUIDO', rotulo: 'Concluir/Pago', resultado: 'Concluído/Pago', estilo: 'border-green-600 text-green-700 hover:bg-green-50' },
  { status: 'NAO_COMPARECEU', rotulo: 'Faltou', resultado: 'Faltou', estilo: 'border-amber-600 text-amber-700 hover:bg-amber-50' },
  { status: 'CANCELADO', rotulo: 'Cancelar', resultado: 'Cancelado', estilo: 'border-red-500 text-red-600 hover:bg-red-50' },
];

const botaoAcao =
  'min-h-[44px] flex-1 rounded-lg border bg-white px-2 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600';

/** Tela 3 — Gestão - Agenda (US02, RF04). */
export function Agenda() {
  const { ehAdmin } = useAuth();
  const [data, setData] = useState(hojeISO());
  const [filtro, setFiltro] = useState('');
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [agenda, setAgenda] = useState<AgendaDia | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [confirmando, setConfirmando] = useState<{ id: string; status: NovoStatus } | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Lista para o filtro e para as cores (GET /profissionais é só ADMIN).
  useEffect(() => {
    if (!ehAdmin) return;
    let ativo = true;
    api
      .listarProfissionais()
      .then((lista) => ativo && setProfissionais([...(lista ?? [])].sort((a, b) => a.ordem - b.ordem)))
      .catch(() => ativo && setProfissionais([]));
    return () => {
      ativo = false;
    };
  }, [ehAdmin]);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      setAgenda(await api.obterAgenda(data, filtro || null));
    } catch (e) {
      setAgenda(null);
      setErro(mensagemDoErro(e, 'Não foi possível carregar a agenda.'));
    } finally {
      setCarregando(false);
    }
  }, [data, filtro]);

  useEffect(() => {
    setConfirmando(null);
    void carregar();
  }, [carregar]);

  // Cor estável por profissional: posição na lista cadastrada (ou ordem de aparição).
  const corDe = useMemo(() => {
    const ids = profissionais.map((p) => p.id);
    for (const item of agenda?.itens ?? []) {
      if (item.profissional && !ids.includes(item.profissional.id)) ids.push(item.profissional.id);
    }
    return (id: string) => corDoIndice(ids.indexOf(id));
  }, [profissionais, agenda]);

  async function aplicarStatus(item: ItemAgendamento, status: NovoStatus) {
    setSalvando(true);
    setErro('');
    setSucesso('');
    try {
      await api.atualizarStatusAgendamento(item.id, status);
      const resultado = ACOES.find((a) => a.status === status)?.resultado ?? status;
      setSucesso(`${item.hora} - ${item.cliente.nome}: ${resultado}.`);
      setConfirmando(null);
      await carregar();
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível atualizar o status.'));
    } finally {
      setSalvando(false);
    }
  }

  const itens = agenda?.itens ?? [];

  return (
    <>
      <Cabecalho titulo="Gestão - Agenda" comoH1 />
      <main className="mx-auto max-w-md space-y-4 px-4 pt-4">
        <SeletorData id="data-agenda" valor={data} aoMudar={setData} />

        {ehAdmin && (
          <div>
            <label htmlFor="filtro-profissional" className="block text-sm font-semibold text-slate-700">
              Profissional
            </label>
            <select
              id="filtro-profissional"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              className="mt-1 block h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base focus:border-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <option value="">Todos os profissionais</option>
              {profissionais.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                  {p.ativo ? '' : ' (inativo)'}
                </option>
              ))}
            </select>
          </div>
        )}

        <Aviso tipo="erro">{erro}</Aviso>
        <Aviso tipo="sucesso">{sucesso}</Aviso>

        {carregando && !agenda ? (
          <Carregando texto="Carregando agenda…" />
        ) : (
          <section aria-label="Atendimentos do dia">
            {itens.length === 0 ? (
              <p className="rounded-lg bg-white p-4 text-center text-sm text-slate-500 shadow-sm">Nenhum agendamento neste dia.</p>
            ) : (
              <ul className="space-y-3">
                {itens.map((item) =>
                  item.tipo === 'BLOQUEIO' ? (
                    <li
                      key={`b-${item.id}-${item.hora}`}
                      className="rounded-lg border-l-4 border-l-red-300 bg-white/70 p-3 text-slate-400 shadow-sm"
                    >
                      <p className="font-semibold">
                        {item.hora} - {item.motivo || 'Bloqueio'}
                      </p>
                      <p className="text-sm">
                        Horário Bloqueado
                        {item.profissional ? ` • ${item.profissional.nome}` : ' • Salão inteiro'}
                        {item.horaFim ? ` (até ${item.horaFim})` : ''}
                      </p>
                    </li>
                  ) : (
                    <li key={item.id} className={`rounded-lg border-l-4 bg-white p-3 shadow-sm ${corDe(item.profissional.id)}`}>
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`font-semibold ${
                            item.status === 'CANCELADO' || item.status === 'NAO_COMPARECEU' ? 'text-slate-400 line-through' : 'text-slate-800'
                          }`}
                        >
                          {item.hora} - {item.cliente.nome}
                        </p>
                        <SeloStatus status={item.status} />
                      </div>
                      <p className="mt-0.5 text-sm text-slate-600">
                        {item.servico.nome} ({formatarMoeda(item.servico.valor)}) • Prof: {item.profissional.nome}
                      </p>

                      {ehAdmin && (item.status === 'PENDENTE' || item.status === 'CONFIRMADO') && (
                        <div className="mt-3">
                          {confirmando?.id === item.id ? (
                            <div className="rounded-lg bg-slate-50 p-2" role="group" aria-label="Confirmar ação">
                              <p className="text-sm text-slate-700">
                                Marcar como <strong>{ACOES.find((a) => a.status === confirmando.status)?.rotulo}</strong>?
                              </p>
                              <div className="mt-2 flex gap-2">
                                <button
                                  type="button"
                                  disabled={salvando}
                                  onClick={() => aplicarStatus(item, confirmando.status)}
                                  className={`${botaoAcao} border-blue-800 bg-blue-800 text-white hover:bg-blue-700`}
                                >
                                  {salvando ? 'Salvando…' : 'Sim, confirmar'}
                                </button>
                                <button
                                  type="button"
                                  disabled={salvando}
                                  onClick={() => setConfirmando(null)}
                                  className={`${botaoAcao} border-slate-300 text-slate-600 hover:bg-slate-100`}
                                >
                                  Voltar
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              {ACOES.map((acao) => (
                                <button
                                  key={acao.status}
                                  type="button"
                                  onClick={() => {
                                    setSucesso('');
                                    setConfirmando({ id: item.id, status: acao.status });
                                  }}
                                  className={`${botaoAcao} ${acao.estilo}`}
                                >
                                  {acao.rotulo}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </li>
                  ),
                )}
              </ul>
            )}
          </section>
        )}

        {agenda && (
          <section aria-labelledby="titulo-ociosos" className="pb-4">
            <h2 id="titulo-ociosos" className="mb-2 text-base font-bold text-blue-900">
              Horários ociosos
            </h2>
            <ListaOciosos ociosos={agenda.ociosos ?? []} />
          </section>
        )}
      </main>
    </>
  );
}
