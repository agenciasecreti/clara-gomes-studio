import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app, type Cenario, criarCenario, novoAgendamento, prisma, proximaData, tokenDe } from '../helpers.js';

/**
 * Issue #24 — caixa por profissional: as comissões (40%) acumulam dia a dia e a proprietária
 * registra retiradas (pagamentos) totais ou parciais. O saldo nunca fica negativo.
 */
let c: Cenario;
let admin: string;
let ana: string;
const segunda = proximaData(1);
const terca = proximaData(2);

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Agenda e conclui (= pago) um atendimento; devolve o id. */
async function concluir(servicoId: string, data: string, hora: string, profissionalId: string) {
  const r = await request(app).post('/api/publico/agendamentos').send(novoAgendamento({ servicoId, data, hora, profissionalId }));
  expect(r.status).toBe(201);
  const s = await request(app).patch(`/api/agendamentos/${r.body.id}/status`).set(auth(admin)).send({ status: 'CONCLUIDO' });
  expect(s.status).toBe(200);
  return r.body.id as string;
}
const retirar = (profissionalId: string, corpo: object, token = admin) =>
  request(app).post(`/api/financeiro/caixas/${profissionalId}/retiradas`).set(auth(token)).send(corpo);
const extrato = (profissionalId: string, token = admin) =>
  request(app).get(`/api/financeiro/caixas/${profissionalId}/extrato`).set(auth(token));

beforeEach(async () => {
  c = await criarCenario();
  admin = await tokenDe('admin@teste.local');
  ana = await tokenDe('ana@teste.local');
});
afterAll(async () => {
  await prisma.$disconnect();
});

describe('Caixa do profissional (issue #24)', () => {
  it('CT-32: o saldo acumula as comissões de vários dias; pendentes não entram', async () => {
    await concluir(c.servicos.peEMao.id, segunda, '09:00', c.profissionais.ana.id); // 22,00
    await concluir(c.servicos.peEMao.id, segunda, '10:00', c.profissionais.ana.id); // 22,00
    await concluir(c.servicos.esmaltacao.id, terca, '09:00', c.profissionais.ana.id); // 14,00
    await request(app)
      .post('/api/publico/agendamentos')
      .send(novoAgendamento({ servicoId: c.servicos.peEMao.id, data: terca, hora: '11:00', profissionalId: c.profissionais.ana.id }));

    const r = await request(app).get('/api/financeiro/caixas').set(auth(admin));
    expect(r.status).toBe(200);
    const daAna = r.body.find((x: { profissional: { id: string } }) => x.profissional.id === c.profissionais.ana.id);
    expect(daAna).toMatchObject({ totalComissoes: '58.00', totalRetiradas: '0.00', saldo: '58.00' });
    const daBeatriz = r.body.find((x: { profissional: { id: string } }) => x.profissional.id === c.profissionais.beatriz.id);
    expect(daBeatriz).toMatchObject({ saldo: '0.00' });

    const e = await extrato(c.profissionais.ana.id);
    expect(e.status).toBe(200);
    expect(e.body.saldo).toBe('58.00');
    expect(e.body.movimentos).toEqual([
      expect.objectContaining({ tipo: 'COMISSAO', data: terca, atendimentos: 1, valor: '14.00' }),
      expect.objectContaining({ tipo: 'COMISSAO', data: segunda, atendimentos: 2, valor: '44.00' }),
    ]);
  });

  it('CT-33: retirada parcial reduz o saldo e o restante continua disponível', async () => {
    await concluir(c.servicos.peEMao.id, segunda, '09:00', c.profissionais.ana.id);
    await concluir(c.servicos.peEMao.id, terca, '09:00', c.profissionais.ana.id); // 44,00 no total

    const r = await retirar(c.profissionais.ana.id, { valor: '30.00', observacao: 'Pix parcial' });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ valor: '30.00', observacao: 'Pix parcial', saldo: '14.00' });

    const e = await extrato(c.profissionais.ana.id);
    expect(e.body).toMatchObject({ totalComissoes: '44.00', totalRetiradas: '30.00', saldo: '14.00' });
    expect(e.body.movimentos.find((m: { tipo: string }) => m.tipo === 'RETIRADA')).toMatchObject({ tipo: 'RETIRADA', valor: '30.00', observacao: 'Pix parcial', registradaPor: 'Admin Teste' });

    // Retirar exatamente o restante zera o caixa.
    expect((await retirar(c.profissionais.ana.id, { valor: 14 })).body.saldo).toBe('0.00');
  });

  it('CT-34: retirada maior que o saldo é recusada (409) e o saldo não fica negativo', async () => {
    await concluir(c.servicos.peEMao.id, segunda, '09:00', c.profissionais.ana.id); // 22,00

    const r = await retirar(c.profissionais.ana.id, { valor: '22.01' });
    expect(r.status).toBe(409);
    expect(r.body.erro).toMatch(/saldo.*22,00/i);

    const semSaldo = await retirar(c.profissionais.beatriz.id, { valor: '1.00' });
    expect(semSaldo.status).toBe(409);
    expect((await extrato(c.profissionais.ana.id)).body.saldo).toBe('22.00');
  });

  it('CT-35: duas retiradas simultâneas não ultrapassam o saldo (trava por profissional)', async () => {
    await concluir(c.servicos.peEMao.id, segunda, '09:00', c.profissionais.ana.id); // 22,00

    const respostas = await Promise.all([
      retirar(c.profissionais.ana.id, { valor: '15.00' }),
      retirar(c.profissionais.ana.id, { valor: '15.00' }),
    ]);
    expect(respostas.map((r) => r.status).sort()).toEqual([201, 409]);
    expect((await extrato(c.profissionais.ana.id)).body.saldo).toBe('7.00');
  });

  it('valor inválido (zero, negativo, 3 casas) é recusado com 400', async () => {
    await concluir(c.servicos.peEMao.id, segunda, '09:00', c.profissionais.ana.id);
    for (const valor of [0, -5, '1.005', 'abc']) {
      expect((await retirar(c.profissionais.ana.id, { valor })).status).toBe(400);
    }
    expect((await retirar('00000000-0000-0000-0000-000000000000', { valor: 1 })).status).toBe(404);
  });

  it('excluir uma retirada lançada por engano devolve o valor ao saldo', async () => {
    await concluir(c.servicos.peEMao.id, segunda, '09:00', c.profissionais.ana.id);
    const r = await retirar(c.profissionais.ana.id, { valor: '20.00' });
    const d = await request(app).delete(`/api/financeiro/retiradas/${r.body.id}`).set(auth(admin));
    expect(d.status).toBe(204);
    expect((await extrato(c.profissionais.ana.id)).body.saldo).toBe('22.00');
    expect((await request(app).delete(`/api/financeiro/retiradas/${r.body.id}`).set(auth(admin))).status).toBe(404);
  });

  it('CT-36: PROFISSIONAL vê só o próprio caixa e não registra nem exclui retiradas', async () => {
    await concluir(c.servicos.peEMao.id, segunda, '09:00', c.profissionais.ana.id);
    await concluir(c.servicos.limpezaPele.id, segunda, '09:00', c.profissionais.juliana.id);
    const r = await retirar(c.profissionais.ana.id, { valor: '10.00' });

    const lista = await request(app).get('/api/financeiro/caixas').set(auth(ana));
    expect(lista.status).toBe(200);
    expect(lista.body).toHaveLength(1);
    expect(lista.body[0]).toMatchObject({ profissional: { nome: 'Ana' }, saldo: '12.00' });

    expect((await extrato(c.profissionais.ana.id, ana)).status).toBe(200);
    expect((await extrato(c.profissionais.juliana.id, ana)).status).toBe(403);
    expect((await retirar(c.profissionais.ana.id, { valor: '1.00' }, ana)).status).toBe(403);
    expect((await request(app).delete(`/api/financeiro/retiradas/${r.body.id}`).set(auth(ana))).status).toBe(403);
    expect((await request(app).get('/api/financeiro/caixas')).status).toBe(401);
  });
});
