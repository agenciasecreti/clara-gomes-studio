import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { agendamentosService } from '../../src/modules/agendamentos/agendamentos.service.js';
import { MAX_TENTATIVAS, processarFila } from '../../src/modules/notificacoes/notificacoes.service.js';
import type { ProvedorMensagens } from '../../src/modules/notificacoes/provedores/provedor.js';
import { app, type Cenario, criarCenario, novoAgendamento, prisma, proximaData } from '../helpers.js';

let c: Cenario;
const segunda = proximaData(1);

const provedorQueFalha = (): ProvedorMensagens & { enviar: ReturnType<typeof vi.fn> } => ({
  nome: 'falha',
  enviar: vi.fn().mockRejectedValue(new Error('Provedor indisponível')),
});
const provedorOk = (): ProvedorMensagens & { enviar: ReturnType<typeof vi.fn> } => ({
  nome: 'ok',
  enviar: vi.fn().mockResolvedValue({ idMensagem: 'msg-teste' }),
});

async function reservar(hora = '09:00') {
  const r = await request(app)
    .post('/api/publico/agendamentos')
    .send({ ...novoAgendamento({ servicoId: c.servicos.peEMao.id, data: segunda, hora, profissionalId: c.profissionais.ana.id }), nome: 'Maria Teste' });
  expect(r.status).toBe(201);
  return r.body as { id: string; inicio: string };
}

beforeEach(async () => {
  c = await criarCenario();
});
afterAll(async () => {
  await prisma.$disconnect();
});

describe('RN03 / US03 — mensagens do agendamento', () => {
  it('CT-15: com mais de 24h de antecedência, cria confirmação imediata e lembrete 24h antes', async () => {
    const antes = Date.now();
    const { id, inicio } = await reservar('09:00');
    const notificacoes = await prisma.notificacao.findMany({ where: { agendamentoId: id }, orderBy: { agendarPara: 'asc' } });
    expect(notificacoes.map((n) => n.tipo)).toEqual(['CONFIRMACAO', 'LEMBRETE_24H']);

    const [confirmacao, lembrete] = notificacoes;
    expect(confirmacao.agendarPara.getTime()).toBeGreaterThanOrEqual(antes - 1000);
    expect(lembrete.agendarPara.getTime()).toBe(new Date(inicio).getTime() - 24 * 60 * 60_000);
    const [, mes, dia] = segunda.split('-');
    for (const parte of ['Maria Teste', 'Pé e Mão', `${dia}/${mes}`, '09:00', 'Ana']) expect(lembrete.mensagem).toContain(parte);
  });

  it('com menos de 24h de antecedência, só a confirmação é criada', async () => {
    const inicio = new Date(`${segunda}T12:00:00.000Z`); // 09:00 local
    const agora = new Date(inicio.getTime() - 2 * 60 * 60_000);
    const r = await agendamentosService.criar(
      novoAgendamento({ servicoId: c.servicos.peEMao.id, data: segunda, hora: '09:00', profissionalId: c.profissionais.ana.id }),
      agora,
    );
    const tipos = (await prisma.notificacao.findMany({ where: { agendamentoId: r.id } })).map((n) => n.tipo);
    expect(tipos).toEqual(['CONFIRMACAO']);
  });
});

describe('L09 — fila de envio com reprocessamento', () => {
  it('envia as mensagens vencidas e guarda o id do provedor', async () => {
    const { id } = await reservar();
    const provedor = provedorOk();
    const resumo = await processarFila(provedor, new Date());
    expect(resumo.enviadas).toBe(1); // só a confirmação está vencida
    const confirmacao = await prisma.notificacao.findFirstOrThrow({ where: { agendamentoId: id, tipo: 'CONFIRMACAO' } });
    expect(confirmacao).toMatchObject({ status: 'ENVIADA', idMensagemProvedor: 'msg-teste' });
    expect(provedor.enviar.mock.calls[0][0].parametros).toEqual(['Maria Teste', 'Pé e Mão', expect.any(String), '09:00', 'Ana']);
  });

  it('CT-16: falha no provedor é reprocessada com espera crescente até o limite de tentativas', async () => {
    const { id } = await reservar();
    const provedor = provedorQueFalha();
    let agora = new Date();
    for (let tentativa = 1; tentativa <= MAX_TENTATIVAS; tentativa += 1) {
      await processarFila(provedor, agora);
      const n = await prisma.notificacao.findFirstOrThrow({ where: { agendamentoId: id, tipo: 'CONFIRMACAO' } });
      expect(n.tentativas).toBe(tentativa);
      if (tentativa < MAX_TENTATIVAS) {
        expect(n.status).toBe('PENDENTE');
        expect(n.agendarPara.getTime()).toBe(agora.getTime() + tentativa * 5 * 60_000);
        // antes da hora reagendada, não tenta de novo
        await processarFila(provedor, new Date(n.agendarPara.getTime() - 1000));
        expect(provedor.enviar).toHaveBeenCalledTimes(tentativa);
        agora = n.agendarPara;
      } else {
        expect(n.status).toBe('FALHOU');
        expect(n.erro).toBe('Provedor indisponível');
      }
    }
    await processarFila(provedor, new Date(agora.getTime() + 60 * 60_000));
    expect(provedor.enviar).toHaveBeenCalledTimes(MAX_TENTATIVAS); // depois de FALHOU, não tenta mais
  });

  it('não envia mensagens de agendamento cancelado', async () => {
    const { id } = await reservar();
    await prisma.agendamento.update({ where: { id }, data: { status: 'CANCELADO' } });
    const provedor = provedorOk();
    const resumo = await processarFila(provedor, new Date());
    expect(provedor.enviar).not.toHaveBeenCalled();
    expect(resumo.canceladas).toBe(1);
  });

  it('não envia lembrete de horário que já passou', async () => {
    const { id, inicio } = await reservar();
    const provedor = provedorOk();
    const depoisDoHorario = new Date(new Date(inicio).getTime() + 60_000);
    await processarFila(provedor, depoisDoHorario);
    const lembrete = await prisma.notificacao.findFirstOrThrow({ where: { agendamentoId: id, tipo: 'LEMBRETE_24H' } });
    expect(lembrete.status).toBe('CANCELADA');
  });
});
