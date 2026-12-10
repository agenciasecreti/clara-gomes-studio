import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as api from '../services/api';
import { balancoPrototipo, caixaAna, saquePendente, usuarioAdmin, usuarioProfissional, visaoGeralCaixa } from '../test/fixtures';
import { logarComo, renderizarApp } from '../test/renderizar';

vi.mock('../services/api');

describe('Financeiro › Caixa do profissional (L28)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.obterBalanco).mockResolvedValue(balancoPrototipo);
    vi.mocked(api.obterCaixaProfissional).mockResolvedValue(caixaAna);
    vi.mocked(api.obterVisaoGeralCaixa).mockResolvedValue(visaoGeralCaixa);
  });

  it('abre no Balanço do dia e troca para a aba Caixa', async () => {
    const user = userEvent.setup();
    logarComo(usuarioProfissional);
    renderizarApp('/admin/financeiro');

    expect(await screen.findByRole('tab', { name: 'Balanço do dia', selected: true })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Caixa' }));
    expect(screen.getByRole('tab', { name: 'Caixa', selected: true })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Disponível para saque' })).toBeInTheDocument();
    expect(api.obterCaixaProfissional).toHaveBeenCalledWith('p1');
  });

  it('profissional vê o disponível, o extrato e solicita um saque parcial', async () => {
    const user = userEvent.setup();
    vi.mocked(api.solicitarSaque).mockResolvedValue({ ...saquePendente, id: 'sq2', valor: '20.00' });
    logarComo(usuarioProfissional);
    renderizarApp('/admin/financeiro?aba=caixa');

    expect(await screen.findByText('R$ 36,00')).toBeInTheDocument();
    expect(screen.getByText('+ R$ 22,00')).toBeInTheDocument();
    expect(screen.getByText('Em análise')).toBeInTheDocument();
    expect(api.obterVisaoGeralCaixa).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Valor (R$)'), '20,00');
    await user.click(screen.getByRole('button', { name: 'Solicitar saque' }));

    expect(api.solicitarSaque).toHaveBeenCalledWith(20, '');
    expect(await screen.findByText(/Pedido de R\$ 20,00 enviado/)).toBeInTheDocument();
  });

  it('não envia pedido acima do disponível e "Usar tudo" preenche o valor', async () => {
    const user = userEvent.setup();
    logarComo(usuarioProfissional);
    renderizarApp('/admin/financeiro?aba=caixa');

    const campo = await screen.findByLabelText('Valor (R$)');
    await user.type(campo, '50');
    await user.click(screen.getByRole('button', { name: 'Solicitar saque' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('O valor passa do disponível (R$ 36,00).');
    expect(api.solicitarSaque).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Usar tudo' }));
    expect(campo).toHaveValue('36,00');
  });

  it('profissional cancela o próprio pedido em análise', async () => {
    const user = userEvent.setup();
    vi.mocked(api.cancelarSaque).mockResolvedValue({ ...saquePendente, status: 'CANCELADO' });
    logarComo(usuarioProfissional);
    renderizarApp('/admin/financeiro?aba=caixa');

    await user.click(await screen.findByRole('button', { name: 'Cancelar pedido' }));
    expect(api.cancelarSaque).toHaveBeenCalledWith('sq1');
    expect(await screen.findByText(/Pedido cancelado/)).toBeInTheDocument();
  });

  it('ADMIN vê pedidos e saldos e marca um pedido como pago em dinheiro', async () => {
    const user = userEvent.setup();
    vi.mocked(api.pagarSaque).mockResolvedValue({ ...saquePendente, status: 'PAGO', forma: 'DINHEIRO' });
    logarComo(usuarioAdmin);
    renderizarApp('/admin/financeiro?aba=caixa');

    const pedidos = (await screen.findByRole('heading', { name: 'Pedidos de saque (1)' })).closest('section')!;
    await user.click(within(pedidos).getByRole('button', { name: 'Pagar' }));
    await user.selectOptions(within(pedidos).getByLabelText('Forma de pagamento'), 'DINHEIRO');
    await user.click(within(pedidos).getByRole('button', { name: 'Confirmar pagamento' }));

    expect(api.pagarSaque).toHaveBeenCalledWith('sq1', 'DINHEIRO');
    expect(await screen.findByText('Saque de R$ 30,00 para Ana marcado como pago.')).toBeInTheDocument();
    expect(api.obterVisaoGeralCaixa).toHaveBeenCalledTimes(2);
  });

  it('ADMIN só confirma a recusa com motivo', async () => {
    const user = userEvent.setup();
    vi.mocked(api.recusarSaque).mockResolvedValue({ ...saquePendente, status: 'RECUSADO' });
    logarComo(usuarioAdmin);
    renderizarApp('/admin/financeiro?aba=caixa');

    await user.click(await screen.findByRole('button', { name: 'Recusar' }));
    const confirmar = screen.getByRole('button', { name: 'Confirmar recusa' });
    expect(confirmar).toBeDisabled();
    await user.type(screen.getByLabelText('Motivo da recusa'), 'Aguardar o fechamento');
    await user.click(confirmar);
    expect(api.recusarSaque).toHaveBeenCalledWith('sq1', 'Aguardar o fechamento');
  });

  it('ADMIN repassa o saldo de quem tem disponível; sem saldo o botão fica desativado', async () => {
    const user = userEvent.setup();
    vi.mocked(api.repassarSaldo).mockResolvedValue({ ...saquePendente, id: 'sq3', valor: '36.00', status: 'PAGO', forma: 'PIX' });
    logarComo(usuarioAdmin);
    renderizarApp('/admin/financeiro?aba=caixa');

    const botoes = await screen.findAllByRole('button', { name: 'Repassar saldo' });
    expect(botoes[1]).toBeDisabled(); // Beatriz sem saldo
    await user.click(botoes[0]);
    expect(screen.getByRole('group', { name: 'Confirmar repasse' })).toHaveTextContent('Repassar R$ 36,00 para Ana?');
    await user.click(screen.getByRole('button', { name: 'Confirmar repasse' }));
    expect(api.repassarSaldo).toHaveBeenCalledWith('p1', 'PIX');
    expect(await screen.findByText('Repasse de R$ 36,00 para Ana registrado.')).toBeInTheDocument();
  });
});
