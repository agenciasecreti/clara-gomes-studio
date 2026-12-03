import { Prisma } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { somarDias } from '../../src/lib/tempo.js';
import { agendamentosRepository } from '../../src/modules/agendamentos/agendamentos.repository.js';
import { app, type Cenario, criarCenario, novoAgendamento, prisma, proximaData } from '../helpers.js';

let c: Cenario;
const segunda = proximaData(1);
const domingo = somarDias(segunda, -1);
const terca = somarDias(segunda, 1);

const disponibilidade = (query: Record<string, string>) =>
  request(app).get('/api/publico/disponibilidade').query(query);
const agendar = (corpo: object) => request(app).post('/api/publico/agendamentos').send(corpo);

beforeEach(async () => {
  c = await criarCenario();
});
afterAll(async () => {
  await prisma.$disconnect();
});

describe('Catálogo público', () => {
  it('lista serviços ativos com valor em string de 2 casas', async () => {
    const r = await request(app).get('/api/publico/servicos');
    expect(r.status).toBe(200);
    expect(r.body).toContainEqual(expect.objectContaining({ nome: 'Pé e Mão', categoria: 'Unhas', valor: '55.00', duracaoMinutos: 60 }));
  });

  it('lista só os profissionais que prestam o serviço (L02)', async () => {
    const r = await request(app).get('/api/publico/profissionais').query({ servicoId: c.servicos.peEMao.id });
    expect(r.status).toBe(200);
    expect(r.body.map((p: { nome: string }) => p.nome).sort()).toEqual(['Ana', 'Beatriz']);
  });
});

describe('RN01 — funcionamento de segunda a sábado, 08:30–19:00', () => {
  it('CT-01: domingo não oferece horários e a reserva é recusada (422)', async () => {
    const d = await disponibilidade({ servicoId: c.servicos.peEMao.id, data: domingo });
    expect(d.body.horarios).toEqual([]);
    const r = await agendar(novoAgendamento({ servicoId: c.servicos.peEMao.id, data: domingo, hora: '09:00' }));
    expect(r.status).toBe(422);
  });

  it('CT-02: serviço que terminaria após 19:00 não é oferecido nem aceito', async () => {
    const d = await disponibilidade({ servicoId: c.servicos.peEMao.id, data: segunda });
    expect(d.body.horarios.at(-1)).toBe('18:00');
    expect(d.body.horarios).not.toContain('18:30');
    const r = await agendar(novoAgendamento({ servicoId: c.servicos.peEMao.id, data: segunda, hora: '18:30' }));
    expect(r.status).toBe(422);
  });

  it('CT-02b: horário antes da abertura é recusado', async () => {
    const r = await agendar(novoAgendamento({ servicoId: c.servicos.peEMao.id, data: segunda, hora: '08:00' }));
    expect(r.status).toBe(422);
  });

  it('CT-03: feriado cadastrado bloqueia o dia', async () => {
    await prisma.feriado.create({ data: { data: terca, descricao: 'Feriado de teste' } });
    const d = await disponibilidade({ servicoId: c.servicos.peEMao.id, data: terca });
    expect(d.body.horarios).toEqual([]);
    const r = await agendar(novoAgendamento({ servicoId: c.servicos.peEMao.id, data: terca, hora: '09:00' }));
    expect(r.status).toBe(422);
  });

  it('dia que já passou não oferece horários e a reserva é recusada', async () => {
    const passado = somarDias(segunda, -14);
    const d = await disponibilidade({ servicoId: c.servicos.peEMao.id, data: passado });
    expect(d.body.horarios).toEqual([]);
    const r = await agendar(novoAgendamento({ servicoId: c.servicos.peEMao.id, data: passado, hora: '09:00' }));
    expect(r.status).toBe(422);
  });
});

describe('Conflitos de agenda (RF04, RNF04)', () => {
  it('CT-04: almoço da profissional não aparece como disponível', async () => {
    const d = await disponibilidade({ servicoId: c.servicos.peEMao.id, data: segunda, profissionalId: c.profissionais.ana.id });
    expect(d.body.horarios).toContain('11:00');
    expect(d.body.horarios).not.toContain('11:30');
    expect(d.body.horarios).not.toContain('12:00');
    expect(d.body.horarios).not.toContain('12:30');
    expect(d.body.horarios).toContain('13:00');
    const r = await agendar(
      novoAgendamento({ servicoId: c.servicos.peEMao.id, data: segunda, hora: '12:00', profissionalId: c.profissionais.ana.id }),
    );
    expect(r.status).toBe(409);
  });

  it('CT-05: segundo agendamento sobreposto para a mesma profissional é recusado com 409', async () => {
    const ana = c.profissionais.ana.id;
    const primeiro = await agendar(novoAgendamento({ servicoId: c.servicos.peEMao.id, data: segunda, hora: '09:00', profissionalId: ana }));
    expect(primeiro.status).toBe(201);
    const sobreposto = await agendar(
      novoAgendamento({ servicoId: c.servicos.esmaltacao.id, data: segunda, hora: '09:30', profissionalId: ana }),
    );
    expect(sobreposto.status).toBe(409);
    const encostado = await agendar(
      novoAgendamento({ servicoId: c.servicos.esmaltacao.id, data: segunda, hora: '10:00', profissionalId: ana }),
    );
    expect(encostado.status).toBe(201);
  });

  it('bloqueio pontual do salão remove os horários do período', async () => {
    await prisma.bloqueio.create({
      data: {
        profissionalId: null,
        inicio: new Date(`${segunda}T17:00:00.000Z`), // 14:00 local
        fim: new Date(`${segunda}T19:00:00.000Z`), // 16:00 local
        motivo: 'Treinamento',
      },
    });
    const d = await disponibilidade({ servicoId: c.servicos.esmaltacao.id, data: segunda });
    expect(d.body.horarios).toContain('13:30');
    expect(d.body.horarios).not.toContain('14:00');
    expect(d.body.horarios).not.toContain('15:30');
    expect(d.body.horarios).toContain('16:00');
  });

  it('CT-06: reservas simultâneas para o mesmo horário — só uma é criada', async () => {
    const ana = c.profissionais.ana.id;
    const respostas = await Promise.all(
      Array.from({ length: 5 }, () =>
        agendar(novoAgendamento({ servicoId: c.servicos.peEMao.id, data: segunda, hora: '15:00', profissionalId: ana })),
      ),
    );
    const status = respostas.map((r) => r.status).sort();
    expect(status).toEqual([201, 409, 409, 409, 409]);
    expect(await prisma.agendamento.count({ where: { profissionalId: ana } })).toBe(1);
  });

  it('CT-06b: a trava do banco protege mesmo sem a checagem prévia do serviço', async () => {
    const inicio = new Date(`${segunda}T19:00:00.000Z`); // 16:00 local
    const dados = (n: number) => ({
      profissionalId: c.profissionais.ana.id,
      servicoId: c.servicos.peEMao.id,
      cliente: { nome: `Cliente Concorrente ${n}`, whatsapp: `558390000${String(9000 + n)}` },
      inicio,
      fim: new Date(inicio.getTime() + 60 * 60_000),
      valorFinal: c.servicos.peEMao.valor,
      percentualComissao: new Prisma.Decimal(40),
      comissaoProf: new Prisma.Decimal('22.00'),
      notificacoes: [],
    });
    const resultados = await Promise.all([1, 2, 3, 4].map((n) => agendamentosRepository.reservarComTrava(dados(n))));
    expect(resultados.filter(Boolean)).toHaveLength(1);
  });
});

describe('RN04 — atribuição de profissional', () => {
  it('CT-07: sem preferência vai para a primeira livre que presta o serviço, na ordem', async () => {
    const corpo = () => novoAgendamento({ servicoId: c.servicos.peEMao.id, data: segunda, hora: '10:00', profissionalId: null });
    const r1 = await agendar(corpo());
    const r2 = await agendar(corpo());
    const r3 = await agendar(corpo());
    expect(r1.body.profissional.nome).toBe('Ana');
    expect(r2.body.profissional.nome).toBe('Beatriz');
    expect(r3.status).toBe(409); // Juliana não faz Pé e Mão
  });

  it('CT-07b: a ordem de desempate vem do cadastro (campo ordem), não do nome', async () => {
    await prisma.profissional.update({ where: { id: c.profissionais.ana.id }, data: { ordem: 9 } });
    const r = await agendar(novoAgendamento({ servicoId: c.servicos.peEMao.id, data: segunda, hora: '10:00' }));
    expect(r.body.profissional.nome).toBe('Beatriz');
  });

  it('CT-08: com profissional escolhida, a busca fica restrita à grade dela', async () => {
    const beatriz = c.profissionais.beatriz.id;
    await agendar(novoAgendamento({ servicoId: c.servicos.peEMao.id, data: segunda, hora: '09:00', profissionalId: beatriz }));
    const daBeatriz = await disponibilidade({ servicoId: c.servicos.peEMao.id, data: segunda, profissionalId: beatriz });
    const qualquer = await disponibilidade({ servicoId: c.servicos.peEMao.id, data: segunda });
    expect(daBeatriz.body.horarios).not.toContain('09:00');
    expect(qualquer.body.horarios).toContain('09:00'); // Ana está livre
    // almoço diferente: Beatriz 12:30–13:30
    expect(daBeatriz.body.horarios).toContain('11:30');
    expect(daBeatriz.body.horarios).not.toContain('13:00');
    expect(daBeatriz.body.horarios).toContain('13:30');
  });

  it('profissional que não presta o serviço é recusada (422)', async () => {
    const r = await agendar(
      novoAgendamento({ servicoId: c.servicos.peEMao.id, data: segunda, hora: '09:00', profissionalId: c.profissionais.juliana.id }),
    );
    expect(r.status).toBe(422);
  });
});

describe('US01 — confirmação e dados do cliente', () => {
  it('CT-09 (API): a resposta traz os dados da tela de confirmação', async () => {
    const r = await agendar({
      ...novoAgendamento({ servicoId: c.servicos.peEMao.id, data: segunda, hora: '09:00' }),
      nome: 'Maria Teste',
    });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({
      data: segunda,
      hora: '09:00',
      horaFim: '10:00',
      servico: { nome: 'Pé e Mão', valor: '55.00' },
      profissional: { nome: 'Ana' },
      cliente: { nome: 'Maria Teste' },
    });
    expect(r.body.mensagemConfirmacao).toContain('Maria Teste');
  });

  it('L19: sem consentimento LGPD a reserva é recusada (400)', async () => {
    const r = await agendar({ ...novoAgendamento({ servicoId: c.servicos.peEMao.id, data: segunda, hora: '09:00' }), consentimento: false });
    expect(r.status).toBe(400);
    expect(r.body.erro).toMatch(/LGPD/);
  });

  it('WhatsApp inválido é recusado (400)', async () => {
    const r = await agendar({ ...novoAgendamento({ servicoId: c.servicos.peEMao.id, data: segunda, hora: '09:00' }), whatsapp: '1234' });
    expect(r.status).toBe(400);
  });

  it('o mesmo WhatsApp reaproveita o cadastro do cliente', async () => {
    const base = novoAgendamento({ servicoId: c.servicos.esmaltacao.id, data: segunda, hora: '09:00' });
    await agendar(base);
    await agendar({ ...base, hora: '14:00' });
    expect(await prisma.cliente.count()).toBe(1);
  });
});
