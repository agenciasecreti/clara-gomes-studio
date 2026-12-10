import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Aviso } from '../../components/Aviso';
import { Carregando } from '../../components/Carregando';
import { Extrato, dataDoInstante } from '../../components/caixa/Extrato';
import { classeBotaoPequeno, classeBotaoPrimario, classeCampo, classeRotulo } from '../../components/estilos';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../services/api';
import { mensagemDoErro } from '../../services/erros';
import type { CaixaProfissional, FormaPagamento, Saque, TotaisCaixa, VisaoGeralCaixa } from '../../services/tipos';
import { formatarMoeda, lerValorMonetario, paraNumero } from '../../utils/formatacao';

/** Aba "Caixa" do Financeiro (L28): a ADMIN vê todos; o profissional vê o próprio caixa. */
export function Caixa() {
  const { ehAdmin, usuario } = useAuth();
  if (ehAdmin) return <CaixaAdmin />;
  if (!usuario?.profissionalId) {
    return <p className="text-sm text-stone-600">Seu usuário não está vinculado a um profissional.</p>;
  }
  return <MeuCaixa profissionalId={usuario.profissionalId} />;
}

const botaoClaro = `${classeBotaoPequeno} flex-1 border-stone-400 text-stone-700 hover:bg-stone-100`;
const botaoForte = `${classeBotaoPequeno} flex-1 border-marca-600 bg-marca-600 text-white hover:border-marca-700 hover:bg-marca-700`;

function ResumoTotais({ totais, destaque }: { totais: TotaisCaixa; destaque: string }) {
  return (
    <section className="rounded-lg bg-white p-5 text-center shadow-sm" aria-labelledby="titulo-disponivel">
      <h2 id="titulo-disponivel" className="text-sm font-bold uppercase tracking-wide text-stone-600">
        {destaque}
      </h2>
      <p className="mt-1 text-4xl font-bold text-green-700">{formatarMoeda(totais.disponivel)}</p>
      <p className="mt-2 text-xs text-stone-600">
        Saldo: <span className="font-semibold text-stone-700">{formatarMoeda(totais.saldo)}</span>
        {' • '}Em análise: <span className="font-semibold text-stone-700">{formatarMoeda(totais.emAberto)}</span>
        {' • '}Já recebido: <span className="font-semibold text-stone-700">{formatarMoeda(totais.totalPago)}</span>
      </p>
    </section>
  );
}

function SeletorForma({ id, valor, aoMudar }: { id: string; valor: FormaPagamento; aoMudar: (f: FormaPagamento) => void }) {
  return (
    <label htmlFor={id} className={classeRotulo}>
      Forma de pagamento
      <select id={id} value={valor} onChange={(e) => aoMudar(e.target.value as FormaPagamento)} className={classeCampo}>
        <option value="PIX">Pix</option>
        <option value="DINHEIRO">Dinheiro</option>
      </select>
    </label>
  );
}

// ---------------------------------------------------------------------------
// Profissional: saldo, pedido de saque e extrato
// ---------------------------------------------------------------------------

function MeuCaixa({ profissionalId }: { profissionalId: string }) {
  const [caixa, setCaixa] = useState<CaixaProfissional | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [valor, setValor] = useState('');
  const [observacao, setObservacao] = useState('');
  const [enviando, setEnviando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setCaixa(await api.obterCaixaProfissional(profissionalId));
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível carregar o seu caixa.'));
    } finally {
      setCarregando(false);
    }
  }, [profissionalId]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const disponivel = paraNumero(caixa?.disponivel);

  async function solicitar(e: FormEvent) {
    e.preventDefault();
    setErro('');
    setSucesso('');
    const numero = lerValorMonetario(valor);
    if (!Number.isFinite(numero) || numero <= 0) {
      setErro('Informe um valor maior que zero.');
      return;
    }
    if (numero > disponivel) {
      setErro(`O valor passa do disponível (${formatarMoeda(disponivel)}).`);
      return;
    }
    setEnviando(true);
    try {
      const saque = await api.solicitarSaque(numero, observacao.trim());
      setSucesso(`Pedido de ${formatarMoeda(saque.valor)} enviado. Aguarde a aprovação.`);
      setValor('');
      setObservacao('');
      await carregar();
    } catch (e2) {
      setErro(mensagemDoErro(e2, 'Não foi possível solicitar o saque.'));
    } finally {
      setEnviando(false);
    }
  }

  async function cancelar(id: string) {
    setErro('');
    setSucesso('');
    setEnviando(true);
    try {
      await api.cancelarSaque(id);
      setSucesso('Pedido cancelado. O valor voltou para o disponível.');
      await carregar();
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível cancelar o pedido.'));
    } finally {
      setEnviando(false);
    }
  }

  if (carregando) return <Carregando texto="Carregando seu caixa…" />;

  return (
    <div className="space-y-4 pb-4">
      <Aviso tipo="erro">{erro}</Aviso>
      <Aviso tipo="sucesso">{sucesso}</Aviso>
      {caixa && (
        <>
          <ResumoTotais totais={caixa} destaque="Disponível para saque" />

          <section aria-labelledby="titulo-solicitar" className="rounded-lg bg-white p-4 shadow-sm">
            <h2 id="titulo-solicitar" className="text-base font-bold text-marca-800">
              Solicitar saque
            </h2>
            <form onSubmit={solicitar} className="mt-2 space-y-3" noValidate>
              <div>
                <label htmlFor="valor-saque" className={classeRotulo}>
                  Valor (R$)
                </label>
                <div className="flex gap-2">
                  <input
                    id="valor-saque"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0,00"
                    value={valor}
                    onChange={(e) => setValor(e.target.value)}
                    className={classeCampo}
                  />
                  <button
                    type="button"
                    disabled={disponivel <= 0}
                    onClick={() => setValor(disponivel.toFixed(2).replace('.', ','))}
                    className={`${classeBotaoPequeno} mt-1 shrink-0 border-marca-700 text-marca-700 hover:bg-marca-50`}
                  >
                    Usar tudo
                  </button>
                </div>
              </div>
              <label htmlFor="obs-saque" className={classeRotulo}>
                Observação (opcional)
                <input
                  id="obs-saque"
                  maxLength={200}
                  placeholder="Ex.: Pix na chave cadastrada"
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  className={classeCampo}
                />
              </label>
              <button type="submit" disabled={enviando || disponivel <= 0} className={classeBotaoPrimario}>
                {enviando ? 'Enviando…' : 'Solicitar saque'}
              </button>
              {disponivel <= 0 && <p className="text-xs text-stone-600">Sem saldo disponível no momento.</p>}
            </form>
          </section>

          <section aria-labelledby="titulo-extrato">
            <h2 id="titulo-extrato" className="mb-2 text-base font-bold text-marca-800">
              Extrato
            </h2>
            <Extrato itens={caixa.extrato} aoCancelar={cancelar} ocupado={enviando} />
            <p className="mt-2 text-xs text-stone-600">
              Cada atendimento Concluído/Pago soma a sua comissão. Pedidos em análise ficam reservados até a decisão.
            </p>
          </section>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Administradora: pedidos pendentes, saldos e repasse por período
// ---------------------------------------------------------------------------

type Acao =
  | { tipo: 'pagar'; saqueId: string }
  | { tipo: 'recusar'; saqueId: string }
  | { tipo: 'repassar'; profissionalId: string }
  | null;

function CaixaAdmin() {
  const [visao, setVisao] = useState<VisaoGeralCaixa | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [acao, setAcao] = useState<Acao>(null);
  const [forma, setForma] = useState<FormaPagamento>('PIX');
  const [motivo, setMotivo] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [extratoAberto, setExtratoAberto] = useState<string | null>(null);
  const [extrato, setExtrato] = useState<CaixaProfissional | null>(null);

  const carregar = useCallback(async () => {
    try {
      setVisao(await api.obterVisaoGeralCaixa());
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível carregar o caixa dos profissionais.'));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  function abrir(nova: Acao) {
    setErro('');
    setSucesso('');
    setForma('PIX');
    setMotivo('');
    setAcao(nova);
  }

  async function executar(fn: () => Promise<Saque>, mensagem: (s: Saque) => string) {
    setErro('');
    setSalvando(true);
    try {
      const s = await fn();
      setSucesso(mensagem(s));
      setAcao(null);
      setExtratoAberto(null);
      await carregar();
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível concluir a operação.'));
    } finally {
      setSalvando(false);
    }
  }

  async function alternarExtrato(profissionalId: string) {
    if (extratoAberto === profissionalId) {
      setExtratoAberto(null);
      return;
    }
    setExtratoAberto(profissionalId);
    setExtrato(null);
    try {
      setExtrato(await api.obterCaixaProfissional(profissionalId));
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível carregar o extrato.'));
    }
  }

  if (carregando) return <Carregando texto="Carregando caixa…" />;

  return (
    <div className="space-y-4 pb-4">
      <Aviso tipo="erro">{erro}</Aviso>
      <Aviso tipo="sucesso">{sucesso}</Aviso>
      {visao && (
        <>
          <section aria-labelledby="titulo-pedidos">
            <h2 id="titulo-pedidos" className="mb-2 text-base font-bold text-marca-800">
              Pedidos de saque ({visao.pendentes.length})
            </h2>
            {visao.pendentes.length === 0 ? (
              <p className="rounded-lg bg-white p-4 text-center text-sm text-stone-600 shadow-sm">Nenhum pedido aguardando.</p>
            ) : (
              <ul className="space-y-3">
                {visao.pendentes.map((s) => (
                  <li key={s.id} className="rounded-lg bg-white p-3 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 font-semibold text-stone-800">{s.profissional.nome}</p>
                      <p className="whitespace-nowrap text-lg font-bold text-green-700">{formatarMoeda(s.valor)}</p>
                    </div>
                    <p className="text-xs text-stone-600">
                      Pedido em {dataDoInstante(s.solicitadoEm)}
                      {s.observacao ? ` • ${s.observacao}` : ''}
                    </p>

                    {acao?.tipo === 'pagar' && acao.saqueId === s.id ? (
                      <div className="mt-2 space-y-2 rounded-lg bg-creme-50 p-2" role="group" aria-label="Confirmar pagamento">
                        <SeletorForma id={`forma-${s.id}`} valor={forma} aoMudar={setForma} />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={salvando}
                            className={botaoForte}
                            onClick={() =>
                              executar(
                                () => api.pagarSaque(s.id, forma),
                                (r) => `Saque de ${formatarMoeda(r.valor)} para ${r.profissional.nome} marcado como pago.`,
                              )
                            }
                          >
                            {salvando ? 'Salvando…' : 'Confirmar pagamento'}
                          </button>
                          <button type="button" disabled={salvando} className={botaoClaro} onClick={() => setAcao(null)}>
                            Voltar
                          </button>
                        </div>
                      </div>
                    ) : acao?.tipo === 'recusar' && acao.saqueId === s.id ? (
                      <div className="mt-2 space-y-2 rounded-lg bg-creme-50 p-2" role="group" aria-label="Confirmar recusa">
                        <label htmlFor={`motivo-${s.id}`} className={classeRotulo}>
                          Motivo da recusa
                          <input
                            id={`motivo-${s.id}`}
                            maxLength={200}
                            value={motivo}
                            onChange={(e) => setMotivo(e.target.value)}
                            className={classeCampo}
                          />
                        </label>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={salvando || motivo.trim().length < 3}
                            className={botaoForte}
                            onClick={() =>
                              executar(
                                () => api.recusarSaque(s.id, motivo.trim()),
                                (r) => `Pedido de ${r.profissional.nome} recusado. O valor voltou para o disponível.`,
                              )
                            }
                          >
                            {salvando ? 'Salvando…' : 'Confirmar recusa'}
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
                          onClick={() => abrir({ tipo: 'pagar', saqueId: s.id })}
                          className={`${classeBotaoPequeno} flex-1 border-green-700 text-green-700 hover:bg-green-50`}
                        >
                          Pagar
                        </button>
                        <button
                          type="button"
                          onClick={() => abrir({ tipo: 'recusar', saqueId: s.id })}
                          className={`${classeBotaoPequeno} flex-1 border-red-700 text-red-700 hover:bg-red-50`}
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

          <section aria-labelledby="titulo-saldos">
            <h2 id="titulo-saldos" className="mb-2 text-base font-bold text-marca-800">
              Saldo por profissional
            </h2>
            <ul className="space-y-3">
              {visao.profissionais.map((p) => (
                <li key={p.profissional.id} className="rounded-lg bg-white p-3 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 font-semibold text-stone-800">
                      {p.profissional.nome}
                      {p.profissional.ativo ? '' : ' (inativo)'}
                    </p>
                    <p className="whitespace-nowrap text-lg font-bold text-green-700">{formatarMoeda(p.saldo)}</p>
                  </div>
                  <p className="text-xs text-stone-600">
                    Disponível {formatarMoeda(p.disponivel)} • Em análise {formatarMoeda(p.emAberto)} • Já pago{' '}
                    {formatarMoeda(p.totalPago)}
                  </p>

                  {acao?.tipo === 'repassar' && acao.profissionalId === p.profissional.id ? (
                    <div className="mt-2 space-y-2 rounded-lg bg-creme-50 p-2" role="group" aria-label="Confirmar repasse">
                      <p className="text-sm text-stone-700">
                        Repassar <strong>{formatarMoeda(p.disponivel)}</strong> para {p.profissional.nome}?
                      </p>
                      <SeletorForma id={`forma-rep-${p.profissional.id}`} valor={forma} aoMudar={setForma} />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={salvando}
                          className={botaoForte}
                          onClick={() =>
                            executar(
                              () => api.repassarSaldo(p.profissional.id, forma),
                              (r) => `Repasse de ${formatarMoeda(r.valor)} para ${r.profissional.nome} registrado.`,
                            )
                          }
                        >
                          {salvando ? 'Salvando…' : 'Confirmar repasse'}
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
                        disabled={paraNumero(p.disponivel) <= 0}
                        onClick={() => abrir({ tipo: 'repassar', profissionalId: p.profissional.id })}
                        className={`${classeBotaoPequeno} flex-1 border-marca-700 text-marca-700 hover:bg-marca-50`}
                      >
                        Repassar saldo
                      </button>
                      <button
                        type="button"
                        aria-expanded={extratoAberto === p.profissional.id}
                        onClick={() => alternarExtrato(p.profissional.id)}
                        className={botaoClaro}
                      >
                        {extratoAberto === p.profissional.id ? 'Ocultar extrato' : 'Ver extrato'}
                      </button>
                    </div>
                  )}

                  {extratoAberto === p.profissional.id && (
                    <div className="mt-3">
                      {extrato?.profissional.id === p.profissional.id ? (
                        <Extrato itens={extrato.extrato} />
                      ) : (
                        <Carregando texto="Carregando extrato…" />
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-stone-600">
              Saldo = comissões dos atendimentos Concluído/Pago − saques pagos. "Repassar saldo" registra o pagamento de todo o
              disponível de uma vez (fechamento da semana ou da quinzena).
            </p>
          </section>
        </>
      )}
    </div>
  );
}
