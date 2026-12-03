import logo from '../assets/logo-clara-gomes.png';

interface Props {
  titulo: string;
  subtitulo?: string;
  /** true quando o título do cabeçalho é o título da página (telas admin). */
  comoH1?: boolean;
}

/**
 * Faixa grafite com a logo do studio e o título em creme (design system — docs/10).
 * A logo é decorativa (alt=""): o nome já está no título ao lado.
 */
export function Cabecalho({ titulo, subtitulo, comoH1 = false }: Props) {
  const Titulo = comoH1 ? 'h1' : 'p';
  return (
    <header className="bg-grafite text-creme shadow-sm">
      <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-3">
        <img src={logo} alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-full" />
        <div className="min-w-0">
          <Titulo className="font-titulo text-xl font-semibold leading-tight tracking-wide">{titulo}</Titulo>
          {subtitulo && <p className="mt-0.5 text-sm text-stone-300">{subtitulo}</p>}
        </div>
      </div>
    </header>
  );
}
