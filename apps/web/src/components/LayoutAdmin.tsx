import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const itemBase =
  'flex min-h-[56px] flex-1 flex-col items-center justify-center px-1 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white';

/** Estrutura das telas admin: conteúdo + barra de navegação inferior fixa (mobile). */
export function LayoutAdmin() {
  const { usuario, ehAdmin, sair } = useAuth();
  const navegar = useNavigate();

  const links = [
    { para: '/admin/agenda', rotulo: 'Agenda' },
    { para: '/admin/financeiro', rotulo: 'Financeiro' },
    ...(ehAdmin
      ? [
          { para: '/admin/servicos', rotulo: 'Serviços' },
          { para: '/admin/profissionais', rotulo: 'Profissionais' },
        ]
      : []),
  ];

  function aoSair() {
    sair();
    navegar('/admin/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <Outlet />
      <nav aria-label="Navegação do painel" className="fixed inset-x-0 bottom-0 z-10 bg-blue-900 text-blue-100 shadow-[0_-2px_8px_rgba(0,0,0,0.15)]">
        <div className="mx-auto flex max-w-md">
          {links.map((l) => (
            <NavLink
              key={l.para}
              to={l.para}
              className={({ isActive }) => `${itemBase} ${isActive ? 'bg-blue-800 text-white' : 'hover:bg-blue-800/60'}`}
            >
              {l.rotulo}
            </NavLink>
          ))}
          <button type="button" onClick={aoSair} className={`${itemBase} hover:bg-blue-800/60`} title={usuario ? `Sair (${usuario.nome})` : 'Sair'}>
            Sair
          </button>
        </div>
      </nav>
    </div>
  );
}
