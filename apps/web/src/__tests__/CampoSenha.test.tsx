import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as api from '../services/api';
import { CampoSenha } from '../components/CampoSenha';
import { usuarioAdmin } from '../test/fixtures';
import { logarComo, renderizarApp } from '../test/renderizar';

vi.mock('../services/api');

describe('CampoSenha (issue #6)', () => {
  it('começa oculta e alterna entre mostrar e ocultar a senha', async () => {
    const usuario = userEvent.setup();
    render(
      <>
        <label htmlFor="s">Senha</label>
        <CampoSenha id="s" defaultValue="segredo" />
      </>,
    );
    const campo = screen.getByLabelText('Senha');
    expect(campo).toHaveAttribute('type', 'password');

    await usuario.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(campo).toHaveAttribute('type', 'text');
    expect(campo).toHaveValue('segredo');

    await usuario.click(screen.getByRole('button', { name: 'Ocultar senha' }));
    expect(campo).toHaveAttribute('type', 'password');
  });

  it('o botão não envia o formulário', async () => {
    const usuario = userEvent.setup();
    const enviar = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    render(
      <form onSubmit={enviar}>
        <CampoSenha aria-label="Senha" />
      </form>,
    );
    await usuario.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(enviar).not.toHaveBeenCalled();
  });

  it('a tela de login usa o campo com o botão de mostrar senha', async () => {
    const usuario = userEvent.setup();
    renderizarApp('/admin/login');
    const senha = await screen.findByLabelText('Senha');
    await usuario.type(senha, 'prof123');
    await usuario.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(senha).toHaveAttribute('type', 'text');
    expect(senha).toHaveValue('prof123');
    expect(api.login).not.toHaveBeenCalled();
  });

  // Issue #20: os três campos da tela Conta usam o CampoSenha, com nomes acessíveis distintos.
  it('a tela Conta tem mostrar/ocultar em cada campo, com nomes distintos e independentes', async () => {
    const usuario = userEvent.setup();
    logarComo(usuarioAdmin);
    renderizarApp('/admin/conta');
    await screen.findByRole('heading', { name: 'Minha conta' });

    const campos = {
      'senha atual': screen.getByLabelText('Senha atual'),
      'nova senha': screen.getByLabelText('Nova senha'),
      'confirmação da senha': screen.getByLabelText('Confirme a nova senha'),
    };
    for (const campo of Object.values(campos)) expect(campo).toHaveAttribute('type', 'password');

    await usuario.click(screen.getByRole('button', { name: 'Mostrar nova senha' }));
    expect(campos['nova senha']).toHaveAttribute('type', 'text');
    expect(campos['senha atual']).toHaveAttribute('type', 'password');
    expect(campos['confirmação da senha']).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: 'Ocultar nova senha' })).toBeInTheDocument();

    await usuario.click(screen.getByRole('button', { name: 'Mostrar senha atual' }));
    await usuario.click(screen.getByRole('button', { name: 'Mostrar confirmação da senha' }));
    for (const campo of Object.values(campos)) expect(campo).toHaveAttribute('type', 'text');
    expect(api.alterarSenha).not.toHaveBeenCalled();
  });
});
