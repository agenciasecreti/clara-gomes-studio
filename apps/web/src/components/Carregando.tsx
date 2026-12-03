export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <p role="status" aria-live="polite" className="py-6 text-center text-sm text-stone-600">
      {texto}
    </p>
  );
}
