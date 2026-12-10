import { type FormEvent, useCallback, useEffect, useState } from 'react';
import * as api from '../services/api';
import { mensagemDoErro } from '../services/erros';
import type { PedidoSaque, PedidosSaque as Dados, StatusPedidoSaque } from '../services/tipos';
import { dataLocalISO, formatarDataBR, formatarMoeda, lerValorMonetario, paraNumero } from '../utils/formatacao';
import { Aviso } from './Aviso';
import { Carregando } from './Carregando';
import { classeBotaoPequeno, classeBotaoPrimario, classeCampo, classeRotulo } from './estilos';

const botaoCheio = `${classeBotaoPequeno} flex-1 border-marca-600 bg-marca-600 text-white hover:border-marca-700 hover:bg-marca-700`;
const botaoClaro = `${classeBotaoPequeno} flex-1 border-stone-400 bg-white text-stone-700 hover:bg-stone-100`;
const VAZIO: Dados = { resumo: null, pedidos: [] };

const ROTULOS: Record<StatusPedidoSaque, string> = {
  PENDENTE: 'Em análise',
  PAGO: 'Pago',
  RECUSADO: 'Recusado',
  CANCELADO: 'Cancelado',
};
// Mesmos pares de cor dos selos da agenda (já verificados em scripts/verificar-contraste.mjs).
const ESTILOS: Record<StatusPedidoSaque, string> = {
  PENDENTE: 'bg-amber-100 text-amber-800',
  PAGO: 'bg-green-100 text-green-800',
  RECUSADO: 'bg-red-100 text-red-800',
  CANCELADO: 'bg-stone-200 text-stone-700',
};

const dataDoInstante = (iso: string) => formatarDataBR(dataLocalISO(new Date(iso)));

function Selo({ status }: { status: StatusPedidoSaque }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${ESTILOS[status]}`}>{ROTULOS[status]}</span>;
}

/**
 * Pedidos de saque (L28), por cima do caixa da issue #24.
 * PROFISSIONAL pede um valor até o disponível (saldo − pedidos em análise) e pode cancelar enquanto está em análise.
 * ADMIN vê os pendentes e paga (vira uma retirada no caixa) ou recusa com motivo.
 * `aoMudar` avisa a tela para recarregar os saldos do caixa.
 */
export function PedidosSaque({ ehAdmin, aoMudar }: { ehAdmin: boolean; aoMudar: () => void }) {
  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const carregar = useCallback(async () => {
    try {
      setDados((await api.listarPedidosSaque()) ?? VAZIO);
    } catch (e) {
      setDados(VAZIO);
      setErro(mensagemDoErro(e, 'Não foi possível carregar os pedidos de saque.'));
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const concluido = async (mensagem: string) => {
    setErro('');
    setSucesso(mensagem);
    await carregar();
    aoMudar();
  };

  if (!dados) return <Carregando texto="Carregando pedidos de saque…" />;

  return (
    <div className="space-y-3">
      <Aviso tipo="erro">{erro}</Aviso>
      <Aviso tipo="sucesso">{sucesso}</Aviso>
      {ehAdmin ? (
        <PendentesAdmin pedidos={dados.pedidos} aoConcluir={concluido} aoErrar={setErro} />
      ) : (
        <MeusPedidos dados={dados} aoConcluir={concluido} aoErrar={setErro} />
      )}
    </div>
  );
}

interface PropsAcoes {
  aoConcluir: (mensagem: string) => Promise<void>;
  aoErrar: (mensagem: string) => void;
}

// ---------------------------------------------------------------------------
// Profissional: pedir saque e acompanhar os pedidos
// ---------------------------------------------------------------------------

function MeusPedidos({ dados, aoConcluir, aoErrar }: { dados: Dados } & PropsAcoes) {
  const disponivel = paraNumero(dados.resumo?.disponivel);
  const [valor, setValor] = useState('');
  const [observacao, setObservacao] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function pedir(evento: FormEvent) {
    evento.preventDefault();
    const numero = lerValorMonetario(valor);
    if (!Number.isFinite(numero) || numero <= 0) return aoErrar('Informe um valor maior que zero.');
    if (Math.abs(numero * 100 - Math.round(numero * 100)) > 1e-6) return aoErrar('Use no máximo 2 casas decimais.');
    if (numero > disponivel + 1e-9) return aoErrar(`O valor passa do disponível (${formatarMoeda(disponivel)}).`);

    setEnviando(true);
    try {
      await api.solicitarSaque({ valor: numero, observacao: observacao.trim() || null });
      setValor('');
      setObservacao('');
      await aoConcluir(`Pedido de ${formatarMoeda(numero)} enviado. Aguarde a aprovação.`);
    } catch (e) {
      aoErrar(mensagemDoErro(e, 'Não foi possível enviar o pedido.'));
    } finally {
      setEnviando(false);
    }
  }

  async function cancelar(id: string) {
    setEnviando(true);
    try {
      await api.cancelarPedidoSaque(id);
      await aoConcluir('Pedido cancelado. O valor voltou para o disponível.');
    } catch (e) {
      aoErrar(mensagemDoErro(e, 'Não foi possível cancelar o pedido.'));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section aria-labelledby="titulo-pedir-saque" className="rounded-lg bg-white p-4 shadow-sm">
      <h2 id="titulo-pedir-saque" className="text-base font-bold text-marca-800">
        Pedir saque
      </h2>
      <p className="mt-1 text-sm text-stone-600">
        Disponível: <span className="font-bold text-green-700">{formatarMoeda(disponivel)}</span>
        {paraNumero(dados.resumo?.emAnalise) > 0 && <> • Em análise: {formatarMoeda(dados.resumo?.emAnalise)}</>}
      </p>

      <form onSubmit={pedir} noValidate className="mt-3 space-y-3">
        <div>
          <label htmlFor="valor-pedido" className={classeRotulo}>
            Valor do saque
          </label>
          <div className="flex gap-2">
            <input
              id="valor-pedido"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              className={classeCampo}
              value={valor}
              onChange={(e) => setValor(e.target.value)}
            />
            <button
              type="button"
              disabled={disponivel <= 0}
              onClick={() => setValor(disponivel.toFixed(2).replace('.', ','))}
              className={`${classeBotaoPequeno} mt-1 shrink-0 border-marca-700 bg-white text-marca-700 hover:bg-marca-50`}
            >
              Usar tudo
            </button>
          </div>
        </div>
        <div>
          <label htmlFor="obs-pedido" className={classeRotulo}>
            Observação (opcional)
          </label>
          <input
            id="obs-pedido"
            maxLength={200}
            placeholder="Ex.: Pix na chave cadastrada"
            className={classeCampo}
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
          />
        </div>
        <button type="submit" disabled={enviando || disponivel <= 0} className={classeBotaoPrimario}>
          {enviando ? 'Enviando…' : 'Pedir saque'}
        </button>
      </form>

      {dados.pedidos.length > 0 && (
        <>
          <h3 className="mt-4 text-sm font-semibold text-stone-700">Meus pedidos</h3>
          <ul className="mt-1 divide-y divide-stone-100 text-sm">
            {dados.pedidos.map((p) => (
              <li key={p.id} className="py-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="min-w-0 text-stone-700">
                    {dataDoInstante(p.solicitadoEm)} <Selo status={p.status} />
                    {(p.motivoRecusa || p.observacao) && (
                      <span className="block text-xs text-stone-600">
                        {p.status === 'RECUSADO' && p.motivoRecusa ? `Motivo: ${p.motivoRecusa}` : p.observacao}
                      </span>
                    )}
                  </span>
                  <span className="whitespace-nowrap font-semibold text-stone-800">{formatarMoeda(p.valor)}</span>
                </div>
                {p.status === 'PENDENTE' && (
                  <button
                    type="button"
                    disabled={enviando}
                    onClick={() => cancelar(p.id)}
                    className="min-h-[44px] text-sm font-semibold text-marca-700 underline hover:text-marca-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600 disabled:opacity-50"
                  >
                    Cancelar pedido
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Administradora: pagar ou recusar os pendentes
// ---------------------------------------------------------------------------

function PendentesAdmin({ pedidos, aoConcluir, aoErrar }: { pedidos: PedidoSaque[] } & PropsAcoes) {
  const [acao, setAcao] = useState<{ tipo: 'pagar' | 'recusar'; id: string } | null>(null);
  const [texto, setTexto] = useState('');
  const [salvando, setSalvando] = useState(false);

  const abrir = (tipo: 'pagar' | 'recusar', id: string) => {
    setTexto('');
    setAcao({ tipo, id });
  };

  async function confirmar(p: PedidoSaque) {
    if (!acao) return;
    setSalvando(true);
    try {
      if (acao.tipo === 'pagar') {
        await api.pagarPedidoSaque(p.id, texto.trim() || null);
        setAcao(null);
        await aoConcluir(`Saque de ${formatarMoeda(p.valor)} pago para ${p.profissional.nome}. A retirada entrou no caixa.`);
      } else {
        await api.recusarPedidoSaque(p.id, texto.trim());
        setAcao(null);
        await aoConcluir(`Pedido de ${p.profissional.nome} recusado. O valor voltou para o disponível.`);
      }
    } catch (e) {
      aoErrar(mensagemDoErro(e, 'Não foi possível concluir a operação.'));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section aria-labelledby="titulo-pedidos-saque">
      <h2 id="titulo-pedidos-saque" className="mb-2 text-base font-bold text-marca-800">
        Pedidos de saque ({pedidos.length})
      </h2>
      {pedidos.length === 0 ? (
        <p className="rounded-lg bg-white p-4 text-center text-sm text-stone-600 shadow-sm">Nenhum pedido aguardando.</p>
      ) : (
        <ul className="space-y-3">
          {pedidos.map((p) => (
            <li key={p.id} className="rounded-lg bg-white p-3 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 font-semibold text-stone-800">{p.profissional.nome}</p>
                <p className="whitespace-nowrap text-lg font-bold text-green-700">{formatarMoeda(p.valor)}</p>
              </div>
              <p className="text-xs text-stone-600">
                Pedido em {dataDoInstante(p.solicitadoEm)}
                {p.observacao ? ` • ${p.observacao}` : ''}
              </p>

              {acao?.id === p.id ? (
                <div
                  className="mt-2 space-y-2 rounded-lg bg-creme-50 p-2"
                  role="group"
                  aria-label={acao.tipo === 'pagar' ? 'Confirmar pagamento' : 'Confirmar recusa'}
                >
                  <label htmlFor={`texto-${p.id}`} className={classeRotulo}>
                    {acao.tipo === 'pagar' ? 'Observação da retirada (opcional)' : 'Motivo da recusa'}
                    <input
                      id={`texto-${p.id}`}
                      maxLength={200}
                      placeholder={acao.tipo === 'pagar' ? 'Ex.: Pix, dinheiro' : ''}
                      value={texto}
                      onChange={(e) => setTexto(e.target.value)}
                      className={classeCampo}
                    />
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={salvando || (acao.tipo === 'recusar' && texto.trim().length < 3)}
                      className={botaoCheio}
                      onClick={() => confirmar(p)}
                    >
                      {salvando ? 'Salvando…' : acao.tipo === 'pagar' ? 'Confirmar' : 'Recusar'}
                    </button>
                    <button type="button" disabled={salvando} className={botaoClaro} onClick={() => setAcao(null)}>
                      Voltar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => abrir('pagar', p.id)}
                    className={`${classeBotaoPequeno} flex-1 border-green-700 bg-white text-green-700 hover:bg-green-50`}
                  >
                    Pagar
                  </button>
                  <button
                    type="button"
                    onClick={() => abrir('recusar', p.id)}
                    className={`${classeBotaoPequeno} flex-1 border-red-700 bg-white text-red-700 hover:bg-red-50`}
                  >
                    Recusar
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
