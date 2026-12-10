import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as api from '../services/api';
import { EVENTO_SESSAO_EXPIRADA, lerSessao, limparSessao, salvarSessao } from '../services/sessao';
import type { Usuario } from '../services/tipos';

interface ValorAuth {
  usuario: Usuario | null;
  ehAdmin: boolean;
  /** true depois de um "Sair" pedido pela pessoa (não por sessão expirada). Ver RotaProtegida. */
  saidaIntencional: boolean;
  entrar: (email: string, senha: string) => Promise<Usuario>;
  sair: () => void;
}

const AuthContext = createContext<ValorAuth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(() => lerSessao()?.usuario ?? null);
  const [saidaIntencional, setSaidaIntencional] = useState(false);

  // A API respondeu 401 numa rota admin (token expirado/inválido): volta ao login.
  useEffect(() => {
    const aoExpirar = () => {
      setSaidaIntencional(false);
      setUsuario(null);
    };
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
    return () => window.removeEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
  }, []);

  const entrar = useCallback(async (email: string, senha: string) => {
    const resposta = await api.login(email, senha);
    salvarSessao({ token: resposta.token, usuario: resposta.usuario });
    setSaidaIntencional(false);
    setUsuario(resposta.usuario);
    return resposta.usuario;
  }, []);

  const sair = useCallback(() => {
    limparSessao();
    setSaidaIntencional(true);
    setUsuario(null);
  }, []);

  const valor = useMemo<ValorAuth>(
    () => ({ usuario, ehAdmin: usuario?.papel === 'ADMIN', saidaIntencional, entrar, sair }),
    [usuario, saidaIntencional, entrar, sair],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth(): ValorAuth {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>.');
  return ctx;
}
