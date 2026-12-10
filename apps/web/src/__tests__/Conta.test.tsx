import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as api from '../services/api';
import { lerSessao } from '../services/sessao';
import { agendaPrototipo, erroHttp, usuarioAdmin, usuarioProfissional } from '../test/fixtures';
import { logarComo, renderizarApp } from '../test/renderizar';

vi.mock('../services/api');

async function preencher(atual: string, nova: string, confirmacao: string) {
  const usuario = userEvent.setup();
  await usuario.type(screen.getByLabelText('Senha atual'), atual);
  await usuario.type(screen.getByLabelText('Nova senha'), nova);
  await usuario.type(screen.getByLabelText('Confirme a nova senha'), confirmacao);
  await usuario.click(screen.getByRole('button', { name: 'Alterar senha' }));
}

describe('Minha conta — troca de senha (issue #12)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.obterAgenda).mockResolvedValue(agendaPrototipo);
    vi.mocked(api.alterarSenha).mockResolvedValue(undefined);
  });

  it('mostra os dados da sessão e o item Conta no menu, no lugar de Sair', async () => {
    logarComo(usuarioProfissional);
    renderizarApp('/admin/conta');
    expect(await screen.findByRole('heading', { name: 'Minha conta' })).toBeInTheDocument();
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('ana@exemplo.com')).toBeInTheDocument();
    expect(screen.getByText('Profissional')).toBeInTheDocument();
    const menu = screen.getByRole('navigation', { name: 'Navegação do painel' });
    expect(within(menu).getByRole('link', { name: 'Conta' })).toHaveAttribute('aria-current', 'page');
    expect(within(menu).queryByRole('button', { name: 'Sair' })).not.toBeInTheDocument();
  });

  it('não envia quando a confirmação é diferente da nova senha', async () => {
    logarComo(usuarioAdmin);
    renderizarApp('/admin/conta');
    await screen.findByRole('heading', { name: 'Minha conta' });
    await preencher('admin123', 'novaSenha2026', 'outraSenha2026');
    expect(screen.getByRole('alert')).toHaveTextContent('A confirmação não confere com a nova senha.');
    expect(api.alterarSenha).not.toHaveBeenCalled();
  });

  it('não envia nova senha com menos de 8 caracteres', async () => {
    logarComo(usuarioAdmin);
    renderizarApp('/admin/conta');
    await screen.findByRole('heading', { name: 'Minha conta' });
    await preencher('admin123', 'curta', 'curta');
    expect(screen.getByRole('alert')).toHaveTextContent('A nova senha precisa ter ao menos 8 caracteres.');
    expect(api.alterarSenha).not.toHaveBeenCalled();
  });

  it('altera a senha, avisa o sucesso, limpa o formulário e mantém a sessão', async () => {
    logarComo(usuarioAdmin);
    renderizarApp('/admin/conta');
    await screen.findByRole('heading', { name: 'Minha conta' });
    await preencher('admin123', 'novaSenha2026', 'novaSenha2026');
    expect(api.alterarSenha).toHaveBeenCalledWith('admin123', 'novaSenha2026');
    expect(await screen.findByRole('status')).toHaveTextContent('Senha alterada com sucesso.');
    expect(screen.getByLabelText('Senha atual')).toHaveValue('');
    expect(screen.getByLabelText('Nova senha')).toHaveValue('');
    expect(screen.getByLabelText('Confirme a nova senha')).toHaveValue('');
    expect(lerSessao()?.usuario.email).toBe('admin@exemplo.com');
  });

  it('mostra a mensagem da API quando a senha atual está errada', async () => {
    vi.mocked(api.alterarSenha).mockRejectedValue(erroHttp(400, 'Senha atual incorreta'));
    logarComo(usuarioAdmin);
    renderizarApp('/admin/conta');
    await screen.findByRole('heading', { name: 'Minha conta' });
    await preencher('errada123', 'novaSenha2026', 'novaSenha2026');
    expect(await screen.findByRole('alert')).toHaveTextContent('Senha atual incorreta');
    expect(screen.getByLabelText('Senha atual')).toHaveValue('errada123');
  });

  it('o botão Sair fica nesta tela e volta ao login', async () => {
    logarComo(usuarioAdmin);
    renderizarApp('/admin/conta');
    await screen.findByRole('heading', { name: 'Minha conta' });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Sair' }));
    expect(await screen.findByRole('heading', { name: 'Entrar no painel' })).toBeInTheDocument();
    expect(lerSessao()).toBeNull();
  });
});
