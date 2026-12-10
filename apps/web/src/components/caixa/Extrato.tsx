import type { ItemExtrato } from '../../services/tipos';
import { dataLocalISO, formatarDataBR, formatarMoeda } from '../../utils/formatacao';
import { SeloSaque } from './SeloSaque';

/** "2026-12-05T15:00:00.000Z" → "05/12/2026" no fuso do navegador. */
export const dataDoInstante = (iso: string) => formatarDataBR(dataLocalISO(new Date(iso)));

interface Props {
  itens: ItemExtrato[];
  /** Quando informado, pedidos em análise ganham o botão "Cancelar pedido" (só o próprio profissional). */
  aoCancelar?: (id: string) => void;
  ocupado?: boolean;
}

/** Extrato do caixa (L28): créditos por atendimento concluído e saques, mais recentes primeiro. */
export function Extrato({ itens, aoCancelar, ocupado = false }: Props) {
  if (itens.length === 0) {
    return <p className="rounded-lg bg-white p-4 text-center text-sm text-stone-600 shadow-sm">Nenhuma movimentação ainda.</p>;
  }
  return (
    <ul className="divide-y divide-stone-100 rounded-lg bg-white shadow-sm">
      {itens.map((item) =>
        item.tipo === 'CREDITO' ? (
          <li key={`c-${item.id}`} className="flex items-start justify-between gap-2 px-3 py-2 text-sm">
            <span className="min-w-0 text-stone-700">
              {item.descricao}
              <span className="block text-xs text-stone-600">
                {dataDoInstante(item.data)} • serviço {formatarMoeda(item.valorServico)}
              </span>
            </span>
            <span className="whitespace-nowrap font-semibold text-green-700">+ {formatarMoeda(item.valor)}</span>
          </li>
        ) : (
          <li key={`s-${item.id}`} className="px-3 py-2 text-sm">
            <div className="flex items-start justify-between gap-2">
              <span className="min-w-0 text-stone-700">
                Saque <SeloSaque status={item.status} />
                <span className="block text-xs text-stone-600">
                  {dataDoInstante(item.data)}
                  {item.forma ? ` • ${item.forma === 'PIX' ? 'Pix' : 'Dinheiro'}` : ''}
                  {item.observacao ? ` • ${item.observacao}` : ''}
                </span>
              </span>
              <span
                className={`whitespace-nowrap font-semibold ${
                  item.status === 'RECUSADO' || item.status === 'CANCELADO' ? 'text-stone-600 line-through' : 'text-stone-800'
                }`}
              >
                − {formatarMoeda(item.valor)}
              </span>
            </div>
            {aoCancelar && item.status === 'SOLICITADO' && (
              <button
                type="button"
                disabled={ocupado}
                onClick={() => aoCancelar(item.id)}
                className="mt-1 min-h-[44px] text-sm font-semibold text-marca-700 underline focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600 disabled:opacity-50"
              >
                Cancelar pedido
              </button>
            )}
          </li>
        ),
      )}
    </ul>
  );
}
