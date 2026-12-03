import { adicionarDias, formatarDataLonga, hojeISO } from '../utils/formatacao';

interface Props {
  id: string;
  valor: string;
  aoMudar: (data: string) => void;
}

/** Seletor de dia para as telas administrativas: ‹ [data] › + rótulo por extenso. */
export function SeletorData({ id, valor, aoMudar }: Props) {
  const ehHoje = valor === hojeISO();
  const botao =
    'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-stone-400 bg-white text-xl text-marca-700 hover:bg-marca-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600';

  return (
    <div className="rounded-lg bg-white p-3 shadow-sm">
      <label htmlFor={id} className="sr-only">
        Data
      </label>
      <div className="flex items-center gap-2">
        <button type="button" className={botao} onClick={() => aoMudar(adicionarDias(valor, -1))} aria-label="Dia anterior">
          ‹
        </button>
        <input
          id={id}
          type="date"
          value={valor}
          onChange={(e) => e.target.value && aoMudar(e.target.value)}
          className="h-11 min-w-0 flex-1 rounded-lg border border-stone-500 px-2 text-center text-base focus:border-marca-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600"
        />
        <button type="button" className={botao} onClick={() => aoMudar(adicionarDias(valor, 1))} aria-label="Próximo dia">
          ›
        </button>
      </div>
      <p className="mt-2 text-center text-sm font-medium text-stone-600">
        {ehHoje ? 'Hoje, ' : ''}
        {formatarDataLonga(valor)}
        {!ehHoje && (
          <button
            type="button"
            onClick={() => aoMudar(hojeISO())}
            className="ml-2 min-h-[44px] px-1 text-marca-700 underline focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600"
          >
            Ir para hoje
          </button>
        )}
      </p>
    </div>
  );
}
