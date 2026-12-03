import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Cabecalho } from '../../components/Cabecalho';
import { Aviso } from '../../components/Aviso';
import { Carregando } from '../../components/Carregando';
import {
  classeBotaoPequeno,
  classeBotaoPrimario,
  classeBotaoSecundario,
  classeCampo,
  classeRotulo,
} from '../../components/estilos';
import * as api from '../../services/api';
import { mensagemDoErro } from '../../services/erros';
import type { DadosProfissional, Profissional, Servico } from '../../services/tipos';
import { corDoIndice } from '../../utils/cores';
import { DIAS_SEMANA_CURTOS } from '../../utils/formatacao';
import { montarHorarios } from '../../utils/horarios';

// Expediente do salão (RN01): segunda a sábado, 08:30–19:00.
const ABERTURA = '08:30';
const FECHAMENTO = '19:00';
const DIAS_UTEIS = [1, 2, 3, 4, 5, 6];

interface Formulario {
  id?: string;
  nome: string;
  funcao: string;
  ordem: string;
  ativo: boolean;
  servicoIds: string[];
  horaInicio: string;
  horaFim: string;
  intervaloInicio: string;
  intervaloFim: string;
  dias: number[];
}

function formularioVazio(ordem: number): Formulario {
  return {
    nome: '',
    funcao: '',
    ordem: String(ordem),
    ativo: true,
    servicoIds: [],
    horaInicio: ABERTURA,
    horaFim: FECHAMENTO,
    intervaloInicio: '12:00',
    intervaloFim: '13:00',
    dias: [...DIAS_UTEIS],
  };
}

/** Ao editar, o horário simplificado é preenchido a partir do primeiro horário existente. */
function formularioDe(p: Profissional): Formulario {
  const h = p.horarios?.[0];
  return {
    id: p.id,
    nome: p.nome,
    funcao: p.funcao,
    ordem: String(p.ordem),
    ativo: p.ativo,
    servicoIds: [...(p.servicoIds ?? [])],
    horaInicio: h?.horaInicio ?? ABERTURA,
    horaFim: h?.horaFim ?? FECHAMENTO,
    intervaloInicio: h?.intervaloInicio ?? '',
    intervaloFim: h?.intervaloFim ?? '',
    dias: (p.horarios ?? []).map((x) => x.diaSemana).sort((a, b) => a - b),
  };
}

function validar(f: Formulario): string {
  if (f.nome.trim().length < 2) return 'Informe o nome.';
  if (f.funcao.trim().length < 2) return 'Informe a função (ex.: Manicure).';
  if (!Number.isInteger(Number(f.ordem)) || Number(f.ordem) < 0) return 'A ordem precisa ser um número inteiro (0 ou mais).';
  if (f.servicoIds.length === 0) return 'Marque pelo menos um serviço que a profissional presta.';
  if (f.dias.length === 0) return 'Marque pelo menos um dia de trabalho.';
  if (!f.horaInicio || !f.horaFim || f.horaInicio >= f.horaFim) return 'O início do expediente deve ser antes do fim.';
  if (f.horaInicio < ABERTURA || f.horaFim > FECHAMENTO) return `O horário deve ficar entre ${ABERTURA} e ${FECHAMENTO} (RN01).`;
  const temIntervalo = Boolean(f.intervaloInicio || f.intervaloFim);
  if (temIntervalo) {
    if (!f.intervaloInicio || !f.intervaloFim) return 'Preencha início e fim do intervalo (ou deixe os dois vazios).';
    if (!(f.horaInicio < f.intervaloInicio && f.intervaloInicio < f.intervaloFim && f.intervaloFim < f.horaFim)) {
      return 'O intervalo precisa ficar dentro do expediente.';
    }
  }
  return '';
}

function alternar<T>(lista: T[], item: T): T[] {
  return lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item];
}

/** Cadastro de profissionais, serviços que prestam e horários (RF03, PB-03) — só ADMIN. */
export function Profissionais() {
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [form, setForm] = useState<Formulario | null>(null);
  const [erroForm, setErroForm] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [inativando, setInativando] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const [ps, ss] = await Promise.all([api.listarProfissionais(), api.listarServicos()]);
      setProfissionais([...(ps ?? [])].sort((a, b) => a.ordem - b.ordem));
      setServicos(ss ?? []);
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível carregar os profissionais.'));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const nomeServico = useMemo(() => new Map(servicos.map((s) => [s.id, s.nome])), [servicos]);
  // No formulário: serviços ativos + os inativos que a profissional já presta.
  const servicosDoForm = useMemo(
    () => servicos.filter((s) => s.ativo || form?.servicoIds.includes(s.id)),
    [servicos, form?.servicoIds],
  );

  function abrir(p?: Profissional) {
    setSucesso('');
    setErroForm('');
    const proximaOrdem = profissionais.reduce((m, x) => Math.max(m, x.ordem), 0) + 1;
    setForm(p ? formularioDe(p) : formularioVazio(proximaOrdem));
  }

  const atualizar = (parcial: Partial<Formulario>) => setForm((f) => (f ? { ...f, ...parcial } : f));

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    if (!form) return;
    const problema = validar(form);
    if (problema) {
      setErroForm(problema);
      return;
    }
    const dados: DadosProfissional = {
      nome: form.nome.trim(),
      funcao: form.funcao.trim(),
      ordem: Number(form.ordem),
      ativo: form.ativo,
      servicoIds: form.servicoIds,
      horarios: montarHorarios(form),
    };
    setSalvando(true);
    setErroForm('');
    try {
      if (form.id) await api.atualizarProfissional(form.id, dados);
      else await api.criarProfissional(dados);
      setSucesso(form.id ? 'Profissional atualizada.' : 'Profissional cadastrada.');
      setForm(null);
      await carregar();
    } catch (e) {
      setErroForm(mensagemDoErro(e, 'Não foi possível salvar.'));
    } finally {
      setSalvando(false);
    }
  }

  async function inativar(p: Profissional) {
    setErro('');
    setSucesso('');
    try {
      await api.inativarProfissional(p.id);
      setSucesso(`${p.nome} foi inativada e não recebe novos agendamentos.`);
      setInativando(null);
      await carregar();
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível inativar.'));
    }
  }

  return (
    <>
      <Cabecalho titulo="Profissionais" comoH1 />
      <main className="mx-auto max-w-md space-y-4 px-4 pt-4 pb-4">
        <Aviso tipo="erro">{erro}</Aviso>
        <Aviso tipo="sucesso">{sucesso}</Aviso>

        {form ? (
          <form onSubmit={salvar} noValidate className="space-y-3 rounded-lg bg-white p-4 shadow-sm" aria-labelledby="titulo-form-prof">
            <h2 id="titulo-form-prof" className="text-lg font-bold text-marca-800">
              {form.id ? 'Editar profissional' : 'Nova profissional'}
            </h2>
            <div>
              <label htmlFor="prof-nome" className={classeRotulo}>
                Nome
              </label>
              <input id="prof-nome" className={classeCampo} value={form.nome} maxLength={120} onChange={(e) => atualizar({ nome: e.target.value })} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label htmlFor="prof-funcao" className={classeRotulo}>
                  Função
                </label>
                <input
                  id="prof-funcao"
                  className={classeCampo}
                  value={form.funcao}
                  maxLength={60}
                  placeholder="Manicure"
                  onChange={(e) => atualizar({ funcao: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="prof-ordem" className={classeRotulo}>
                  Ordem
                </label>
                <input
                  id="prof-ordem"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  className={classeCampo}
                  value={form.ordem}
                  onChange={(e) => atualizar({ ordem: e.target.value })}
                  aria-describedby="ajuda-ordem"
                />
              </div>
            </div>
            <p id="ajuda-ordem" className="-mt-1 text-xs text-stone-600">
              A ordem desempata o "Qualquer profissional" (RN04): menor número é escolhido primeiro.
            </p>
            <label className="flex min-h-[44px] items-center gap-3 text-sm text-stone-700">
              <input type="checkbox" className="h-5 w-5" checked={form.ativo} onChange={(e) => atualizar({ ativo: e.target.checked })} />
              Ativa (recebe agendamentos)
            </label>

            <fieldset className="min-w-0">
              <legend className={classeRotulo}>Serviços que presta</legend>
              {servicosDoForm.length === 0 ? (
                <p className="mt-1 text-sm text-stone-600">Cadastre serviços antes.</p>
              ) : (
                <div className="mt-1 grid grid-cols-1 gap-1">
                  {servicosDoForm.map((s) => (
                    <label key={s.id} className="flex min-h-[44px] items-center gap-3 rounded-lg px-1 text-sm text-stone-700 hover:bg-creme-50">
                      <input
                        type="checkbox"
                        className="h-5 w-5"
                        checked={form.servicoIds.includes(s.id)}
                        onChange={() => atualizar({ servicoIds: alternar(form.servicoIds, s.id) })}
                      />
                      {s.nome}
                      <span className="text-xs text-stone-600">({s.categoria})</span>
                    </label>
                  ))}
                </div>
              )}
            </fieldset>

            <fieldset className="min-w-0 rounded-lg border border-stone-200 p-3">
              <legend className={`${classeRotulo} px-1`}>Horário de trabalho</legend>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prof-inicio" className="block text-xs font-semibold text-stone-600">
                    Início
                  </label>
                  <input id="prof-inicio" type="time" min={ABERTURA} max={FECHAMENTO} step={1800} className={classeCampo} value={form.horaInicio} onChange={(e) => atualizar({ horaInicio: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="prof-fim" className="block text-xs font-semibold text-stone-600">
                    Fim
                  </label>
                  <input id="prof-fim" type="time" min={ABERTURA} max={FECHAMENTO} step={1800} className={classeCampo} value={form.horaFim} onChange={(e) => atualizar({ horaFim: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="prof-int-inicio" className="block text-xs font-semibold text-stone-600">
                    Intervalo: início
                  </label>
                  <input id="prof-int-inicio" type="time" step={1800} className={classeCampo} value={form.intervaloInicio} onChange={(e) => atualizar({ intervaloInicio: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="prof-int-fim" className="block text-xs font-semibold text-stone-600">
                    Intervalo: fim
                  </label>
                  <input id="prof-int-fim" type="time" step={1800} className={classeCampo} value={form.intervaloFim} onChange={(e) => atualizar({ intervaloFim: e.target.value })} />
                </div>
              </div>
              <p className="mt-2 text-xs font-semibold text-stone-600" id="rotulo-dias">
                Dias de trabalho
              </p>
              <div className="mt-1 grid grid-cols-6 gap-1" role="group" aria-labelledby="rotulo-dias">
                {DIAS_UTEIS.map((dia) => {
                  const marcado = form.dias.includes(dia);
                  return (
                    <label
                      key={dia}
                      className={`flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border text-xs font-semibold focus-within:ring-2 focus-within:ring-marca-600 ${
                        marcado ? 'border-marca-600 bg-marca-100 text-marca-800' : 'border-stone-400 bg-white text-stone-700'
                      }`}
                    >
                      <input type="checkbox" className="sr-only" checked={marcado} onChange={() => atualizar({ dias: alternar(form.dias, dia) })} />
                      {DIAS_SEMANA_CURTOS[dia]}
                    </label>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-stone-600">Todos os dias marcados usam o mesmo horário. Domingo é fechado (RN01).</p>
            </fieldset>

            <Aviso tipo="erro">{erroForm}</Aviso>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" className={classeBotaoSecundario} onClick={() => setForm(null)} disabled={salvando}>
                Cancelar
              </button>
              <button type="submit" className={classeBotaoPrimario} disabled={salvando}>
                {salvando ? 'Salvando…' : 'Salvar'}
              </button>
            </div>
          </form>
        ) : (
          <button type="button" className={classeBotaoPrimario} onClick={() => abrir()}>
            + Nova profissional
          </button>
        )}

        {carregando && profissionais.length === 0 ? (
          <Carregando texto="Carregando profissionais…" />
        ) : profissionais.length === 0 ? (
          <p className="text-center text-sm text-stone-600">Nenhuma profissional cadastrada.</p>
        ) : (
          <ul className="space-y-3" aria-label="Profissionais cadastradas">
            {profissionais.map((p, i) => {
              const h = p.horarios?.[0];
              const dias = (p.horarios ?? []).map((x) => DIAS_SEMANA_CURTOS[x.diaSemana]).join(', ');
              return (
                <li key={p.id} className={`rounded-lg border-l-4 bg-white p-3 shadow-sm ${p.ativo ? corDoIndice(i) : 'border-l-stone-300 opacity-70'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-stone-800">
                      {p.nome} <span className="font-normal text-stone-600">({p.funcao})</span>
                    </p>
                    {!p.ativo && <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs font-semibold text-stone-600">Inativa</span>}
                  </div>
                  <p className="text-sm text-stone-600">
                    {(p.servicoIds ?? []).map((id) => nomeServico.get(id) ?? '—').join(', ') || 'Sem serviços'}
                  </p>
                  <p className="text-xs text-stone-600">
                    {h ? `${dias} • ${h.horaInicio}–${h.horaFim}${h.intervaloInicio ? ` (intervalo ${h.intervaloInicio}–${h.intervaloFim})` : ''}` : 'Sem horário cadastrado'}
                  </p>
                  {inativando === p.id ? (
                    <div className="mt-2 rounded-lg bg-creme-50 p-2">
                      <p className="text-sm text-stone-700">Inativar {p.nome}? Ela deixa de receber novos agendamentos.</p>
                      <div className="mt-2 flex gap-2">
                        <button type="button" className={`${classeBotaoPequeno} flex-1 border-red-500 bg-red-600 text-white`} onClick={() => inativar(p)}>
                          Sim, inativar
                        </button>
                        <button type="button" className={`${classeBotaoPequeno} flex-1 border-stone-400 text-stone-700`} onClick={() => setInativando(null)}>
                          Voltar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 flex gap-2">
                      <button type="button" className={`${classeBotaoPequeno} flex-1 border-marca-700 text-marca-700`} onClick={() => abrir(p)}>
                        Editar
                      </button>
                      {p.ativo && (
                        <button
                          type="button"
                          className={`${classeBotaoPequeno} flex-1 border-red-400 text-red-600`}
                          onClick={() => {
                            setSucesso('');
                            setInativando(p.id);
                          }}
                        >
                          Inativar
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
