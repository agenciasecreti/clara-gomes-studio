import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app, type Cenario, criarCenario, novoAgendamento, prisma, proximaData, tokenDe } from '../helpers.js';

/**
 * Caixa individual do profissional (L28).
 * Pé e Mão = R$ 55,00 → comissão da Ana = R$ 22,00 por atendimento concluído (RN02).
 */
let c: Cenario;
let admin: string;
let ana: string;
const segunda = proximaData(1);

const comToken = (token: string) => ({
  get: (url: string) => request(app).get(`/api${url}`).set('Authorization', `Bearer ${token}`),
  post: (url: string, corpo: object = {}) => request(app).post(`/api${url}`).set('Authorization', `Bearer ${token}`).send(corpo),
});

/** Reserva e conclui um Pé e Mão; devolve o id. */
async function concluir(hora: string, profissionalId = c.profissionais.ana.id, status = 'CONCLUIDO') {
  const r = await request(app)
    .post('/api/publico/agendamentos')
    .send(novoAgendamento({ servicoId: c.servicos.peEMao.id, data: segunda, hora, profissionalId }));
  expect(r.status).toBe(201);
  if (status !== 'PENDENTE') {
    const s = await request(app).patch(`/api/agendamentos/${r.body.id}/status`).set('Authorization', `Bearer ${admin}`).send({ status });
    expect(s.status).toBe(200);
  }
  return r.body.id as string;
}

const caixaDaAna = async (token = ana) => (await comToken(token).get(`/caixa/profissionais/${c.profissionais.ana.id}`)).body;

beforeEach(async () => {
  c = await criarCenario();
  admin = await tokenDe('admin@teste.local');
  ana = await tokenDe('ana@teste.local');
});
afterAll(async () => {
  await prisma.$disconnect();
});

describe('Caixa do profissional (L28)', () => {
  it('CT-31: saldo acumula só as comissões dos atendimentos concluídos', async () => {
    await concluir('08:30');
    await concluir('10:00');
    await concluir('14:00', c.profissionais.ana.id, 'PENDENTE');
    await concluir('15:00', c.profissionais.ana.id, 'CANCELADO');
    await concluir('08:30', c.profissionais.beatriz.id);

    const caixa = await caixaDaAna();
    expect(caixa).toMatchObject({ totalCreditos: '44.00', totalPago: '0.00', saldo: '44.00', emAberto: '0.00', disponivel: '44.00' });
    expect(caixa.extrato).toHaveLength(2);
    expect(caixa.extrato[0]).toMatchObject({ tipo: 'CREDITO', descricao: 'Pé e Mão', valor: '22.00', valorServico: '55.00' });

    const geral = (await comToken(admin).get('/caixa')).body;
    const linha = (nome: string) => geral.profissionais.find((p: { profissional: { nome: string } }) => p.profissional.nome === nome);
    expect(linha('Ana').saldo).toBe('44.00');
    expect(linha('Beatriz').saldo).toBe('22.00');
    expect(linha('Juliana').saldo).toBe('0.00');
  });

  it('CT-32: saque parcial reserva o valor; pedido acima do disponível é recusado (422)', async () => {
    await concluir('08:30');
    await concluir('10:00');

    const pedido = await comToken(ana).post('/caixa/saques', { valor: 30, observacao: 'Pix' });
    expect(pedido.status).toBe(201);
    expect(pedido.body).toMatchObject({ valor: '30.00', status: 'SOLICITADO' });
    expect(await caixaDaAna()).toMatchObject({ saldo: '44.00', emAberto: '30.00', disponivel: '14.00' });

    const demais = await comToken(ana).post('/caixa/saques', { valor: 14.01 });
    expect(demais.status).toBe(422);
    expect((await comToken(ana).post('/caixa/saques', { valor: 14 })).status).toBe(201);
    expect((await caixaDaAna()).disponivel).toBe('0.00');
  });

  it('CT-33: pedidos simultâneos não ultrapassam o saldo (lock por profissional)', async () => {
    await concluir('08:30');
    await concluir('10:00'); // saldo 44,00
    const respostas = await Promise.all(Array.from({ length: 4 }, () => comToken(ana).post('/caixa/saques', { valor: 30 })));
    expect(respostas.map((r) => r.status).sort()).toEqual([201, 422, 422, 422]);
    expect(await prisma.saque.count()).toBe(1);
  });

  it('CT-34: pagar baixa o saldo; recusar e cancelar devolvem ao disponível; não decide duas vezes', async () => {
    await concluir('08:30');
    await concluir('10:00');
    const primeiro = (await comToken(ana).post('/caixa/saques', { valor: 20 })).body;

    const pago = await comToken(admin).post(`/caixa/saques/${primeiro.id}/pagar`, { forma: 'PIX' });
    expect(pago.status).toBe(200);
    expect(pago.body).toMatchObject({ status: 'PAGO', forma: 'PIX', decididoPor: { nome: 'Admin Teste' } });
    expect(await caixaDaAna()).toMatchObject({ totalPago: '20.00', saldo: '24.00', emAberto: '0.00', disponivel: '24.00' });
    expect((await comToken(admin).post(`/caixa/saques/${primeiro.id}/recusar`, { motivo: 'teste' })).status).toBe(409);

    const segundo = (await comToken(ana).post('/caixa/saques', { valor: 10 })).body;
    const recusado = await comToken(admin).post(`/caixa/saques/${segundo.id}/recusar`, { motivo: 'Aguardar o fechamento' });
    expect(recusado.body).toMatchObject({ status: 'RECUSADO', observacao: 'Aguardar o fechamento' });

    const terceiro = (await comToken(ana).post('/caixa/saques', { valor: 24 })).body;
    expect((await caixaDaAna()).disponivel).toBe('0.00');
    expect((await comToken(ana).post(`/caixa/saques/${terceiro.id}/cancelar`)).body.status).toBe('CANCELADO');
    expect(await caixaDaAna()).toMatchObject({ saldo: '24.00', disponivel: '24.00' });

    const extrato = (await caixaDaAna()).extrato;
    expect(extrato.filter((e: { tipo: string }) => e.tipo === 'SAQUE')).toHaveLength(3);
  });

  it('CT-35: repassar saldo registra um saque PAGO com todo o disponível', async () => {
    await concluir('08:30');
    await concluir('10:00');
    await comToken(ana).post('/caixa/saques', { valor: 4 }); // em aberto: fica fora do repasse

    const r = await comToken(admin).post(`/caixa/profissionais/${c.profissionais.ana.id}/repassar`, { forma: 'DINHEIRO', observacao: 'Fechamento semanal' });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ valor: '40.00', status: 'PAGO', forma: 'DINHEIRO' });
    expect(await caixaDaAna()).toMatchObject({ saldo: '4.00', emAberto: '4.00', disponivel: '0.00' });

    const semSaldo = await comToken(admin).post(`/caixa/profissionais/${c.profissionais.ana.id}/repassar`, { forma: 'PIX' });
    expect(semSaldo.status).toBe(422);
  });

  it('CT-36: permissões — profissional só vê e pede o próprio caixa; decidir é só da ADMIN', async () => {
    await concluir('08:30');
    const pedido = (await comToken(ana).post('/caixa/saques', { valor: 10 })).body;

    expect((await request(app).get('/api/caixa')).status).toBe(401);
    expect((await comToken(ana).get('/caixa')).status).toBe(403);
    expect((await comToken(ana).get(`/caixa/profissionais/${c.profissionais.beatriz.id}`)).status).toBe(403);
    expect((await comToken(ana).post(`/caixa/saques/${pedido.id}/pagar`, { forma: 'PIX' })).status).toBe(403);
    expect((await comToken(ana).post(`/caixa/saques/${pedido.id}/recusar`, { motivo: 'nada' })).status).toBe(403);
    expect((await comToken(ana).post(`/caixa/profissionais/${c.profissionais.ana.id}/repassar`, { forma: 'PIX' })).status).toBe(403);
    // ADMIN sem vínculo de profissional não pede saque nem cancela pedido alheio
    expect((await comToken(admin).post('/caixa/saques', { valor: 1 })).status).toBe(403);
    expect((await comToken(admin).post(`/caixa/saques/${pedido.id}/cancelar`)).status).toBe(403);
    // ADMIN vê o caixa de qualquer um e o pedido pendente
    expect((await caixaDaAna(admin)).emAberto).toBe('10.00');
    expect((await comToken(admin).get('/caixa')).body.pendentes).toHaveLength(1);
  });

  it('valida valor e dados da decisão (400) e responde 404 para ids inexistentes', async () => {
    await concluir('08:30');
    expect((await comToken(ana).post('/caixa/saques', { valor: 0 })).status).toBe(400);
    expect((await comToken(ana).post('/caixa/saques', { valor: -5 })).status).toBe(400);
    expect((await comToken(ana).post('/caixa/saques', { valor: 1.234 })).status).toBe(400);
    const pedido = (await comToken(ana).post('/caixa/saques', { valor: 10 })).body;
    expect((await comToken(admin).post(`/caixa/saques/${pedido.id}/pagar`, { forma: 'CHEQUE' })).status).toBe(400);
    expect((await comToken(admin).post(`/caixa/saques/${pedido.id}/recusar`, {})).status).toBe(400);
    expect((await comToken(admin).post('/caixa/saques/nao-existe/pagar', { forma: 'PIX' })).status).toBe(404);
    expect((await comToken(admin).get('/caixa/profissionais/nao-existe')).status).toBe(404);
  });
});
