import { type FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as api from '../services/api';
import { mensagemDoErro } from '../services/erros';
import type { CaixaProfissional, ExtratoCaixa, MovimentoCaixa } from '../services/tipos';
import { formatarMoeda, lerValorMonetario, paraNumero, rotuloDiaCurto } from '../utils/formatacao';
import { Aviso } from './Aviso';
import { Carregando } from './Carregando';
import { classeBotaoPequeno, classeCampo, classeRotulo } from './estilos';

const botaoCheio = `${classeBotaoPequeno} flex-1 border-marca-600 bg-marca-600 text-white hover:border-marca-700 hover:bg-marca-700`;
const botaoVazado = `${classeBotaoPequeno} flex-1 border-marca-700 bg-white text-marca-700 hover:bg-marca-50`;

/**
 * Caixa por profissional (issue #24): saldo acumulado das comissões menos as retiradas.
 * ADMIN vê todos e registra/exclui retiradas; PROFISSIONAL só consulta o próprio caixa.
 * O saldo nunca fica negativo: a tela barra o valor acima do saldo e a API confere de novo com trava.
 */
export function CaixaProfissionais({ ehAdmin }: { ehAdmin: boolean }) {
  const [caixas, setCaixas] = useState<CaixaProfissional[] | null>(null);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  // Incrementada a cada retirada registrada/excluída: recarrega saldos e extratos abertos.
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    let ativo = true;
    setErro('');
    api
      .listarCaixas()
      .then((c) => ativo && setCaixas(c ?? []))
      .catch((e) => ativo && setErro(mensagemDoErro(e, 'Não foi possível carregar o caixa.')));
    return () => {
      ativo = false;
    };
  }, [versao]);

  const aoMudar = (mensagem: string) => {
    setSucesso(mensagem);
    setVersao((v) => v + 1);
  };

  const totalAPagar = (caixas ?? []).reduce((soma, c) => soma + paraNumero(c.saldo), 0);

  return (
    <div className="space-y-4 pb-4">
      <Aviso tipo="erro">{erro}</Aviso>
      <Aviso tipo="sucesso">{sucesso}</Aviso>

      {caixas === null ? (
        !erro && <Carregando texto="Carregando caixa…" />
      ) : (
        <>
          {ehAdmin && (
            <section className="rounded-lg bg-white p-5 text-center shadow-sm" aria-labelledby="titulo-total-pagar">
              <h2 id="titulo-total-pagar" className="text-sm font-bold uppercase tracking-wide text-stone-600">
                Total a pagar
              </h2>
              <p className="mt-1 text-4xl font-bold text-green-700">{formatarMoeda(totalAPagar)}</p>
              <p className="mt-2 text-xs text-stone-600">Soma dos saldos de todos os profissionais.</p>
            </section>
          )}

          {caixas.length === 0 ? (
            <p className="rounded-lg bg-white p-4 text-center text-sm text-stone-600 shadow-sm">Nenhum caixa para mostrar.</p>
          ) : (
            <ul className="space-y-3">
              {caixas.map((c) => (
                <CartaoCaixa key={c.profissional.id} caixa={c} ehAdmin={ehAdmin} versao={versao} aoMudar={aoMudar} />
              ))}
            </ul>
          )}
          <p className="text-xs text-stone-600">
            Entram no caixa os 40% de cada atendimento marcado como Concluído/Pago. As retiradas são os pagamentos já feitos ao
            profissional.
          </p>
        </>
      )}
    </div>
  );
}

interface PropsCartao {
  caixa: CaixaProfissional;
  ehAdmin: boolean;
  versao: number;
  aoMudar: (mensagem: string) => void;
}

function CartaoCaixa({ caixa, ehAdmin, versao, aoMudar }: PropsCartao) {
  const { profissional } = caixa;
  const saldo = paraNumero(caixa.saldo);
  const [formAberto, setFormAberto] = useState(false);
  // O profissional vê o próprio extrato direto; a proprietária abre quando quiser.
  const [extratoAberto, setExtratoAberto] = useState(!ehAdmin);
  const idBase = `caixa-${profissional.id}`;

  return (
    <li className="rounded-lg bg-white p-4 shadow-sm">
      <h3 className="font-semibold text-stone-800">
        {profissional.nome}
        {profissional.funcao ? ` (${profissional.funcao})` : ''}
        {!profissional.ativo && <span className="font-normal text-stone-600"> — inativo</span>}
      </h3>
      <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-stone-600">Saldo</p>
      <p className={`text-2xl font-bold ${saldo > 0 ? 'text-green-700' : 'text-stone-600'}`}>{formatarMoeda(caixa.saldo)}</p>
      <p className="mt-1 text-xs text-stone-600">
        Comissões: {formatarMoeda(caixa.totalComissoes)} • Já pago: {formatarMoeda(caixa.totalRetiradas)}
        {paraNumero(caixa.emAnalise) > 0 && <> • Em análise: {formatarMoeda(caixa.emAnalise)}</>}
      </p>

      <div className="mt-3 flex gap-2">
        {ehAdmin && (
          <button type="button" className={botaoCheio} disabled={saldo <= 0 || formAberto} onClick={() => setFormAberto(true)}>
            Registrar retirada
          </button>
        )}
        <button
          type="button"
          className={botaoVazado}
          aria-expanded={extratoAberto}
          aria-controls={`${idBase}-extrato`}
          onClick={() => setExtratoAberto((a) => !a)}
        >
          {extratoAberto ? 'Ocultar extrato' : 'Ver extrato'}
        </button>
      </div>

      {ehAdmin && formAberto && <FormRetirada caixa={caixa} idBase={idBase} aoFechar={() => setFormAberto(false)} aoRegistrar={aoMudar} />}

      {extratoAberto && (
        <div id={`${idBase}-extrato`} className="mt-3 border-t border-stone-200 pt-3">
          <Extrato profissionalId={profissional.id} nome={profissional.nome} ehAdmin={ehAdmin} versao={versao} aoMudar={aoMudar} />
        </div>
      )}
    </li>
  );
}

interface PropsForm {
  caixa: CaixaProfissional;
  idBase: string;
  aoFechar: () => void;
  aoRegistrar: (mensagem: string) => void;
}

function FormRetirada({ caixa, idBase, aoFechar, aoRegistrar }: PropsForm) {
  const saldo = paraNumero(caixa.saldo);
  const [valor, setValor] = useState('');
  const [observacao, setObservacao] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  /** Mesmas regras da API: maior que zero, até 2 casas e nunca acima do saldo. */
  function validar(numero: number): string {
    if (!Number.isFinite(numero) || numero <= 0) return 'Informe um valor maior que zero.';
    if (Math.abs(numero * 100 - Math.round(numero * 100)) > 1e-6) return 'Use no máximo 2 casas decimais.';
    if (numero > saldo + 1e-9) return `O valor passa do saldo disponível (${formatarMoeda(saldo)}).`;
    return '';
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const numero = lerValorMonetario(valor);
    const problema = validar(numero);
    setErro(problema);
    if (problema) return;

    setSalvando(true);
    try {
      const r = await api.registrarRetirada(caixa.profissional.id, {
        valor: numero,
        observacao: observacao.trim() || null,
      });
      aoFechar();
      aoRegistrar(`Retirada de ${formatarMoeda(numero)} registrada para ${caixa.profissional.nome}. Saldo: ${formatarMoeda(r.saldo)}.`);
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível registrar a retirada.'));
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="mt-3 space-y-3 rounded-lg bg-creme-50 p-3">
      <div>
        <label htmlFor={`${idBase}-valor`} className={classeRotulo}>
          Valor da retirada
        </label>
        <input
          id={`${idBase}-valor`}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          aria-describedby={`${idBase}-disponivel`}
          className={classeCampo}
          value={valor}
          onChange={(e) => {
            setValor(e.target.value);
            setErro('');
          }}
        />
        <p id={`${idBase}-disponivel`} className="mt-1 flex items-center justify-between gap-2 text-xs text-stone-600">
          <span>Disponível: {formatarMoeda(saldo)}</span>
          <button
            type="button"
            className="min-h-[44px] font-semibold text-marca-700 underline hover:text-marca-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600"
            onClick={() => {
              setValor(saldo.toFixed(2).replace('.', ','));
              setErro('');
            }}
          >
            Usar saldo total
          </button>
        </p>
      </div>
      <div>
        <label htmlFor={`${idBase}-obs`} className={classeRotulo}>
          Observação (opcional)
        </label>
        <input
          id={`${idBase}-obs`}
          maxLength={200}
          placeholder="Ex.: Pix, dinheiro"
          className={classeCampo}
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
        />
      </div>
      <Aviso tipo="erro">{erro}</Aviso>
      <div className="flex gap-2">
        <button type="submit" className={botaoCheio} disabled={salvando}>
          {salvando ? 'Salvando…' : 'Confirmar retirada'}
        </button>
        <button type="button" className={botaoVazado} disabled={salvando} onClick={aoFechar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

interface PropsExtrato {
  profissionalId: string;
  nome: string;
  ehAdmin: boolean;
  versao: number;
  aoMudar: (mensagem: string) => void;
}

function Extrato({ profissionalId, nome, ehAdmin, versao, aoMudar }: PropsExtrato) {
  const [extrato, setExtrato] = useState<ExtratoCaixa | null>(null);
  const [erro, setErro] = useState('');
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  useEffect(() => {
    let ativo = true;
    setErro('');
    api
      .obterExtratoCaixa(profissionalId)
      .then((e) => ativo && setExtrato(e ?? null))
      .catch((e) => ativo && setErro(mensagemDoErro(e, 'Não foi possível carregar o extrato.')));
    return () => {
      ativo = false;
    };
  }, [profissionalId, versao]);

  async function excluir(id: string) {
    setExcluindo(true);
    try {
      await api.excluirRetirada(id);
      setConfirmando(null);
      aoMudar(`Retirada excluída. O valor voltou ao saldo de ${nome}.`);
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível excluir a retirada.'));
    } finally {
      setExcluindo(false);
    }
  }

  if (erro) return <Aviso tipo="erro">{erro}</Aviso>;
  if (!extrato) return <Carregando texto="Carregando extrato…" />;
  if (extrato.movimentos.length === 0) return <p className="text-sm text-stone-600">Nenhuma movimentação ainda.</p>;

  const chave = (m: MovimentoCaixa) => (m.tipo === 'RETIRADA' ? m.id : `c-${m.data}`);

  return (
    <ul aria-label={`Extrato de ${nome}`} className="divide-y divide-stone-100 text-sm">
      {extrato.movimentos.map((m) => (
        <li key={chave(m)} className="py-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="font-semibold text-stone-800">{rotuloDiaCurto(m.data)}</span>{' '}
              {m.tipo === 'COMISSAO' ? (
                <span className="text-stone-600">
                  • {/* Issue #26: leva ao Balanço do dia já filtrado pela data e pelo profissional. */}
                  <Link
                    to={`/admin/financeiro?data=${m.data}&profissional=${encodeURIComponent(profissionalId)}`}
                    title="Ver os atendimentos no Balanço do dia"
                    className="font-semibold text-marca-700 underline hover:text-marca-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600"
                  >
                    {m.atendimentos} {m.atendimentos === 1 ? 'atendimento' : 'atendimentos'}
                  </Link>
                </span>
              ) : (
                <span className="text-stone-600">
                  • Retirada{m.observacao ? ` — ${m.observacao}` : ''}
                  {m.registradaPor ? <span className="block text-xs">por {m.registradaPor}</span> : null}
                </span>
              )}
            </div>
            <span className={`whitespace-nowrap font-semibold ${m.tipo === 'COMISSAO' ? 'text-green-700' : 'text-stone-800'}`}>
              {m.tipo === 'COMISSAO' ? '+' : '−'} {formatarMoeda(m.valor)}
            </span>
          </div>

          {ehAdmin &&
            m.tipo === 'RETIRADA' &&
            (confirmando === m.id ? (
              <div className="mt-2 rounded-lg bg-creme-50 p-2">
                <p className="text-xs text-stone-800">Excluir esta retirada? O valor volta ao saldo.</p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    disabled={excluindo}
                    onClick={() => excluir(m.id)}
                    className={`${classeBotaoPequeno} flex-1 border-red-600 bg-red-600 text-white hover:bg-red-700`}
                  >
                    {excluindo ? 'Excluindo…' : 'Sim, excluir'}
                  </button>
                  <button
                    type="button"
                    disabled={excluindo}
                    onClick={() => setConfirmando(null)}
                    className={`${classeBotaoPequeno} flex-1 border-stone-400 bg-white text-stone-700 hover:bg-stone-100`}
                  >
                    Voltar
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                aria-label="Excluir retirada"
                onClick={() => setConfirmando(m.id)}
                className={`${classeBotaoPequeno} mt-1 border-transparent bg-white text-red-700 hover:bg-red-50`}
              >
                Excluir
              </button>
            ))}
        </li>
      ))}
    </ul>
  );
}
