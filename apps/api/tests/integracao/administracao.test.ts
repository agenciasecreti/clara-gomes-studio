import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app, type Cenario, criarCenario, novoAgendamento, prisma, proximaData, tokenDe } from '../helpers.js';

let c: Cenario;
let admin: string;
let ana: string;
const segunda = proximaData(1);

const agendar = async (servicoId: string, hora: string, profissionalId: string) => {
  const r = await request(app)
    .post('/api/publico/agendamentos')
    .send(novoAgendamento({ servicoId, data: segunda, hora, profissionalId }));
  expect(r.status).toBe(201);
  return r.body.id as string;
};
const mudarStatus = (id: string, status: string, token = admin) =>
  request(app).patch(`/api/agendamentos/${id}/status`).set('Authorization', `Bearer ${token}`).send({ status });

beforeEach(async () => {
  c = await criarCenario();
  admin = await tokenDe('admin@teste.local');
  ana = await tokenDe('ana@teste.local');
});
afterAll(async () => {
  await prisma.$disconnect();
});

describe('Autenticação e permissões (L01, US05)', () => {
  it('login com senha errada é recusado com 401 e mensagem genérica', async () => {
    const errada = await request(app).post('/api/auth/login').send({ email: 'admin@teste.local', senha: 'errada' });
    const inexistente = await request(app).post('/api/auth/login').send({ email: 'ninguem@teste.local', senha: 'errada' });
    expect(errada.status).toBe(401);
    expect(inexistente.status).toBe(401);
    expect(errada.body.erro).toBe(inexistente.body.erro);
  });

  it('login devolve token e dados do usuário sem a senha', async () => {
    const r = await request(app).post('/api/auth/login').send({ email: 'ana@teste.local', senha: 'senha-teste' });
    expect(r.status).toBe(200);
    expect(r.body.usuario).toMatchObject({ email: 'ana@teste.local', papel: 'PROFISSIONAL', profissionalId: c.profissionais.ana.id });
    expect(JSON.stringify(r.body)).not.toMatch(/senha/i);
  });

  it('área administrativa sem token responde 401', async () => {
    expect((await request(app).get('/api/servicos')).status).toBe(401);
    expect((await request(app).get(`/api/agenda?data=${segunda}`)).status).toBe(401);
    expect((await request(app).get(`/api/financeiro/balanco?data=${segunda}`)).status).toBe(401);
  });

  it('token adulterado responde 401', async () => {
    const r = await request(app).get('/api/servicos').set('Authorization', `Bearer ${admin}x`);
    expect(r.status).toBe(401);
  });

  it('CT-13: PROFISSIONAL não pode editar serviço (403)', async () => {
    const r = await request(app)
      .put(`/api/servicos/${c.servicos.peEMao.id}`)
      .set('Authorization', `Bearer ${ana}`)
      .send({ nome: 'Pé e Mão', categoria: 'Unhas', valor: 1, duracaoMinutos: 60 });
    expect(r.status).toBe(403);
    const servico = await prisma.servico.findUniqueOrThrow({ where: { id: c.servicos.peEMao.id } });
    expect(servico.valor.toFixed(2)).toBe('55.00');
  });

  it('PROFISSIONAL não pode mudar status nem ver relatórios (403)', async () => {
    const id = await agendar(c.servicos.peEMao.id, '09:00', c.profissionais.ana.id);
    expect((await mudarStatus(id, 'CONCLUIDO', ana)).status).toBe(403);
    expect((await request(app).get(`/api/relatorios/resumo?data=${segunda}`).set('Authorization', `Bearer ${ana}`)).status).toBe(403);
  });

  it('rota inexistente responde 404, mesmo sem token', async () => {
    const r = await request(app).get('/api/rota-que-nao-existe');
    expect(r.status).toBe(404);
  });
});

describe('US05 — catálogo de serviços', () => {
  it('ADMIN cria serviço com valor decimal', async () => {
    const r = await request(app)
      .post('/api/servicos')
      .set('Authorization', `Bearer ${admin}`)
      .send({ nome: 'Hidratação', categoria: 'Cabelo', valor: 79.9, duracaoMinutos: 45 });
    expect(r.status).toBe(201);
    expect(r.body.valor).toBe('79.90');
  });

  it('recusa valor com mais de 2 casas ou negativo (400)', async () => {
    for (const valor of [10.123, -5]) {
      const r = await request(app)
        .post('/api/servicos')
        .set('Authorization', `Bearer ${admin}`)
        .send({ nome: 'X', categoria: 'Y', valor, duracaoMinutos: 30 });
      expect(r.status).toBe(400);
    }
  });

  it('CT-12: reajuste de R$ 35 para R$ 40 não altera agendamentos antigos (valor_final congelado)', async () => {
    const antigo = await agendar(c.servicos.esmaltacao.id, '09:00', c.profissionais.ana.id);
    const reajuste = await request(app)
      .put(`/api/servicos/${c.servicos.esmaltacao.id}`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ nome: 'Esmaltação', categoria: 'Unhas', valor: 40, duracaoMinutos: 30 });
    expect(reajuste.status).toBe(200);
    const novo = await agendar(c.servicos.esmaltacao.id, '10:00', c.profissionais.ana.id);

    const [a, n] = await Promise.all([
      prisma.agendamento.findUniqueOrThrow({ where: { id: antigo } }),
      prisma.agendamento.findUniqueOrThrow({ where: { id: novo } }),
    ]);
    expect(a.valorFinal.toFixed(2)).toBe('35.00');
    expect(a.comissaoProf.toFixed(2)).toBe('14.00');
    expect(n.valorFinal.toFixed(2)).toBe('40.00');
    expect(n.comissaoProf.toFixed(2)).toBe('16.00');
  });

  it('serviço inativado some do catálogo público', async () => {
    await request(app).delete(`/api/servicos/${c.servicos.esmaltacao.id}`).set('Authorization', `Bearer ${admin}`).expect(204);
    const r = await request(app).get('/api/publico/servicos');
    expect(r.body.map((s: { nome: string }) => s.nome)).not.toContain('Esmaltação');
  });
});

describe('US04 / RN02 — financeiro', () => {
  it('CT-10: concluir serviço de R$ 55 → profissional R$ 22 e salão R$ 33', async () => {
    const id = await agendar(c.servicos.peEMao.id, '09:00', c.profissionais.ana.id);
    expect((await mudarStatus(id, 'CONCLUIDO')).status).toBe(200);
    const r = await request(app).get('/api/financeiro/balanco').query({ data: segunda }).set('Authorization', `Bearer ${admin}`);
    expect(r.body).toMatchObject({ totalRecebido: '55.00', caixaSalao: '33.00', totalRepasses: '22.00', percentualComissao: '40.00' });
  });

  it('CT-11: balanço com os dados do protótipo (caixa R$ 138; Ana R$ 66; Juliana R$ 26)', async () => {
    const ids = [
      await agendar(c.servicos.peEMao.id, '08:30', c.profissionais.ana.id),
      await agendar(c.servicos.peEMao.id, '10:00', c.profissionais.ana.id),
      await agendar(c.servicos.peEMao.id, '14:00', c.profissionais.ana.id),
      await agendar(c.servicos.limpezaPele.id, '09:00', c.profissionais.juliana.id),
    ];
    const pendente = await agendar(c.servicos.peEMao.id, '09:00', c.profissionais.beatriz.id);
    for (const id of ids) expect((await mudarStatus(id, 'CONCLUIDO')).status).toBe(200);

    const r = await request(app).get('/api/financeiro/balanco').query({ data: segunda }).set('Authorization', `Bearer ${admin}`);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ totalRecebido: '230.00', caixaSalao: '138.00', totalRepasses: '92.00' });
    expect(r.body.repasses).toEqual([
      expect.objectContaining({ profissional: expect.objectContaining({ nome: 'Ana' }), atendimentos: 3, valor: '66.00' }),
      expect.objectContaining({ profissional: expect.objectContaining({ nome: 'Juliana' }), atendimentos: 1, valor: '26.00' }),
    ]);
    expect(pendente).toBeTruthy(); // o pendente da Beatriz não entra no balanço

    // A profissional só enxerga o próprio repasse
    const daAna = await request(app).get('/api/financeiro/balanco').query({ data: segunda }).set('Authorization', `Bearer ${ana}`);
    expect(daAna.body.repasses).toHaveLength(1);
    expect(daAna.body.repasses[0].valor).toBe('66.00');
  });

  it('CT-37: balanço detalha os atendimentos de cada profissional (cliente, serviço, valor e comissão — issue #26)', async () => {
    const primeiro = await agendar(c.servicos.peEMao.id, '10:00', c.profissionais.ana.id);
    const segundo = await agendar(c.servicos.esmaltacao.id, '08:30', c.profissionais.ana.id);
    await agendar(c.servicos.peEMao.id, '14:00', c.profissionais.ana.id); // pendente: fora do detalhe
    for (const id of [primeiro, segundo]) expect((await mudarStatus(id, 'CONCLUIDO')).status).toBe(200);

    const r = await request(app).get('/api/financeiro/balanco').query({ data: segunda }).set('Authorization', `Bearer ${admin}`);
    const daAna = r.body.repasses[0];
    expect(daAna).toMatchObject({ atendimentos: 2, valor: '36.00' });
    expect(daAna.itens).toEqual([
      { id: segundo, hora: '08:30', cliente: { nome: expect.stringMatching(/^Cliente Teste/) }, servico: { nome: 'Esmaltação' }, valor: '35.00', comissao: '14.00' },
      { id: primeiro, hora: '10:00', cliente: { nome: expect.stringMatching(/^Cliente Teste/) }, servico: { nome: 'Pé e Mão' }, valor: '55.00', comissao: '22.00' },
    ]);
    // LGPD: o balanço não expõe o WhatsApp do cliente.
    expect(JSON.stringify(r.body)).not.toMatch(/whatsapp|90000/i);
  });

  it('transição de status inválida é recusada (422)', async () => {
    const id = await agendar(c.servicos.peEMao.id, '09:00', c.profissionais.ana.id);
    await mudarStatus(id, 'CONCLUIDO');
    const r = await mudarStatus(id, 'CANCELADO');
    expect(r.status).toBe(422);
  });

  it('cancelamento libera o horário e cancela as mensagens pendentes', async () => {
    const id = await agendar(c.servicos.peEMao.id, '09:00', c.profissionais.ana.id);
    expect((await mudarStatus(id, 'CANCELADO')).status).toBe(200);
    const pendentes = await prisma.notificacao.count({ where: { agendamentoId: id, status: 'PENDENTE' } });
    expect(pendentes).toBe(0);
    await agendar(c.servicos.peEMao.id, '09:00', c.profissionais.ana.id); // horário livre de novo
  });

  it('relatório resumo (RF07) traz faturamento, mais vendidos e ociosidade', async () => {
    const id = await agendar(c.servicos.peEMao.id, '09:00', c.profissionais.ana.id);
    await mudarStatus(id, 'CONCLUIDO');
    const r = await request(app).get('/api/relatorios/resumo').query({ data: segunda }).set('Authorization', `Bearer ${admin}`);
    expect(r.status).toBe(200);
    expect(r.body.faturamentoDia).toBe('55.00');
    expect(r.body.servicosMaisVendidos[0]).toMatchObject({ servico: { nome: 'Pé e Mão' }, quantidade: 1, total: '55.00' });
    expect(r.body.horariosOciosos).toHaveLength(3);
  });
});

describe('US02 — agenda do dia', () => {
  beforeEach(async () => {
    await agendar(c.servicos.peEMao.id, '09:00', c.profissionais.ana.id);
    await agendar(c.servicos.peEMao.id, '10:00', c.profissionais.beatriz.id);
  });

  it('ADMIN vê todos os atendimentos e os almoços, em ordem de horário', async () => {
    const r = await request(app).get('/api/agenda').query({ data: segunda }).set('Authorization', `Bearer ${admin}`);
    expect(r.status).toBe(200);
    const agendamentos = r.body.itens.filter((i: { tipo: string }) => i.tipo === 'AGENDAMENTO');
    expect(agendamentos).toHaveLength(2);
    expect(agendamentos[0].cliente.whatsapp).toMatch(/^55/);
    const horas = r.body.itens.map((i: { hora: string }) => i.hora);
    expect(horas).toEqual([...horas].sort());
    expect(r.body.itens.some((i: { motivo?: string }) => i.motivo === 'Almoço')).toBe(true);
  });

  it('CT-14: filtro por profissional mostra só os atendimentos dela', async () => {
    const r = await request(app)
      .get('/api/agenda')
      .query({ data: segunda, profissionalId: c.profissionais.ana.id })
      .set('Authorization', `Bearer ${admin}`);
    const nomes = new Set(r.body.itens.map((i: { profissional: { nome: string } }) => i.profissional.nome));
    expect([...nomes]).toEqual(['Ana']);
    expect(r.body.ociosos).toHaveLength(1);
  });

  it('PROFISSIONAL só vê a própria agenda, sem o WhatsApp do cliente (LGPD)', async () => {
    const r = await request(app)
      .get('/api/agenda')
      .query({ data: segunda, profissionalId: c.profissionais.beatriz.id }) // tentativa de ver outra
      .set('Authorization', `Bearer ${ana}`);
    const agendamentos = r.body.itens.filter((i: { tipo: string }) => i.tipo === 'AGENDAMENTO');
    expect(agendamentos).toHaveLength(1);
    expect(agendamentos[0].profissional.nome).toBe('Ana');
    expect(agendamentos[0].cliente.whatsapp).toBeUndefined();
  });
});

describe('Troca de senha pelo próprio usuário (issue #12)', () => {
  const trocar = (token: string | null, corpo: object) => {
    const r = request(app).patch('/api/auth/senha');
    if (token) r.set('Authorization', `Bearer ${token}`);
    return r.send(corpo);
  };
  const login = (email: string, senha: string) => request(app).post('/api/auth/login').send({ email, senha });

  it('troca a senha: a nova passa a valer e a antiga deixa de valer', async () => {
    const r = await trocar(ana, { senhaAtual: 'senha-teste', novaSenha: 'nova-senha-123' });
    expect(r.status).toBe(204);
    expect((await login('ana@teste.local', 'nova-senha-123')).status).toBe(200);
    expect((await login('ana@teste.local', 'senha-teste')).status).toBe(401);
  });

  it('senha atual errada responde 400 (não 401, que encerraria a sessão no front) e não troca', async () => {
    const r = await trocar(admin, { senhaAtual: 'errada', novaSenha: 'nova-senha-123' });
    expect(r.status).toBe(400);
    expect(r.body.erro).toBe('Senha atual incorreta');
    expect((await login('admin@teste.local', 'senha-teste')).status).toBe(200);
  });

  it('nova senha com menos de 8 caracteres ou igual à atual é recusada (400)', async () => {
    expect((await trocar(admin, { senhaAtual: 'senha-teste', novaSenha: 'curta' })).status).toBe(400);
    expect((await trocar(admin, { senhaAtual: 'senha-teste', novaSenha: 'senha-teste' })).status).toBe(400);
    expect((await login('admin@teste.local', 'senha-teste')).status).toBe(200);
  });

  it('sem token responde 401', async () => {
    expect((await trocar(null, { senhaAtual: 'senha-teste', novaSenha: 'nova-senha-123' })).status).toBe(401);
  });
});
