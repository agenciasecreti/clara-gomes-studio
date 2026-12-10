/**
 * Seed de demonstração — SOMENTE DADOS FICTÍCIOS (LGPD — L19).
 * Recria o cenário do protótipo da Entrega 2 (Tela 4): Ana 3 × Pé e Mão (R$ 55) e Juliana 1 × Limpeza de Pele (R$ 65)
 * concluídos → Caixa (60%) R$ 138,00; repasses Ana R$ 66,00 e Juliana R$ 26,00.
 *
 * Atenção: APAGA os dados do banco apontado por DATABASE_URL antes de popular.
 */
import { Prisma, PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import 'dotenv/config';

const prisma = new PrismaClient();
const OFFSET = process.env.APP_UTC_OFFSET ?? '-03:00';
const PERCENTUAL = new Prisma.Decimal(process.env.PERCENTUAL_COMISSAO ?? 40);

const FERIADOS_NACIONAIS: [string, string][] = [
  ['2026-01-01', 'Confraternização Universal'],
  ['2026-04-03', 'Paixão de Cristo'],
  ['2026-04-21', 'Tiradentes'],
  ['2026-05-01', 'Dia do Trabalho'],
  ['2026-09-07', 'Independência do Brasil'],
  ['2026-10-12', 'Nossa Senhora Aparecida'],
  ['2026-11-02', 'Finados'],
  ['2026-11-15', 'Proclamação da República'],
  ['2026-11-20', 'Dia Nacional de Zumbi e da Consciência Negra'],
  ['2026-12-25', 'Natal'],
  ['2027-01-01', 'Confraternização Universal'],
  ['2027-03-26', 'Paixão de Cristo'],
  ['2027-04-21', 'Tiradentes'],
  ['2027-05-01', 'Dia do Trabalho'],
  ['2027-09-07', 'Independência do Brasil'],
  ['2027-10-12', 'Nossa Senhora Aparecida'],
  ['2027-11-02', 'Finados'],
  ['2027-11-15', 'Proclamação da República'],
  ['2027-11-20', 'Dia Nacional de Zumbi e da Consciência Negra'],
  ['2027-12-25', 'Natal'],
];

function instante(data: string, hora: string) {
  return new Date(`${data}T${hora}:00.000${OFFSET}`);
}

function hojeLocal() {
  const [, s, h, m] = /^([+-])(\d{2}):(\d{2})$/.exec(OFFSET)!;
  const deslocamento = (s === '-' ? -1 : 1) * (Number(h) * 60 + Number(m));
  return new Date(Date.now() + deslocamento * 60_000).toISOString().slice(0, 10);
}

/** Primeiro dia de funcionamento a partir de hoje (segunda a sábado, sem feriado). */
function diaDeDemonstracao() {
  const feriados = new Set(FERIADOS_NACIONAIS.map(([d]) => d));
  const d = new Date(`${hojeLocal()}T12:00:00.000Z`);
  while (d.getUTCDay() === 0 || feriados.has(d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.SEED_FORCAR !== 'true') {
    throw new Error('Seed bloqueado em produção. Defina SEED_FORCAR=true se tiver certeza.');
  }

  // Limpa na ordem das chaves estrangeiras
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

  await prisma.feriado.createMany({ data: FERIADOS_NACIONAIS.map(([data, descricao]) => ({ data, descricao })) });

  const s = async (nome: string, categoria: string, valor: number, duracaoMinutos: number) =>
    prisma.servico.create({ data: { nome, categoria, valor: valor.toFixed(2), duracaoMinutos } });
  const peEMao = await s('Pé e Mão', 'Unhas', 55, 60);
  const pe = await s('Pé', 'Unhas', 30, 30);
  const mao = await s('Mão', 'Unhas', 30, 30);
  const esmaltacao = await s('Esmaltação', 'Unhas', 35, 30);
  const corte = await s('Corte', 'Cabelo', 60, 60);
  const escova = await s('Escova', 'Cabelo', 45, 45);
  const limpezaPele = await s('Limpeza de Pele', 'Estética', 65, 60);
  const sobrancelha = await s('Design de Sobrancelha', 'Estética', 40, 30);

  const semana = (intervaloInicio: string, intervaloFim: string) =>
    [1, 2, 3, 4, 5, 6].map((diaSemana) => ({ diaSemana, horaInicio: '08:30', horaFim: '19:00', intervaloInicio, intervaloFim }));
  const p = async (nome: string, funcao: string, ordem: number, servicos: string[], almoco: [string, string]) =>
    prisma.profissional.create({
      data: {
        nome,
        funcao,
        ordem,
        servicos: { create: servicos.map((servicoId) => ({ servicoId })) },
        horarios: { create: semana(...almoco) },
      },
    });
  const servicosManicure = [peEMao.id, pe.id, mao.id, esmaltacao.id];
  const ana = await p('Ana', 'Manicure', 1, servicosManicure, ['12:00', '13:00']);
  const beatriz = await p('Beatriz', 'Manicure', 2, servicosManicure, ['12:30', '13:30']);
  const juliana = await p('Juliana', 'Esteticista', 3, [limpezaPele.id, sobrancelha.id], ['12:00', '13:00']);
  const clara = await p('Clara', 'Cabeleireira', 4, [corte.id, escova.id], ['13:00', '14:00']);
  await p('Clara Gomes', 'Manicure', 5, servicosManicure, ['12:00', '13:00']);
  await p('Gisele Gomes', 'Manicure', 6, servicosManicure, ['12:30', '13:30']);

  await prisma.usuario.create({
    data: { nome: 'Clara Gomes (Proprietária)', email: 'admin@exemplo.com', senhaHash: await bcrypt.hash('admin123', 10), papel: 'ADMIN' },
  });
  await prisma.usuario.create({
    data: { nome: 'Ana', email: 'ana@exemplo.com', senhaHash: await bcrypt.hash('prof123', 10), papel: 'PROFISSIONAL', profissionalId: ana.id },
  });

  // Clientes fictícios (números inexistentes)
  const nomes = ['Maria Silva', 'Luiza Dias', 'Carla Souza', 'Fernanda Lima', 'Patrícia Rocha', 'Renata Alves'];
  const clientes = await Promise.all(
    nomes.map((nome, i) =>
      prisma.cliente.create({ data: { nome, whatsapp: `55839990000${i}`, consentimentoWhatsapp: true } }),
    ),
  );

  const dia = diaDeDemonstracao();
  const agendar = async (
    clienteIdx: number,
    profissionalId: string,
    servico: { id: string; valor: Prisma.Decimal; duracaoMinutos: number },
    hora: string,
    status: 'PENDENTE' | 'CONCLUIDO',
  ) => {
    const inicio = instante(dia, hora);
    const comissaoProf = servico.valor.mul(PERCENTUAL).div(100).toDecimalPlaces(2);
    return prisma.agendamento.create({
      data: {
        clienteId: clientes[clienteIdx].id,
        profissionalId,
        servicoId: servico.id,
        inicio,
        fim: new Date(inicio.getTime() + servico.duracaoMinutos * 60_000),
        valorFinal: servico.valor,
        percentualComissao: PERCENTUAL,
        comissaoProf,
        status,
        concluidoEm: status === 'CONCLUIDO' ? new Date() : null,
      },
    });
  };

  // Concluídos (Tela 4 do protótipo)
  await agendar(2, ana.id, peEMao, '08:30', 'CONCLUIDO');
  await agendar(3, ana.id, peEMao, '10:00', 'CONCLUIDO');
  await agendar(4, ana.id, peEMao, '14:00', 'CONCLUIDO');
  await agendar(5, juliana.id, limpezaPele, '09:00', 'CONCLUIDO');
  // Pendentes (Tela 3 do protótipo)
  await agendar(0, beatriz.id, peEMao, '09:00', 'PENDENTE');
  await agendar(1, clara.id, corte, '10:00', 'PENDENTE');

  // Pedido de saque (L28): Ana acumulou 3 × 22,00 = 66,00 e pediu 30,00, ainda pendente
  await prisma.pedidoSaque.create({ data: { profissionalId: ana.id, valor: '30.00', observacao: 'Pix na chave cadastrada' } });

  console.info(`Seed concluído. Dia de demonstração: ${dia}`);
  console.info('Login ADMIN: admin@exemplo.com / admin123 · PROFISSIONAL: ana@exemplo.com / prof123');
  void escova;
  void sobrancelha;
  void esmaltacao;
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
