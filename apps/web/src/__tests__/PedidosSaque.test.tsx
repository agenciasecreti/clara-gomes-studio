import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as api from '../services/api';
import { balancoPrototipo, caixasExemplo, extratoAna, pedidoAna, pedidosDaAna, usuarioAdmin, usuarioProfissional } from '../test/fixtures';
import { logarComo, renderizarApp } from '../test/renderizar';

vi.mock('../services/api');

describe('Pedidos de saque (L28)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.obterBalanco).mockResolvedValue(balancoPrototipo);
    vi.mocked(api.obterResumoRelatorios).mockRejectedValue(new Error('sem relatórios neste teste'));
    vi.mocked(api.listarCaixas).mockResolvedValue(caixasExemplo);
    vi.mocked(api.obterExtratoCaixa).mockResolvedValue(extratoAna);
    vi.mocked(api.listarPedidosSaque).mockResolvedValue(pedidosDaAna);
  });

  it('profissional vê o disponível e os pedidos e pede um saque parcial', async () => {
    const user = userEvent.setup();
    vi.mocked(api.solicitarSaque).mockResolvedValue({ ...pedidoAna, id: 'ps2', valor: '15.00' });
    logarComo(usuarioProfissional);
    renderizarApp('/admin/financeiro?aba=caixa');

    const secao = within((await screen.findByRole('heading', { name: 'Pedir saque' })).closest('section')!);
    expect(secao.getByText('R$ 20,00')).toBeInTheDocument();
    expect(secao.getByText('Em análise')).toBeInTheDocument();
    expect(secao.getByText('Motivo: Saldo ainda não fechado')).toBeInTheDocument();

    await user.type(secao.getByLabelText('Valor do saque'), '15,00');
    await user.type(secao.getByLabelText('Observação (opcional)'), 'Pix');
    await user.click(secao.getByRole('button', { name: 'Pedir saque' }));

    expect(api.solicitarSaque).toHaveBeenCalledWith({ valor: 15, observacao: 'Pix' });
    expect(await screen.findByText('Pedido de R$ 15,00 enviado. Aguarde a aprovação.')).toBeInTheDocument();
    // Saldos do caixa recarregados depois do pedido
    expect(api.listarCaixas).toHaveBeenCalledTimes(2);
  });

  it('não envia acima do disponível; "Usar tudo" preenche o disponível', async () => {
    const user = userEvent.setup();
    logarComo(usuarioProfissional);
    renderizarApp('/admin/financeiro?aba=caixa');

    const campo = await screen.findByLabelText('Valor do saque');
    await user.type(campo, '25');
    await user.click(screen.getByRole('button', { name: 'Pedir saque' }));
    expect(await screen.findByText('O valor passa do disponível (R$ 20,00).')).toBeInTheDocument();
    expect(api.solicitarSaque).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Usar tudo' }));
    expect(campo).toHaveValue('20,00');
  });

  it('profissional cancela o pedido em análise', async () => {
    const user = userEvent.setup();
    vi.mocked(api.cancelarPedidoSaque).mockResolvedValue({ ...pedidoAna, status: 'CANCELADO' });
    logarComo(usuarioProfissional);
    renderizarApp('/admin/financeiro?aba=caixa');

    const botoes = await screen.findAllByRole('button', { name: 'Cancelar pedido' });
    expect(botoes).toHaveLength(1); // o recusado não tem cancelar
    await user.click(botoes[0]);
    expect(api.cancelarPedidoSaque).toHaveBeenCalledWith('ps1');
    expect(await screen.findByText('Pedido cancelado. O valor voltou para o disponível.')).toBeInTheDocument();
  });

  it('ADMIN paga um pedido pendente e o caixa recarrega', async () => {
    const user = userEvent.setup();
    vi.mocked(api.listarPedidosSaque).mockResolvedValue({ resumo: null, pedidos: [pedidoAna] });
    vi.mocked(api.pagarPedidoSaque).mockResolvedValue({ ...pedidoAna, status: 'PAGO' });
    logarComo(usuarioAdmin);
    renderizarApp('/admin/financeiro?aba=caixa');

    const secao = within((await screen.findByRole('heading', { name: 'Pedidos de saque (1)' })).closest('section')!);
    await user.click(secao.getByRole('button', { name: 'Pagar' }));
    await user.type(secao.getByLabelText('Observação da retirada (opcional)'), 'Pix');
    await user.click(secao.getByRole('button', { name: 'Confirmar' }));

    expect(api.pagarPedidoSaque).toHaveBeenCalledWith('ps1', 'Pix');
    expect(await screen.findByText('Saque de R$ 30,00 pago para Ana. A retirada entrou no caixa.')).toBeInTheDocument();
    expect(api.listarCaixas).toHaveBeenCalledTimes(2);
  });

  it('ADMIN só recusa com motivo', async () => {
    const user = userEvent.setup();
    vi.mocked(api.listarPedidosSaque).mockResolvedValue({ resumo: null, pedidos: [pedidoAna] });
    vi.mocked(api.recusarPedidoSaque).mockResolvedValue({ ...pedidoAna, status: 'RECUSADO' });
    logarComo(usuarioAdmin);
    renderizarApp('/admin/financeiro?aba=caixa');

    const secao = within((await screen.findByRole('heading', { name: 'Pedidos de saque (1)' })).closest('section')!);
    await user.click(secao.getByRole('button', { name: 'Recusar' }));
    const recusar = within(secao.getByRole('group', { name: 'Confirmar recusa' })).getByRole('button', { name: 'Recusar' });
    expect(recusar).toBeDisabled();
    await user.type(secao.getByLabelText('Motivo da recusa'), 'Aguardar o fechamento');
    await user.click(recusar);
    expect(api.recusarPedidoSaque).toHaveBeenCalledWith('ps1', 'Aguardar o fechamento');
  });
});
