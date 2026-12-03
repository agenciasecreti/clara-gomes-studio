interface Props {
  titulo: string;
  subtitulo?: string;
  /** true quando o título do cabeçalho é o título da página (telas admin). */
  comoH1?: boolean;
}

/** Faixa azul-marinho com título branco centralizado (identidade do protótipo). */
export function Cabecalho({ titulo, subtitulo, comoH1 = false }: Props) {
  const Titulo = comoH1 ? 'h1' : 'p';
  return (
    <header className="bg-blue-900 text-white shadow-sm">
      <div className="mx-auto max-w-md px-4 py-4 text-center">
        <Titulo className="text-lg font-semibold leading-tight">{titulo}</Titulo>
        {subtitulo && <p className="mt-0.5 text-sm text-blue-100">{subtitulo}</p>}
      </div>
    </header>
  );
}
