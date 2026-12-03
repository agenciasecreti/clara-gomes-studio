import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../App';
import { AuthProvider } from '../contexts/AuthContext';
import { salvarSessao } from '../services/sessao';
import type { Usuario } from '../services/tipos';

/** Simula usuário logado (sessão real no localStorage do jsdom). */
export function logarComo(usuario: Usuario) {
  salvarSessao({ token: 'token-de-teste', usuario });
}

/** Renderiza a aplicação inteira (rotas reais + AuthProvider) a partir de uma URL. */
export function renderizarApp(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}
