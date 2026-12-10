import { useState, type InputHTMLAttributes } from 'react';

// Campo de senha com botão de mostrar/ocultar (issue #6).
// Ícones em SVG inline no traço do estilo Lucide (licença ISC), sem dependência nova.

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  /** Classes do <input>; o componente acrescenta o espaço à direita para o botão. */
  className?: string;
  /**
   * Completa o nome acessível do botão ("Mostrar <nomeDoCampo>"). Use quando houver mais de um
   * campo de senha na tela, para o leitor de tela distinguir os botões (issue #20).
   */
  nomeDoCampo?: string;
};

export function CampoSenha({ className = '', nomeDoCampo = 'senha', ...props }: Props) {
  const [visivel, setVisivel] = useState(false);
  const acao = `${visivel ? 'Ocultar' : 'Mostrar'} ${nomeDoCampo}`;

  return (
    <div className="relative">
      <input {...props} type={visivel ? 'text' : 'password'} className={`${className} pr-12`} />
      <button
        type="button"
        onClick={() => setVisivel((v) => !v)}
        aria-label={acao}
        aria-controls={props.id}
        title={acao}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-stone-600 hover:text-marca-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-marca-600"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          {visivel ? (
            <>
              <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
              <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
              <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
              <path d="m2 2 20 20" />
            </>
          ) : (
            <>
              <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
              <circle cx="12" cy="12" r="3" />
            </>
          )}
        </svg>
      </button>
    </div>
  );
}
