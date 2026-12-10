import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { diaDaSemana, hojeLocal, somarDias } from '../src/lib/tempo.js';

export { prisma };
export const app = criarApp();

/** Próxima data (a partir de `minimoDeDias` dias à frente) que cai no dia da semana pedido (1 = segunda). */
export function proximaData(diaSemanaDesejado: number, minimoDeDias = 7): string {
  let data = somarDias(hojeLocal(), minimoDeDias);
  while (diaDaSemana(data) !== diaSemanaDesejado) data = somarDias(data, 1);
  return data;
}

export async function limparBanco() {
  await prisma.pedidoSaque.deleteMany();
  await prisma.retirada.deleteMany();
  await prisma.notificacao.deleteMany();
  await prisma.agendamento.deleteMany();
  await prisma.cliente.deleteMany();
  await prisma.usuario.deleteMany();
  await prisma.bloqueio.deleteMany();
  await prisma.horarioTrabalho.deleteMany();
  await prisma.profissionalServico.deleteMany();
  await prisma.profissional.deleteMany();
  await prisma.servico.deleteMany();
  await prisma.feriado.deleteMany();
}

const semana = (intervaloInicio: string, intervaloFim: string) =>
  [1, 2, 3, 4, 5, 6].map((diaSemana) => ({ diaSemana, horaInicio: '08:30', horaFim: '19:00', intervaloInicio, intervaloFim }));

/**
 * Cenário fictício usado pelos testes de integração (mesmos nomes do protótipo da Entrega 2).
 * Ana (ordem 1) e Beatriz (ordem 2) fazem unhas; Juliana (ordem 3) faz estética.
 */
export async function criarCenario() {
  await limparBanco();
  const servico = (nome: string, categoria: string, valor: string, duracaoMinutos: number) =>
    prisma.servico.create({ data: { nome, categoria, valor: new Prisma.Decimal(valor), duracaoMinutos } });
  const peEMao = await servico('Pé e Mão', 'Unhas', '55.00', 60);
  const esmaltacao = await servico('Esmaltação', 'Unhas', '35.00', 30);
  const limpezaPele = await servico('Limpeza de Pele', 'Estética', '65.00', 60);

  const profissional = (nome: string, funcao: string, ordem: number, servicoIds: string[], almoco: [string, string]) =>
    prisma.profissional.create({
      data: {
        nome,
        funcao,
        ordem,
        servicos: { create: servicoIds.map((servicoId) => ({ servicoId })) },
        horarios: { create: semana(...almoco) },
      },
    });
  const ana = await profissional('Ana', 'Manicure', 1, [peEMao.id, esmaltacao.id], ['12:00', '13:00']);
  const beatriz = await profissional('Beatriz', 'Manicure', 2, [peEMao.id, esmaltacao.id], ['12:30', '13:30']);
  const juliana = await profissional('Juliana', 'Esteticista', 3, [limpezaPele.id], ['12:00', '13:00']);

  const senhaHash = await bcrypt.hash('senha-teste', 4);
  await prisma.usuario.create({ data: { nome: 'Admin Teste', email: 'admin@teste.local', senhaHash, papel: 'ADMIN' } });
  await prisma.usuario.create({
    data: { nome: 'Ana', email: 'ana@teste.local', senhaHash, papel: 'PROFISSIONAL', profissionalId: ana.id },
  });

  return { servicos: { peEMao, esmaltacao, limpezaPele }, profissionais: { ana, beatriz, juliana } };
}

export type Cenario = Awaited<ReturnType<typeof criarCenario>>;

export async function tokenDe(email: 'admin@teste.local' | 'ana@teste.local'): Promise<string> {
  const resposta = await request(app).post('/api/auth/login').send({ email, senha: 'senha-teste' });
  if (resposta.status !== 200) throw new Error(`Login de teste falhou: ${resposta.status}`);
  return resposta.body.token as string;
}

let sequencia = 0;
/** Corpo válido de agendamento público, com cliente fictício e WhatsApp inexistente. */
export function novoAgendamento(campos: {
  servicoId: string;
  data: string;
  hora: string;
  profissionalId?: string | null;
}) {
  sequencia += 1;
  return {
    profissionalId: null,
    nome: `Cliente Teste ${sequencia}`,
    whatsapp: `(83) 90000-${String(sequencia).padStart(4, '0')}`,
    consentimento: true,
    ...campos,
  };
}
