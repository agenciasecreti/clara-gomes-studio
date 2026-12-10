import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app, type Cenario, criarCenario, novoAgendamento, prisma, proximaData, tokenDe } from '../helpers.js';

/**
 * L28 — pedidos de saque sobre o caixa da issue #24.
 * Pé e Mão = R$ 55,00 → comissão da Ana = R$ 22,00 por atendimento concluído (RN02).
 * Disponível = saldo do caixa − pedidos pendentes. Pagar um pedido gera uma retirada.
 */
let c: Cenario;
let admin: string;
let ana: string;
const segunda = proximaData(1);

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
const get = (url: string, token: string) => request(app).get(`/api${url}`).set(auth(token));
const post = (url: string, token: string, corpo: object = {}) => request(app).post(`/api${url}`).set(auth(token)).send(corpo);

async function concluir(hora: string, profissionalId = c.profissionais.ana.id) {
  const r = await request(app)
    .post('/api/publico/agendamentos')
    .send(novoAgendamento({ servicoId: c.servicos.peEMao.id, data: segunda, hora, profissionalId }));
  expect(r.status).toBe(201);
  const s = await request(app).patch(`/api/agendamentos/${r.body.id}/status`).set(auth(admin)).send({ status: 'CONCLUIDO' });
  expect(s.status).toBe(200);
}
const pedir = (valor: number, token = ana) => post('/financeiro/pedidos-saque', token, { valor });
const resumoDaAna = async () => (await get('/financeiro/pedidos-saque', ana)).body.resumo;
const caixaDaAna = async () =>
  (await get('/financeiro/caixas', admin)).body.find((x: { profissional: { id: string } }) => x.profissional.id === c.profissionais.ana.id);

beforeEach(async () => {
  c = await criarCenario();
  admin = await tokenDe('admin@teste.local');
  ana = await tokenDe('ana@teste.local');
  await concluir('09:00');
  await concluir('10:00'); // saldo da Ana: R$ 44,00
});
afterAll(async () => {
  await prisma.$disconnect();
});

describe('Pedidos de saque (L28)', () => {
  it('CT-39: pedido parcial reserva o valor; acima do disponível é recusado (409)', async () => {
    const r = await pedir(30);
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ valor: '30.00', status: 'PENDENTE' });
    expect(await resumoDaAna()).toEqual({ saldo: '44.00', emAnalise: '30.00', disponivel: '14.00' });
    expect(await caixaDaAna()).toMatchObject({ saldo: '44.00', emAnalise: '30.00' });

    const demais = await pedir(14.01);
    expect(demais.status).toBe(409);
    expect(demais.body.erro).toContain('R$ 14,00');
    expect((await pedir(14)).status).toBe(201);
    expect((await resumoDaAna()).disponivel).toBe('0.00');
  });

  it('CT-40: pedidos simultâneos não passam do disponível (lock por profissional)', async () => {
    const respostas = await Promise.all(Array.from({ length: 4 }, () => pedir(30)));
    expect(respostas.map((r) => r.status).sort()).toEqual([201, 409, 409, 409]);
    expect(await prisma.pedidoSaque.count()).toBe(1);
  });

  it('CT-41: pagar gera a retirada no caixa; o pedido não é decidido duas vezes', async () => {
    const pedido = (await pedir(20)).body;
    expect((await get('/financeiro/pedidos-saque', admin)).body.pedidos).toHaveLength(1);

    const pago = await post(`/financeiro/pedidos-saque/${pedido.id}/pagar`, admin, { observacao: 'Pix' });
    expect(pago.status).toBe(200);
    expect(pago.body).toMatchObject({ status: 'PAGO', decididoPor: 'Admin Teste' });
    expect(await caixaDaAna()).toMatchObject({ totalRetiradas: '20.00', saldo: '24.00', emAnalise: '0.00' });

    const extrato = (await get(`/financeiro/caixas/${c.profissionais.ana.id}/extrato`, ana)).body;
    const retirada = extrato.movimentos.find((m: { tipo: string }) => m.tipo === 'RETIRADA');
    expect(retirada).toMatchObject({ valor: '20.00', observacao: 'Pix', registradaPor: 'Admin Teste' });

    expect((await post(`/financeiro/pedidos-saque/${pedido.id}/pagar`, admin)).status).toBe(409);
    expect((await post(`/financeiro/pedidos-saque/${pedido.id}/recusar`, admin, { motivo: 'teste' })).status).toBe(409);
    // A retirada de um pedido pago faz parte do histórico: não pode ser excluída solta
    expect((await request(app).delete(`/api/financeiro/retiradas/${retirada.id}`).set(auth(admin))).status).toBe(409);
    expect((await get('/financeiro/pedidos-saque', admin)).body.pedidos).toHaveLength(0);
  });

  it('CT-42: recusar (com motivo) e cancelar devolvem o valor ao disponível', async () => {
    const primeiro = (await pedir(10)).body;
    expect((await post(`/financeiro/pedidos-saque/${primeiro.id}/recusar`, admin, {})).status).toBe(400);
    const recusado = await post(`/financeiro/pedidos-saque/${primeiro.id}/recusar`, admin, { motivo: 'Aguardar o fechamento' });
    expect(recusado.body).toMatchObject({ status: 'RECUSADO', motivoRecusa: 'Aguardar o fechamento' });

    const segundo = (await pedir(44)).body;
    expect((await resumoDaAna()).disponivel).toBe('0.00');
    expect((await post(`/financeiro/pedidos-saque/${segundo.id}/cancelar`, ana)).body.status).toBe('CANCELADO');
    expect(await resumoDaAna()).toEqual({ saldo: '44.00', emAnalise: '0.00', disponivel: '44.00' });

    const historico = (await get('/financeiro/pedidos-saque', ana)).body.pedidos.map((p: { status: string }) => p.status);
    expect(historico).toEqual(['CANCELADO', 'RECUSADO']);
  });

  it('CT-43: pagar falha (409) se uma retirada direta já consumiu o saldo', async () => {
    const pedido = (await pedir(30)).body;
    // A retirada direta da issue #24 continua limitada ao saldo, não ao disponível
    expect((await post(`/financeiro/caixas/${c.profissionais.ana.id}/retiradas`, admin, { valor: 20 })).status).toBe(201);
    const r = await post(`/financeiro/pedidos-saque/${pedido.id}/pagar`, admin);
    expect(r.status).toBe(409);
    expect(r.body.erro).toContain('Saldo insuficiente');
    expect((await get('/financeiro/pedidos-saque', admin)).body.pedidos[0].status).toBe('PENDENTE');
  });

  it('CT-44: permissões — pagar e recusar são da ADMIN; cada profissional só pede e cancela os seus', async () => {
    const pedido = (await pedir(10)).body;
    expect((await request(app).get('/api/financeiro/pedidos-saque')).status).toBe(401);
    expect((await post(`/financeiro/pedidos-saque/${pedido.id}/pagar`, ana)).status).toBe(403);
    expect((await post(`/financeiro/pedidos-saque/${pedido.id}/recusar`, ana, { motivo: 'nada' })).status).toBe(403);
    expect((await pedir(1, admin)).status).toBe(403); // ADMIN sem vínculo de profissional
    expect((await post(`/financeiro/pedidos-saque/${pedido.id}/cancelar`, admin)).status).toBe(403);
    expect((await post('/financeiro/pedidos-saque/nao-existe/pagar', admin)).status).toBe(404);
  });

  it('valida o valor do pedido (400)', async () => {
    expect((await pedir(0)).status).toBe(400);
    expect((await pedir(-5)).status).toBe(400);
    expect((await pedir(1.234)).status).toBe(400);
  });
});
