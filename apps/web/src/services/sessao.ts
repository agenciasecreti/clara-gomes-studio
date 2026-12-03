// Sessão do painel administrativo guardada no localStorage.
// Fica fora de api.ts de propósito: os testes mockam api.ts, mas a lógica de
// sessão (e o guarda das rotas) precisa continuar real.
import type { Usuario } from './tipos';

export interface Sessao {
  token: string;
  usuario: Usuario;
}

const CHAVE = 'cgs.sessao';

export function lerSessao(): Sessao | null {
  try {
    const bruto = window.localStorage.getItem(CHAVE);
    if (!bruto) return null;
    const sessao = JSON.parse(bruto) as Partial<Sessao>;
    if (typeof sessao?.token !== 'string' || !sessao.usuario) return null;
    return sessao as Sessao;
  } catch {
    return null;
  }
}

export function salvarSessao(sessao: Sessao): void {
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify(sessao));
  } catch {
    // Armazenamento indisponível (ex.: navegação privada restrita): segue só em memória.
  }
}

export function limparSessao(): void {
  try {
    window.localStorage.removeItem(CHAVE);
  } catch {
    // ignora
  }
}

export function lerToken(): string | null {
  return lerSessao()?.token ?? null;
}

/** Evento disparado quando a API responde 401 numa rota administrativa. */
export const EVENTO_SESSAO_EXPIRADA = 'cgs:sessao-expirada';
