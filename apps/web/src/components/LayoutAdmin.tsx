import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Icone, type NomeIcone } from './Icone';

const itemBase =
  'flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 px-1 py-1.5 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-creme transition-colors duration-200 motion-reduce:transition-none';

/** Estrutura das telas admin: conteúdo + barra de navegação inferior fixa (mobile). */
export function LayoutAdmin() {
  const { ehAdmin } = useAuth();

  const links: { para: string; rotulo: string; icone: NomeIcone }[] = [
    { para: '/admin/agenda', rotulo: 'Agenda', icone: 'agenda' },
    { para: '/admin/financeiro', rotulo: 'Financeiro', icone: 'financeiro' },
    ...(ehAdmin
      ? [
          { para: '/admin/servicos', rotulo: 'Serviços', icone: 'servicos' as const },
          { para: '/admin/profissionais', rotulo: 'Profissionais', icone: 'profissionais' as const },
        ]
      : []),
    // Issue #12: "Sair" virou "Conta" (troca de senha + Sair) para a barra não passar de 5 itens em 360 px.
    { para: '/admin/conta', rotulo: 'Conta', icone: 'conta' },
  ];

  return (
    <div className="min-h-screen bg-creme-50 pb-24">
      <Outlet />
      <nav aria-label="Navegação do painel" className="fixed inset-x-0 bottom-0 z-10 bg-grafite text-stone-300 shadow-[0_-2px_8px_rgba(0,0,0,0.15)]">
        <div className="mx-auto flex max-w-md">
          {links.map((l) => (
            <NavLink
              key={l.para}
              to={l.para}
              className={({ isActive }) => `${itemBase} ${isActive ? 'bg-grafite-700 text-marca-300 shadow-[inset_0_3px_0_0_theme(colors.marca.300)]' : 'hover:bg-grafite-700/60 hover:text-creme'}`}
            >
              <Icone nome={l.icone} />
              {l.rotulo}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
