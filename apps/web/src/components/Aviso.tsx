import type { ReactNode } from 'react';

type Tipo = 'erro' | 'sucesso' | 'info';

const ESTILOS: Record<Tipo, string> = {
  erro: 'border-red-200 bg-red-50 text-red-800',
  sucesso: 'border-green-200 bg-green-100 text-green-800',
  info: 'border-marca-200 bg-marca-50 text-marca-900',
};

interface Props {
  tipo?: Tipo;
  children?: ReactNode;
}

/**
 * Região de mensagens anunciada por leitores de tela (aria-live).
 * Fica sempre no DOM para o anúncio funcionar quando o conteúdo muda.
 */
export function Aviso({ tipo = 'info', children }: Props) {
  const temConteudo = children !== null && children !== undefined && children !== false && children !== '';
  return (
    <div
      role={tipo === 'erro' ? 'alert' : 'status'}
      aria-live={tipo === 'erro' ? 'assertive' : 'polite'}
      className={temConteudo ? `rounded-lg border px-3 py-2 text-sm ${ESTILOS[tipo]}` : 'sr-only'}
    >
      {children}
    </div>
  );
}
