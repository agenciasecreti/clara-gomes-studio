import type { StatusAgendamento } from '../services/tipos';

const ROTULOS: Record<StatusAgendamento, string> = {
  PENDENTE: 'Pendente',
  CONFIRMADO: 'Confirmado',
  CONCLUIDO: 'Concluído/Pago',
  CANCELADO: 'Cancelado',
  NAO_COMPARECEU: 'Faltou',
};

const ESTILOS: Record<StatusAgendamento, string> = {
  PENDENTE: 'bg-amber-100 text-amber-800',
  CONFIRMADO: 'bg-marca-100 text-marca-800',
  CONCLUIDO: 'bg-green-100 text-green-800',
  CANCELADO: 'bg-stone-200 text-stone-700',
  NAO_COMPARECEU: 'bg-red-100 text-red-800',
};

export function SeloStatus({ status }: { status: StatusAgendamento }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${ESTILOS[status]}`}>
      {ROTULOS[status]}
    </span>
  );
}
