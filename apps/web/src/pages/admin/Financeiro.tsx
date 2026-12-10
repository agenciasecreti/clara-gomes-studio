import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Cabecalho } from '../../components/Cabecalho';
import { Aviso } from '../../components/Aviso';
import { CaixaProfissionais } from '../../components/CaixaProfissionais';
import { Carregando } from '../../components/Carregando';
import { Icone } from '../../components/Icone';
import { ListaOciosos } from '../../components/ListaOciosos';
import { SeletorData } from '../../components/SeletorData';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../services/api';
import { mensagemDoErro } from '../../services/erros';
import type { Balanco, Repasse, ResumoRelatorios } from '../../services/tipos';
import { useProfissionaisComCor } from '../../hooks/useProfissionaisComCor';
import { formatarMoeda, formatarPercentual, hojeISO, paraNumero } from '../../utils/formatacao';
import { Caixa } from './Caixa';

type Aba = 'balanco' | 'caixa';

/** Financeiro com duas abas: Balanço do Dia (US04) e Caixa do profissional (L28). Aba na URL (?aba=caixa). */
export function Financeiro() {
  const [parametros, setParametros] = useSearchParams();
  const aba: Aba = parametros.get('aba') === 'caixa' ? 'caixa' : 'balanco';
  const abas: { id: Aba; rotulo: string }[] = [
    { id: 'balanco', rotulo: 'Balanço do dia' },
    { id: 'caixa', rotulo: 'Caixa' },
  ];

  return (
    <>
      <Cabecalho titulo={aba === 'caixa' ? 'Caixa' : 'Balanço do Dia'} comoH1 />
      <div className="mx-auto max-w-md px-4 pt-4">
        <div role="tablist" aria-label="Seções do financeiro" className="grid grid-cols-2 gap-1 rounded-lg bg-white p-1 shadow-sm">
          {abas.map((a) => (
            <button
              key={a.id}
              type="button"
              role="tab"
              id={`aba-${a.id}`}
              aria-selected={aba === a.id}
              aria-controls={`painel-${a.id}`}
              onClick={() => setParametros(a.id === 'caixa' ? { aba: 'caixa' } : {}, { replace: true })}
              className={`min-h-[44px] rounded-md text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600 ${
                aba === a.id ? 'bg-marca-100 text-marca-800' : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              {a.rotulo}
            </button>
          ))}
        </div>
      </div>
      <div role="tabpanel" id={`painel-${aba}`} aria-labelledby={`aba-${aba}`}>
        {aba === 'caixa' ? (
          <main className="mx-auto max-w-md px-4 pt-4">
            <Caixa />
          </main>
        ) : (
          <BalancoDoDia />
        )}
      </div>
    </>
  );
}

type Aba = 'dia' | 'caixa';
const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Tela 4 — Balanço do Dia (US04, RN02) + Relatórios (RF07, só ADMIN) + Caixa por profissional (issue #24). */
export function Financeiro() {
  const { ehAdmin } = useAuth();
  // Aba, data e profissional ficam na URL (issue #26): o extrato do caixa leva direto ao dia filtrado,
  // e o filtro sobrevive ao recarregar a página e ao botão Voltar.
  const [parametros, setParametros] = useSearchParams();
  const aba: Aba = parametros.get('aba') === 'caixa' ? 'caixa' : 'dia';
  const dataNaUrl = parametros.get('data');
  const data = dataNaUrl && DATA_ISO.test(dataNaUrl) ? dataNaUrl : hojeISO();
  const filtroProfissional = parametros.get('profissional');
  const atualizarUrl = (mudancas: Record<string, string | null>) =>
    setParametros(
      (atuais) => {
        const novos = new URLSearchParams(atuais);
        for (const [chave, valor] of Object.entries(mudancas)) {
          if (valor) novos.set(chave, valor);
          else novos.delete(chave);
        }
        return novos;
      },
      { replace: true },
    );
  const setAba = (nova: Aba) => atualizarUrl({ aba: nova === 'caixa' ? 'caixa' : null });
  const setData = (nova: string) => atualizarUrl({ data: nova === hojeISO() ? null : nova });
  const rotuloCaixa = ehAdmin ? 'Caixa dos profissionais' : 'Meu caixa';
  // Cartões abertos no Balanço do dia; o profissional filtrado já chega aberto.
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set(filtroProfissional ? [filtroProfissional] : []));
  useEffect(() => {
    if (filtroProfissional) setAbertos(new Set([filtroProfissional]));
  }, [filtroProfissional]);
  const alternar = (id: string) =>
    setAbertos((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
  const [balanco, setBalanco] = useState<Balanco | null>(null);
  const [resumo, setResumo] = useState<ResumoRelatorios | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  // Balanço do dia (Tela 4).
  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErro('');
    api
      .obterBalanco(data)
      .then((b) => ativo && setBalanco(b ?? null))
      .catch((e) => {
        if (!ativo) return;
        setBalanco(null);
        setErro(mensagemDoErro(e, 'Não foi possível carregar o balanço.'));
      })
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [data]);

  // Relatórios (só ADMIN). Carregados à parte: se falharem, só a seção some.
  useEffect(() => {
    setResumo(null);
    if (!ehAdmin) return;
    let ativo = true;
    api
      .obterResumoRelatorios(data)
      .then((r) => ativo && setResumo(r ?? null))
      .catch(() => ativo && setResumo(null));
    return () => {
      ativo = false;
    };
  }, [data, ehAdmin]);

  // Mesma cor por profissional da agenda (DEF-04).
  const { corDe } = useProfissionaisComCor((balanco?.repasses ?? []).map((r) => r.profissional.id));

  const repassesVisiveis = (balanco?.repasses ?? []).filter((r) => !filtroProfissional || r.profissional.id === filtroProfissional);

  // Percentual vem da API (parametrizado — US04); caixa = 100 − comissão.
  const comissao = paraNumero(balanco?.percentualComissao ?? 40);
  const caixaPercentual = 100 - comissao;

  return (
    <>
      <Cabecalho titulo={aba === 'dia' ? 'Balanço do Dia' : rotuloCaixa} comoH1 />
      <main className="mx-auto max-w-md space-y-4 px-4 pt-4">
        <AbasFinanceiro aba={aba} aoMudar={setAba} rotuloCaixa={rotuloCaixa} />

        {aba === 'caixa' ? (
          <div role="tabpanel" id="painel-caixa" aria-labelledby="aba-caixa">
            <CaixaProfissionais ehAdmin={ehAdmin} />
          </div>
        ) : (
          <div role="tabpanel" id="painel-dia" aria-labelledby="aba-dia" className="space-y-4">
            <SeletorData id="data-financeiro" valor={data} aoMudar={setData} />
            <Aviso tipo="erro">{erro}</Aviso>

            {carregando && !balanco ? (
              <Carregando texto="Carregando balanço…" />
            ) : (
              balanco && (
                <>
                  {ehAdmin && (
                    <section className="rounded-lg bg-white p-5 text-center shadow-sm" aria-labelledby="titulo-caixa">
                      <h2 id="titulo-caixa" className="text-sm font-bold uppercase tracking-wide text-stone-600">
                        Caixa ({formatarPercentual(caixaPercentual)}%)
                      </h2>
                      <p className="mt-1 text-4xl font-bold text-green-700">{formatarMoeda(balanco.caixaSalao)}</p>
                      <p className="mt-2 text-xs text-stone-600">
                        Total recebido: <span className="font-semibold text-stone-700">{formatarMoeda(balanco.totalRecebido)}</span>
                        {' • '}Repasses: <span className="font-semibold text-stone-700">{formatarMoeda(balanco.totalRepasses)}</span>
                      </p>
                    </section>
                  )}

                  <section aria-labelledby="titulo-repasses">
                    <h2 id="titulo-repasses" className="mb-2 text-base font-bold text-marca-800">
                      Repasse / Comissões ({formatarPercentual(comissao)}%)
                    </h2>
                    {filtroProfissional && (
                      <button
                        type="button"
                        onClick={() => atualizarUrl({ profissional: null })}
                        className="mb-2 min-h-[44px] text-sm font-semibold text-marca-700 underline hover:text-marca-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600"
                      >
                        Ver todos os profissionais
                      </button>
                    )}
                    {repassesVisiveis.length === 0 ? (
                      <p className="rounded-lg bg-white p-4 text-center text-sm text-stone-600 shadow-sm">
                        {filtroProfissional
                          ? 'Nenhum atendimento concluído deste profissional neste dia.'
                          : 'Nenhum atendimento concluído neste dia.'}
                      </p>
                    ) : (
                      <ul className="space-y-3">
                        {repassesVisiveis.map((r) => (
                          <CartaoRepasse
                            key={r.profissional.id}
                            repasse={r}
                            cor={corDe(r.profissional.id)}
                            aberto={abertos.has(r.profissional.id)}
                            aoAlternar={() => alternar(r.profissional.id)}
                          />
                        ))}
                      </ul>
                    )}
                    <p className="mt-2 text-xs text-stone-600">Considera só os atendimentos marcados como Concluído/Pago.</p>
                  </section>
                </>
              )
            )}

            {ehAdmin && resumo && (
              <section aria-labelledby="titulo-relatorios" className="space-y-4 pb-4">
                <h2 id="titulo-relatorios" className="text-base font-bold text-marca-800">
                  Relatórios
                </h2>

                <div className="flex items-center justify-between rounded-lg bg-white p-3 shadow-sm">
                  <span className="text-sm text-stone-600">Faturamento do dia</span>
                  <span className="text-lg font-bold text-green-700">{formatarMoeda(resumo.faturamentoDia)}</span>
                </div>

                <div>
                  <h3 className="mb-2 text-sm font-semibold text-stone-700">Serviços mais vendidos (30 dias)</h3>
                  {resumo.servicosMaisVendidos.length === 0 ? (
                    <p className="text-sm text-stone-600">Sem serviços concluídos no período.</p>
                  ) : (
                    <ol className="divide-y divide-stone-100 rounded-lg bg-white shadow-sm">
                      {resumo.servicosMaisVendidos.map((s, i) => (
                        <li key={s.servico.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                          <span className="text-stone-700">
                            {i + 1}. {s.servico.nome}
                          </span>
                          <span className="whitespace-nowrap text-stone-600">
                            {s.quantidade}× • {formatarMoeda(s.total)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>

                <div>
                  <h3 className="mb-2 text-sm font-semibold text-stone-700">Horários ociosos</h3>
                  <ListaOciosos ociosos={resumo.horariosOciosos ?? []} />
                </div>
              </section>
            )}
          </div>
        )}
      </main>
    </>
  );
}

/** Repasse de um profissional; tocar no nome mostra os atendimentos do dia (issue #26). */
function CartaoRepasse({
  repasse: r,
  cor,
  aberto,
  aoAlternar,
}: {
  repasse: Repasse;
  cor: string;
  aberto: boolean;
  aoAlternar: () => void;
}) {
  const idDetalhe = `atendimentos-${r.profissional.id}`;
  return (
    <li className={`rounded-lg border-l-4 bg-white p-3 shadow-sm ${cor}`}>
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls={idDetalhe}
        onClick={aoAlternar}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600"
      >
        <span>
          <span className="block font-semibold text-stone-800">
            {r.profissional.nome}
            {r.profissional.funcao ? ` (${r.profissional.funcao})` : ''}
          </span>
          <span className="block text-sm text-stone-600">
            {r.atendimentos} {r.atendimentos === 1 ? 'atendimento' : 'atendimentos'} •{' '}
            <span className="font-semibold text-green-700">{formatarMoeda(r.valor)}</span>
          </span>
        </span>
        <Icone
          nome="seta"
          className={`h-5 w-5 shrink-0 text-marca-700 transition-transform motion-reduce:transition-none ${aberto ? 'rotate-180' : ''}`}
        />
      </button>

      {aberto && (
        <ul
          id={idDetalhe}
          aria-label={`Atendimentos de ${r.profissional.nome}`}
          className="mt-2 divide-y divide-stone-100 border-t border-stone-200"
        >
          {(r.itens ?? []).map((i) => (
            <li key={i.id} className="flex items-start justify-between gap-2 py-2 text-sm">
              <span className="min-w-0">
                <span className="font-semibold text-stone-800">{i.hora}</span> <span className="text-stone-800">{i.cliente.nome}</span>
                <span className="block text-stone-600">
                  {i.servico.nome} • {formatarMoeda(i.valor)}
                </span>
              </span>
              <span className="whitespace-nowrap text-right font-semibold text-green-700">comissão {formatarMoeda(i.comissao)}</span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

const ABAS: Aba[] = ['dia', 'caixa'];

/** Abas acessíveis (padrão WAI-ARIA): setas esquerda/direita trocam de aba. */
function AbasFinanceiro({ aba, aoMudar, rotuloCaixa }: { aba: Aba; aoMudar: (a: Aba) => void; rotuloCaixa: string }) {
  const rotulos: Record<Aba, string> = {
    dia: 'Balanço do dia',
    caixa: rotuloCaixa,
  };
  const mover = (evento: React.KeyboardEvent, atual: Aba) => {
    if (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') return;
    evento.preventDefault();
    const proxima = ABAS[(ABAS.indexOf(atual) + 1) % ABAS.length];
    aoMudar(proxima);
    document.getElementById(`aba-${proxima}`)?.focus();
  };
  return (
    <div role="tablist" aria-label="Seções do financeiro" className="grid grid-cols-2 gap-1 rounded-lg bg-stone-200 p-1">
      {ABAS.map((a) => {
        const selecionada = a === aba;
        return (
          <button
            key={a}
            id={`aba-${a}`}
            type="button"
            role="tab"
            aria-selected={selecionada}
            aria-controls={`painel-${a}`}
            tabIndex={selecionada ? 0 : -1}
            onClick={() => aoMudar(a)}
            onKeyDown={(e) => mover(e, a)}
            className={`min-h-[44px] rounded-md px-2 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600 ${
              selecionada ? 'bg-white text-marca-800 shadow-sm' : 'text-stone-700 hover:bg-stone-100'
            }`}
          >
            {rotulos[a]}
          </button>
        );
      })}
    </div>
  );
}
