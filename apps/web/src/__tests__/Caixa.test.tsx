import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as api from '../services/api';
import { balancoPrototipo, caixasExemplo, erroHttp, extratoAna, usuarioAdmin, usuarioProfissional } from '../test/fixtures';
import { logarComo, renderizarApp } from '../test/renderizar';

vi.mock('../services/api');

/** Abre o Financeiro e troca para a aba do caixa. */
async function abrirCaixa(nomeDaAba: string) {
  renderizarApp('/admin/financeiro');
  const usuario = userEvent.setup();
  await usuario.click(await screen.findByRole('tab', { name: nomeDaAba }));
  return usuario;
}
const cartaoDe = async (nome: string) => (await screen.findByRole('heading', { name: new RegExp(`^${nome}`) })).closest('li')!;

describe('Caixa por profissional (issue #24)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.obterBalanco).mockResolvedValue(balancoPrototipo);
    vi.mocked(api.obterResumoRelatorios).mockRejectedValue(new Error('sem relatórios neste teste'));
    vi.mocked(api.listarCaixas).mockResolvedValue(caixasExemplo);
    vi.mocked(api.obterExtratoCaixa).mockResolvedValue(extratoAna);
  });

  it('o Financeiro abre no Balanço do Dia; a aba Caixa mostra o saldo de cada profissional e o total a pagar', async () => {
    logarComo(usuarioAdmin);
    renderizarApp('/admin/financeiro');
    expect(await screen.findByRole('tab', { name: 'Balanço do dia', selected: true })).toBeInTheDocument();
    expect(api.listarCaixas).not.toHaveBeenCalled();

    await userEvent.setup().click(screen.getByRole('tab', { name: 'Caixa dos profissionais' }));
    expect(await screen.findByText('Total a pagar')).toBeInTheDocument();
    expect(screen.getByText('R$ 76,00')).toBeInTheDocument(); // 50 + 26 + 0

    const ana = within(await cartaoDe('Ana'));
    expect(ana.getByText('R$ 50,00', { selector: 'p' })).toBeInTheDocument();
    expect(ana.getByText(/Comissões: R\$ 100,00/)).toBeInTheDocument();
    expect(ana.getByText(/Já pago: R\$ 50,00/)).toBeInTheDocument();
    // Sem saldo, não há o que retirar.
    expect(within(await cartaoDe('Beatriz')).getByRole('button', { name: 'Registrar retirada' })).toBeDisabled();
  });

  it('registra uma retirada parcial e recarrega os saldos', async () => {
    vi.mocked(api.registrarRetirada).mockResolvedValue({
      id: 'r2', profissionalId: 'p1', valor: '30.00', observacao: 'Pix', registradaEm: '2026-12-06T12:00:00.000Z', saldo: '20.00',
    });
    logarComo(usuarioAdmin);
    const usuario = await abrirCaixa('Caixa dos profissionais');
    const ana = within(await cartaoDe('Ana'));

    await usuario.click(ana.getByRole('button', { name: 'Registrar retirada' }));
    expect(ana.getByText(/Disponível: R\$ 50,00/)).toBeInTheDocument();
    await usuario.type(ana.getByLabelText('Valor da retirada'), '30,00');
    await usuario.type(ana.getByLabelText('Observação (opcional)'), 'Pix');
    await usuario.click(ana.getByRole('button', { name: 'Confirmar retirada' }));

    expect(api.registrarRetirada).toHaveBeenCalledWith('p1', { valor: 30, observacao: 'Pix' });
    expect(await screen.findByText('Retirada de R$ 30,00 registrada para Ana. Saldo: R$ 20,00.')).toBeInTheDocument();
    expect(api.listarCaixas).toHaveBeenCalledTimes(2);
  });

  it('não deixa o saldo ficar negativo: valor acima do saldo, zero ou com 3 casas não chega à API', async () => {
    logarComo(usuarioAdmin);
    const usuario = await abrirCaixa('Caixa dos profissionais');
    const ana = within(await cartaoDe('Ana'));
    await usuario.click(ana.getByRole('button', { name: 'Registrar retirada' }));
    const campo = ana.getByLabelText('Valor da retirada');
    const confirmar = ana.getByRole('button', { name: 'Confirmar retirada' });

    await usuario.type(campo, '50,01');
    await usuario.click(confirmar);
    expect(ana.getByText('O valor passa do saldo disponível (R$ 50,00).')).toBeInTheDocument();
    await usuario.type(campo, '{backspace}');
    expect(ana.queryByText('O valor passa do saldo disponível (R$ 50,00).')).not.toBeInTheDocument(); // some ao corrigir

    await usuario.clear(campo);
    await usuario.type(campo, '0');
    await usuario.click(confirmar);
    expect(ana.getByText('Informe um valor maior que zero.')).toBeInTheDocument();

    await usuario.clear(campo);
    await usuario.type(campo, '10,005');
    await usuario.click(confirmar);
    expect(ana.getByText('Use no máximo 2 casas decimais.')).toBeInTheDocument();

    expect(api.registrarRetirada).not.toHaveBeenCalled();
  });

  it('"Usar saldo total" preenche o valor; recusa da API (saldo mudou) aparece na tela', async () => {
    vi.mocked(api.registrarRetirada).mockRejectedValue(erroHttp(409, 'Saldo insuficiente: o caixa de Ana tem R$ 20,00 disponível.'));
    logarComo(usuarioAdmin);
    const usuario = await abrirCaixa('Caixa dos profissionais');
    const ana = within(await cartaoDe('Ana'));
    await usuario.click(ana.getByRole('button', { name: 'Registrar retirada' }));
    await usuario.click(ana.getByRole('button', { name: 'Usar saldo total' }));
    expect(ana.getByLabelText('Valor da retirada')).toHaveValue('50,00');

    await usuario.click(ana.getByRole('button', { name: 'Confirmar retirada' }));
    expect(api.registrarRetirada).toHaveBeenCalledWith('p1', { valor: 50, observacao: null });
    expect(await ana.findByText('Saldo insuficiente: o caixa de Ana tem R$ 20,00 disponível.')).toBeInTheDocument();
  });

  it('extrato mostra comissões por dia e retiradas; excluir uma retirada pede confirmação', async () => {
    vi.mocked(api.excluirRetirada).mockResolvedValue();
    logarComo(usuarioAdmin);
    const usuario = await abrirCaixa('Caixa dos profissionais');
    const ana = within(await cartaoDe('Ana'));

    await usuario.click(ana.getByRole('button', { name: 'Ver extrato' }));
    expect(api.obterExtratoCaixa).toHaveBeenCalledWith('p1');
    const extrato = within(await ana.findByRole('list', { name: 'Extrato de Ana' }));
    expect(extrato.getByText('+ R$ 44,00')).toBeInTheDocument();
    expect(extrato.getByText(/2 atendimentos/)).toBeInTheDocument();
    expect(extrato.getByText('− R$ 50,00')).toBeInTheDocument();
    expect(extrato.getByText(/Pix parcial/)).toBeInTheDocument();

    await usuario.click(extrato.getByRole('button', { name: 'Excluir retirada' }));
    expect(api.excluirRetirada).not.toHaveBeenCalled();
    await usuario.click(extrato.getByRole('button', { name: 'Sim, excluir' }));
    expect(api.excluirRetirada).toHaveBeenCalledWith('r1');
    expect(await screen.findByText('Retirada excluída. O valor voltou ao saldo de Ana.')).toBeInTheDocument();
  });

  it('PROFISSIONAL vê o próprio caixa e extrato, sem registrar nem excluir retiradas', async () => {
    vi.mocked(api.listarCaixas).mockResolvedValue([caixasExemplo[0]]);
    logarComo(usuarioProfissional);
    await abrirCaixa('Meu caixa');

    const ana = within(await cartaoDe('Ana'));
    expect(ana.getByText('R$ 50,00', { selector: 'p' })).toBeInTheDocument();
    expect(await ana.findByRole('list', { name: 'Extrato de Ana' })).toBeInTheDocument();
    expect(screen.queryByText('Total a pagar')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Registrar retirada' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Excluir retirada' })).not.toBeInTheDocument();
  });
});
