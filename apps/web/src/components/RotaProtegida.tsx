import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { Papel } from '../services/tipos';

/**
 * Guarda das rotas administrativas.
 * Sem sessão → /admin/login. Papel sem permissão → /admin/agenda.
 * (É só conveniência de interface: quem garante a permissão é a API.)
 */
export function RotaProtegida({ papeis }: { papeis?: Papel[] }) {
  const { usuario } = useAuth();
  const local = useLocation();

  if (!usuario) {
    return <Navigate to="/admin/login" replace state={{ de: local.pathname }} />;
  }
  if (papeis && !papeis.includes(usuario.papel)) {
    return <Navigate to="/admin/agenda" replace />;
  }
  return <Outlet />;
}
