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
  CONFIRMADO: 'bg-blue-100 text-blue-800',
  CONCLUIDO: 'bg-green-100 text-green-800',
  CANCELADO: 'bg-slate-200 text-slate-600',
  NAO_COMPARECEU: 'bg-red-100 text-red-700',
};

export function SeloStatus({ status }: { status: StatusAgendamento }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${ESTILOS[status]}`}>
      {ROTULOS[status]}
    </span>
  );
}
