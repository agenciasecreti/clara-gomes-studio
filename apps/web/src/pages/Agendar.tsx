import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Cabecalho } from '../components/Cabecalho';
import { Aviso } from '../components/Aviso';
import * as api from '../services/api';
import { mensagemDoErro, statusDoErro } from '../services/erros';
import type { ProfissionalPublico, ServicoPublico } from '../services/tipos';
import {
  apenasDigitos,
  formatarMoeda,
  mascararWhatsapp,
  proximosDias,
  rotuloDiaCurto,
  whatsappValido,
} from '../utils/formatacao';

const campo =
  'mt-1 block h-12 w-full rounded-lg border border-stone-500 bg-white px-3 text-base text-stone-800 focus:border-marca-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600 disabled:bg-stone-100 disabled:text-stone-500';
const rotulo = 'block text-sm font-semibold text-stone-700';
const chipBase =
  'min-h-[44px] rounded-lg border px-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600';
const chipNormal = 'border-stone-400 bg-white text-stone-700 hover:border-marca-400';
const chipSelecionado = 'border-marca-600 bg-marca-100 text-marca-800';

const MSG_CONFLITO = 'Este horário acabou de ser reservado. Escolha outro.';

/** Tela 1 — Agendar Horário (US01, RN01, RN04). */
export function Agendar() {
  const navegar = useNavigate();

  const [servicos, setServicos] = useState<ServicoPublico[]>([]);
  const [carregandoServicos, setCarregandoServicos] = useState(true);
  const [erroServicos, setErroServicos] = useState('');
  const [tentativaServicos, setTentativaServicos] = useState(0);

  const [profissionais, setProfissionais] = useState<ProfissionalPublico[]>([]);
  const [horarios, setHorarios] = useState<string[]>([]);
  const [carregandoHorarios, setCarregandoHorarios] = useState(false);
  const [erroHorarios, setErroHorarios] = useState('');
  const [recarregarHorarios, setRecarregarHorarios] = useState(0);

  // Datas calculadas uma vez por montagem, no fuso do navegador (sem domingos — RN01).
  const datas = useMemo(() => proximosDias(new Date(), 14), []);

  const [servicoId, setServicoId] = useState('');
  const [profissionalId, setProfissionalId] = useState(''); // '' = Qualquer profissional
  const [data, setData] = useState(datas[0] ?? '');
  const [hora, setHora] = useState('');
  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [consentimento, setConsentimento] = useState(false);

  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState('');

  // Catálogo de serviços ativos.
  useEffect(() => {
    let ativo = true;
    setCarregandoServicos(true);
    setErroServicos('');
    api
      .listarServicosPublicos()
      .then((lista) => ativo && setServicos(lista ?? []))
      .catch((e) => ativo && setErroServicos(mensagemDoErro(e, 'Não foi possível carregar os serviços.')))
      .finally(() => ativo && setCarregandoServicos(false));
    return () => {
      ativo = false;
    };
  }, [tentativaServicos]);

  // Profissionais que prestam o serviço escolhido.
  useEffect(() => {
    setProfissionais([]);
    setProfissionalId('');
    if (!servicoId) return;
    let ativo = true;
    api
      .listarProfissionaisPublicos(servicoId)
      .then((lista) => ativo && setProfissionais(lista ?? []))
      .catch(() => ativo && setProfissionais([]));
    return () => {
      ativo = false;
    };
  }, [servicoId]);

  // Horários livres para serviço + data (+ profissional, se escolhido).
  useEffect(() => {
    setHora('');
    setHorarios([]);
    setErroHorarios('');
    if (!servicoId || !data) return;
    let ativo = true;
    setCarregandoHorarios(true);
    api
      .consultarDisponibilidade({ servicoId, data, profissionalId: profissionalId || null })
      .then((r) => ativo && setHorarios(r?.horarios ?? []))
      .catch((e) => ativo && setErroHorarios(mensagemDoErro(e, 'Não foi possível carregar os horários.')))
      .finally(() => ativo && setCarregandoHorarios(false));
    return () => {
      ativo = false;
    };
  }, [servicoId, profissionalId, data, recarregarHorarios]);

  const categorias = useMemo(() => {
    const grupos = new Map<string, ServicoPublico[]>();
    for (const s of servicos) {
      const lista = grupos.get(s.categoria) ?? [];
      lista.push(s);
      grupos.set(s.categoria, lista);
    }
    return [...grupos.entries()];
  }, [servicos]);

  const formularioValido =
    Boolean(servicoId && data && hora) &&
    nome.trim().length >= 2 &&
    whatsappValido(whatsapp) &&
    consentimento &&
    !enviando;

  async function confirmar(evento: FormEvent) {
    evento.preventDefault();
    if (!formularioValido) return;
    setEnviando(true);
    setErroEnvio('');
    try {
      const agendamento = await api.criarAgendamento({
        servicoId,
        profissionalId: profissionalId || null,
        data,
        hora,
        nome: nome.trim(),
        whatsapp: apenasDigitos(whatsapp),
        consentimento: true,
      });
      navegar('/confirmacao', { state: { agendamento } });
    } catch (e) {
      if (statusDoErro(e) === 409) {
        setErroEnvio(MSG_CONFLITO);
        setRecarregarHorarios((n) => n + 1);
      } else {
        setErroEnvio(mensagemDoErro(e, 'Não foi possível concluir a reserva. Tente novamente.'));
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-screen bg-creme-50">
      <Cabecalho titulo="Clara Gomes Studio" />
      <main className="mx-auto max-w-md px-4 pb-10 pt-5">
        <h1 className="mb-4 font-titulo text-2xl font-semibold text-marca-800">Agendar Horário</h1>

        <form onSubmit={confirmar} noValidate className="space-y-5">
          {/* 1. Serviço (agrupado por categoria — US01) */}
          <div>
            <label htmlFor="servico" className={rotulo}>
              Serviço
            </label>
            <select
              id="servico"
              className={campo}
              value={servicoId}
              onChange={(e) => {
                setServicoId(e.target.value);
                setErroEnvio('');
              }}
              disabled={carregandoServicos || servicos.length === 0}
            >
              <option value="">{carregandoServicos ? 'Carregando serviços…' : 'Escolha o serviço'}</option>
              {categorias.map(([categoria, lista]) => (
                <optgroup key={categoria} label={categoria}>
                  {lista.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nome} ({formatarMoeda(s.valor)})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {erroServicos && (
              <div className="mt-2 flex items-center justify-between gap-2">
                <Aviso tipo="erro">{erroServicos}</Aviso>
                <button
                  type="button"
                  onClick={() => setTentativaServicos((n) => n + 1)}
                  className="min-h-[44px] shrink-0 rounded-lg border border-marca-700 px-3 text-sm font-medium text-marca-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600"
                >
                  Tentar de novo
                </button>
              </div>
            )}
          </div>

          {/* 2. Profissional (RN04: "Qualquer" = primeiro livre) */}
          <div>
            <label htmlFor="profissional" className={rotulo}>
              Profissional
            </label>
            <select
              id="profissional"
              className={campo}
              value={profissionalId}
              onChange={(e) => setProfissionalId(e.target.value)}
              disabled={!servicoId}
            >
              <option value="">Qualquer profissional</option>
              {profissionais.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} ({p.funcao})
                </option>
              ))}
            </select>
          </div>

          {/* 3. Data: próximos dias, sem domingo (RN01) */}
          <fieldset className="min-w-0">
            <legend className={rotulo}>Data</legend>
            <div className="-mx-4 mt-1 overflow-x-auto px-4 pb-1" data-testid="faixa-datas">
              <div className="flex w-max gap-2">
                {datas.map((d) => (
                  <button
                    key={d}
                    type="button"
                    data-data={d}
                    aria-pressed={d === data}
                    onClick={() => setData(d)}
                    className={`${chipBase} whitespace-nowrap ${d === data ? chipSelecionado : chipNormal}`}
                  >
                    {rotuloDiaCurto(d)}
                  </button>
                ))}
              </div>
            </div>
          </fieldset>

          {/* 4. Horários disponíveis */}
          <fieldset className="min-w-0">
            <legend className={rotulo}>Horários disponíveis</legend>
            <div className="mt-2" aria-live="polite">
              {!servicoId ? (
                <p className="text-sm text-stone-600">Escolha um serviço para ver os horários.</p>
              ) : carregandoHorarios ? (
                <p className="text-sm text-stone-600">Buscando horários…</p>
              ) : erroHorarios ? (
                <p className="text-sm text-red-700">{erroHorarios}</p>
              ) : horarios.length === 0 ? (
                <p className="text-sm text-stone-600">Sem horários disponíveis neste dia</p>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {horarios.map((h) => (
                    <button
                      key={h}
                      type="button"
                      aria-pressed={h === hora}
                      onClick={() => {
                        setHora(h);
                        setErroEnvio('');
                      }}
                      className={`${chipBase} px-1 ${h === hora ? chipSelecionado : chipNormal}`}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </fieldset>

          {/* 5. Dados do cliente */}
          <div>
            <label htmlFor="nome" className={rotulo}>
              Seu nome
            </label>
            <input
              id="nome"
              type="text"
              autoComplete="name"
              className={campo}
              value={nome}
              maxLength={120}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Como devemos te chamar?"
            />
          </div>

          <div>
            <label htmlFor="whatsapp" className={rotulo}>
              Seu WhatsApp
            </label>
            <input
              id="whatsapp"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              className={campo}
              value={mascararWhatsapp(whatsapp)}
              onChange={(e) => setWhatsapp(apenasDigitos(e.target.value).slice(0, 11))}
              placeholder="(83) 99999-0000"
              aria-describedby="ajuda-whatsapp"
            />
            <p id="ajuda-whatsapp" className="mt-1 text-xs text-stone-600">
              DDD + número. Usamos para confirmar e lembrar seu horário.
            </p>
          </div>

          {/* 6. Consentimento LGPD (obrigatório) */}
          <div className="flex items-start gap-3 rounded-lg bg-white p-3 shadow-sm">
            <input
              id="consentimento"
              type="checkbox"
              checked={consentimento}
              onChange={(e) => setConsentimento(e.target.checked)}
              className="mt-0.5 h-6 w-6 shrink-0 rounded border-stone-500 accent-marca-600 focus:ring-2 focus:ring-marca-600"
            />
            <label htmlFor="consentimento" className="text-sm text-stone-700">
              Autorizo o uso do meu nome e WhatsApp para o agendamento e lembretes do Clara Gomes Studio.
            </label>
          </div>

          <Aviso tipo="erro">{erroEnvio}</Aviso>

          <button
            type="submit"
            disabled={!formularioValido}
            className="h-12 w-full rounded-lg bg-marca-600 text-base font-semibold text-white shadow-sm hover:bg-marca-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-600"
          >
            {enviando ? 'Confirmando…' : 'Confirmar Reserva'}
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-stone-600">
          <Link to="/admin/login" className="inline-block min-h-[44px] px-2 py-3 hover:text-marca-700">
            Área do estúdio
          </Link>
        </p>
      </main>
    </div>
  );
}
