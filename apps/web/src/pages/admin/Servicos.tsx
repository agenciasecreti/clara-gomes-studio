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
import type { DadosServico, Servico } from '../../services/tipos';
import { formatarMoeda, lerValorMonetario } from '../../utils/formatacao';

interface Formulario {
  id?: string;
  nome: string;
  categoria: string;
  valor: string;
  duracaoMinutos: string;
  ativo: boolean;
}

const VAZIO: Formulario = { nome: '', categoria: '', valor: '', duracaoMinutos: '60', ativo: true };

function validar(f: Formulario): string {
  if (!f.nome.trim()) return 'Informe o nome do serviço.';
  if (!f.categoria.trim()) return 'Informe a categoria.';
  const valor = lerValorMonetario(f.valor);
  if (!Number.isFinite(valor) || valor <= 0) return 'Informe um valor maior que zero (ex.: 55,00).';
  if (Math.abs(valor * 100 - Math.round(valor * 100)) > 1e-6) return 'Use no máximo 2 casas decimais no valor.';
  const duracao = Number(f.duracaoMinutos);
  if (!Number.isInteger(duracao) || duracao < 15 || duracao > 600) return 'A duração deve ser de 15 a 600 minutos.';
  return '';
}

/** Catálogo de serviços e preços (US05, RF02) — só ADMIN. */
export function Servicos() {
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
      setServicos((await api.listarServicos()) ?? []);
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível carregar os serviços.'));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const ordenados = useMemo(
    () =>
      [...servicos].sort(
        (a, b) =>
          Number(b.ativo) - Number(a.ativo) ||
          a.categoria.localeCompare(b.categoria, 'pt-BR') ||
          a.nome.localeCompare(b.nome, 'pt-BR'),
      ),
    [servicos],
  );
  const categorias = useMemo(() => [...new Set(servicos.map((s) => s.categoria))].sort(), [servicos]);

  function abrir(servico?: Servico) {
    setSucesso('');
    setErroForm('');
    setForm(
      servico
        ? {
            id: servico.id,
            nome: servico.nome,
            categoria: servico.categoria,
            valor: String(servico.valor).replace('.', ','),
            duracaoMinutos: String(servico.duracaoMinutos),
            ativo: servico.ativo,
          }
        : { ...VAZIO },
    );
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    if (!form) return;
    const problema = validar(form);
    if (problema) {
      setErroForm(problema);
      return;
    }
    const dados: DadosServico = {
      nome: form.nome.trim(),
      categoria: form.categoria.trim(),
      valor: lerValorMonetario(form.valor), // número no corpo do POST/PUT (contrato)
      duracaoMinutos: Number(form.duracaoMinutos),
      ativo: form.ativo,
    };
    setSalvando(true);
    setErroForm('');
    try {
      if (form.id) await api.atualizarServico(form.id, dados);
      else await api.criarServico(dados);
      setSucesso(form.id ? 'Serviço atualizado.' : 'Serviço cadastrado.');
      setForm(null);
      await carregar();
    } catch (e) {
      setErroForm(mensagemDoErro(e, 'Não foi possível salvar o serviço.'));
    } finally {
      setSalvando(false);
    }
  }

  async function inativar(servico: Servico) {
    setErro('');
    setSucesso('');
    try {
      await api.inativarServico(servico.id);
      setSucesso(`"${servico.nome}" foi inativado e não aparece mais para os clientes.`);
      setInativando(null);
      await carregar();
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível inativar o serviço.'));
    }
  }

  const atualizar = (parcial: Partial<Formulario>) => setForm((f) => (f ? { ...f, ...parcial } : f));

  return (
    <>
      <Cabecalho titulo="Serviços e Preços" comoH1 />
      <main className="mx-auto max-w-md space-y-4 px-4 pt-4 pb-4">
        <Aviso tipo="erro">{erro}</Aviso>
        <Aviso tipo="sucesso">{sucesso}</Aviso>

        {form ? (
          <form onSubmit={salvar} noValidate className="space-y-3 rounded-lg bg-white p-4 shadow-sm" aria-labelledby="titulo-form-servico">
            <h2 id="titulo-form-servico" className="text-lg font-bold text-marca-800">
              {form.id ? 'Editar serviço' : 'Novo serviço'}
            </h2>
            <div>
              <label htmlFor="servico-nome" className={classeRotulo}>
                Nome
              </label>
              <input id="servico-nome" className={classeCampo} value={form.nome} maxLength={120} onChange={(e) => atualizar({ nome: e.target.value })} />
            </div>
            <div>
              <label htmlFor="servico-categoria" className={classeRotulo}>
                Categoria
              </label>
              <input
                id="servico-categoria"
                className={classeCampo}
                list="lista-categorias"
                value={form.categoria}
                maxLength={60}
                onChange={(e) => atualizar({ categoria: e.target.value })}
              />
              <datalist id="lista-categorias">
                {categorias.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="servico-valor" className={classeRotulo}>
                  Valor (R$)
                </label>
                <input
                  id="servico-valor"
                  inputMode="decimal"
                  className={classeCampo}
                  value={form.valor}
                  placeholder="55,00"
                  onChange={(e) => atualizar({ valor: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="servico-duracao" className={classeRotulo}>
                  Duração (min)
                </label>
                <input
                  id="servico-duracao"
                  type="number"
                  inputMode="numeric"
                  min={15}
                  max={600}
                  step={5}
                  className={classeCampo}
                  value={form.duracaoMinutos}
                  onChange={(e) => atualizar({ duracaoMinutos: e.target.value })}
                />
              </div>
            </div>
            <label className="flex min-h-[44px] items-center gap-3 text-sm text-stone-700">
              <input type="checkbox" className="h-5 w-5" checked={form.ativo} onChange={(e) => atualizar({ ativo: e.target.checked })} />
              Ativo (aparece no agendamento online)
            </label>
            {form.id && (
              <p className="text-xs text-stone-600">O novo preço vale para novos agendamentos; os já marcados mantêm o valor original.</p>
            )}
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
            + Novo serviço
          </button>
        )}

        {carregando && servicos.length === 0 ? (
          <Carregando texto="Carregando serviços…" />
        ) : ordenados.length === 0 ? (
          <p className="text-center text-sm text-stone-600">Nenhum serviço cadastrado.</p>
        ) : (
          <ul className="space-y-3" aria-label="Serviços cadastrados">
            {ordenados.map((s) => (
              <li key={s.id} className={`rounded-lg border-l-4 bg-white p-3 shadow-sm ${s.ativo ? 'border-l-marca-400' : 'border-l-stone-300 opacity-70'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-stone-800">{s.nome}</p>
                    <p className="text-sm text-stone-600">
                      {s.categoria} • {formatarMoeda(s.valor)} • {s.duracaoMinutos} min
                    </p>
                  </div>
                  {!s.ativo && <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs font-semibold text-stone-600">Inativo</span>}
                </div>
                {inativando === s.id ? (
                  <div className="mt-2 rounded-lg bg-creme-50 p-2">
                    <p className="text-sm text-stone-700">Inativar "{s.nome}"? Ele deixa de aparecer para os clientes.</p>
                    <div className="mt-2 flex gap-2">
                      <button type="button" className={`${classeBotaoPequeno} flex-1 border-red-500 bg-red-600 text-white`} onClick={() => inativar(s)}>
                        Sim, inativar
                      </button>
                      <button type="button" className={`${classeBotaoPequeno} flex-1 border-stone-400 text-stone-700`} onClick={() => setInativando(null)}>
                        Voltar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2 flex gap-2">
                    <button type="button" className={`${classeBotaoPequeno} flex-1 border-marca-700 text-marca-700`} onClick={() => abrir(s)}>
                      Editar
                    </button>
                    {s.ativo && (
                      <button
                        type="button"
                        className={`${classeBotaoPequeno} flex-1 border-red-400 text-red-600`}
                        onClick={() => {
                          setSucesso('');
                          setInativando(s.id);
                        }}
                      >
                        Inativar
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
