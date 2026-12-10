import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { Papel } from '../services/tipos';

/**
 * Guarda das rotas administrativas.
 * Sem sessão → /admin/login, guardando a página para voltar a ela depois do login (sessão expirada).
 * Depois de um "Sair" intencional não guarda: o próximo login, talvez de outra pessoa, abre a Agenda (issue #21).
 * Papel sem permissão → /admin/agenda.
 * (É só conveniência de interface: quem garante a permissão é a API.)
 */
export function RotaProtegida({ papeis }: { papeis?: Papel[] }) {
  const { usuario, saidaIntencional } = useAuth();
  const local = useLocation();

  if (!usuario) {
    return <Navigate to="/admin/login" replace state={saidaIntencional ? undefined : { de: local.pathname }} />;
  }
  if (papeis && !papeis.includes(usuario.papel)) {
    return <Navigate to="/admin/agenda" replace />;
  }
  return <Outlet />;
}
