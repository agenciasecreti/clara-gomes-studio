import type { Ocioso } from '../services/tipos';
import { formatarMinutos } from '../utils/formatacao';

/** Horários ociosos por profissional (US02 / RF07). */
export function ListaOciosos({ ociosos }: { ociosos: Ocioso[] }) {
  if (ociosos.length === 0) {
    return <p className="text-sm text-stone-600">Nenhum horário ocioso neste dia.</p>;
  }
  return (
    <ul className="space-y-2">
      {ociosos.map((o) => (
        <li key={o.profissional.id} className="rounded-lg bg-white p-3 shadow-sm">
          <p className="flex justify-between text-sm font-semibold text-stone-800">
            <span>{o.profissional.nome}</span>
            <span className="text-stone-600">{formatarMinutos(o.minutosLivres)} livres</span>
          </p>
          {o.intervalos.length > 0 && (
            <p className="mt-1 text-xs text-stone-600">
              {o.intervalos.map((i) => `${i.inicio}–${i.fim}`).join(' · ')}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
