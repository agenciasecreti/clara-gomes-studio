import type { StatusSaque } from '../../services/tipos';

const ROTULOS: Record<StatusSaque, string> = {
  SOLICITADO: 'Em análise',
  PAGO: 'Pago',
  RECUSADO: 'Recusado',
  CANCELADO: 'Cancelado',
};

// Mesmos pares de cor dos selos da agenda (já verificados em scripts/verificar-contraste.mjs).
const ESTILOS: Record<StatusSaque, string> = {
  SOLICITADO: 'bg-amber-100 text-amber-800',
  PAGO: 'bg-green-100 text-green-800',
  RECUSADO: 'bg-red-100 text-red-800',
  CANCELADO: 'bg-stone-200 text-stone-700',
};

export function SeloSaque({ status }: { status: StatusSaque }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${ESTILOS[status]}`}>{ROTULOS[status]}</span>
  );
}
