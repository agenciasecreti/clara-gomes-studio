import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import * as api from '../services/api';
import { agendaPrototipo, usuarioAdmin, usuarioProfissional } from '../test/fixtures';
import { logarComo, renderizarApp } from '../test/renderizar';

vi.mock('../services/api');

describe('Rotas administrativas protegidas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.obterAgenda).mockResolvedValue(agendaPrototipo);
    vi.mocked(api.listarProfissionais).mockResolvedValue([]);
  });

  it('sem token, /admin/agenda redireciona para o login', async () => {
    renderizarApp('/admin/agenda');
    expect(await screen.findByRole('heading', { name: 'Entrar no painel' })).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toBeInTheDocument();
    expect(api.obterAgenda).not.toHaveBeenCalled();
  });

  it('sem token, /admin/servicos também redireciona para o login', async () => {
    renderizarApp('/admin/servicos');
    expect(await screen.findByRole('heading', { name: 'Entrar no painel' })).toBeInTheDocument();
    expect(api.listarServicos).not.toHaveBeenCalled();
  });

  it('com sessão de ADMIN, mostra a agenda e o menu completo', async () => {
    logarComo(usuarioAdmin);
    renderizarApp('/admin/agenda');
    expect(await screen.findByRole('heading', { name: 'Gestão - Agenda' })).toBeInTheDocument();
    const menu = screen.getByRole('navigation', { name: 'Navegação do painel' });
    for (const item of ['Agenda', 'Financeiro', 'Serviços', 'Profissionais']) {
      expect(within(menu).getByRole('link', { name: item })).toBeInTheDocument();
    }
    expect(within(menu).getByRole('button', { name: 'Sair' })).toBeInTheDocument();
  });

  it('PROFISSIONAL não acessa Serviços: volta para a agenda e não vê os itens de ADMIN', async () => {
    logarComo(usuarioProfissional);
    renderizarApp('/admin/servicos');
    expect(await screen.findByRole('heading', { name: 'Gestão - Agenda' })).toBeInTheDocument();
    const menu = screen.getByRole('navigation', { name: 'Navegação do painel' });
    expect(within(menu).queryByRole('link', { name: 'Serviços' })).not.toBeInTheDocument();
    expect(within(menu).queryByRole('link', { name: 'Profissionais' })).not.toBeInTheDocument();
    expect(api.listarServicos).not.toHaveBeenCalled();
    // GET /profissionais é só ADMIN: a profissional não chama.
    expect(api.listarProfissionais).not.toHaveBeenCalled();
  });
});
