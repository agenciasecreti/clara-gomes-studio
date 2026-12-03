import { Prisma, type StatusAgendamento, type TipoNotificacao } from '@prisma/client';
import { STATUS_QUE_OCUPAM } from '../../domain/regras.js';
import { prisma } from '../../lib/prisma.js';

const incluirRelacoes = {
  cliente: true,
  servico: true,
  profissional: { select: { id: true, nome: true, funcao: true } },
} as const;

export interface DadosReserva {
  profissionalId: string;
  servicoId: string;
  cliente: { nome: string; whatsapp: string };
  inicio: Date;
  fim: Date;
  valorFinal: Prisma.Decimal;
  percentualComissao: Prisma.Decimal;
  comissaoProf: Prisma.Decimal;
  notificacoes: { tipo: TipoNotificacao; mensagem: string; agendarPara: Date }[];
}

export const agendamentosRepository = {
  async ehFeriado(data: string): Promise<boolean> {
    return Boolean(await prisma.feriado.findUnique({ where: { data } }));
  },

  buscarServicoAtivo(id: string) {
    return prisma.servico.findFirst({ where: { id, ativo: true } });
  },

  /** Profissionais ativos que prestam o serviço, com a jornada do dia (RN04, L02, L03). */
  profissionaisElegiveis(servicoId: string, diaSemana: number, profissionalId?: string) {
    return prisma.profissional.findMany({
      where: { ativo: true, servicos: { some: { servicoId } }, ...(profissionalId ? { id: profissionalId } : {}) },
      include: { horarios: { where: { diaSemana } } },
    });
  },

  /** Profissionais ativos com a jornada do dia (agenda e ociosidade). */
  profissionaisComJornada(diaSemana: number, profissionalId?: string) {
    return prisma.profissional.findMany({
      where: { ativo: true, ...(profissionalId ? { id: profissionalId } : {}) },
      include: { horarios: { where: { diaSemana } } },
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
    });
  },

  agendamentosQueOcupam(profissionalIds: string[], inicio: Date, fim: Date) {
    return prisma.agendamento.findMany({
      where: { profissionalId: { in: profissionalIds }, status: { in: STATUS_QUE_OCUPAM }, inicio: { lt: fim }, fim: { gt: inicio } },
      select: { profissionalId: true, inicio: true, fim: true },
    });
  },

  bloqueiosQueAfetam(profissionalIds: string[], inicio: Date, fim: Date) {
    return prisma.bloqueio.findMany({
      where: {
        inicio: { lt: fim },
        fim: { gt: inicio },
        OR: [{ profissionalId: null }, { profissionalId: { in: profissionalIds } }],
      },
      include: { profissional: { select: { id: true, nome: true } } },
    });
  },

  agendamentosDoPeriodo(inicio: Date, fim: Date, profissionalId?: string) {
    return prisma.agendamento.findMany({
      where: { inicio: { gte: inicio, lt: fim }, ...(profissionalId ? { profissionalId } : {}) },
      include: incluirRelacoes,
      orderBy: { inicio: 'asc' },
    });
  },

  buscarPorId(id: string) {
    return prisma.agendamento.findUnique({ where: { id }, include: incluirRelacoes });
  },

  /** Atualiza o status; cancelamento/falta também cancela as mensagens pendentes. */
  atualizarStatus(id: string, status: StatusAgendamento, concluidoEm: Date | null) {
    return prisma.$transaction(async (tx) => {
      if (status === 'CANCELADO' || status === 'NAO_COMPARECEU') {
        await tx.notificacao.updateMany({ where: { agendamentoId: id, status: 'PENDENTE' }, data: { status: 'CANCELADA' } });
      }
      return tx.agendamento.update({ where: { id }, data: { status, concluidoEm }, include: incluirRelacoes });
    });
  },

  /**
   * Reserva com proteção contra concorrência (RF04, RNF04 — lacuna L11).
   * 1. Trava a linha do profissional (SELECT ... FOR UPDATE): reservas do mesmo profissional ficam em fila.
   * 2. Verifica sobreposição de intervalo com agendamentos ativos e bloqueios.
   * 3. Grava cliente, agendamento e mensagens na mesma transação.
   * Retorna null quando o horário já foi ocupado.
   */
  reservarComTrava(d: DadosReserva) {
    return prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT id FROM profissionais WHERE id = ${d.profissionalId} FOR UPDATE`;

        const conflito = await tx.agendamento.findFirst({
          where: {
            profissionalId: d.profissionalId,
            status: { in: STATUS_QUE_OCUPAM },
            inicio: { lt: d.fim },
            fim: { gt: d.inicio },
          },
          select: { id: true },
        });
        if (conflito) return null;

        const bloqueio = await tx.bloqueio.findFirst({
          where: {
            inicio: { lt: d.fim },
            fim: { gt: d.inicio },
            OR: [{ profissionalId: null }, { profissionalId: d.profissionalId }],
          },
          select: { id: true },
        });
        if (bloqueio) return null;

        const cliente = await tx.cliente.upsert({
          where: { whatsapp: d.cliente.whatsapp },
          create: { nome: d.cliente.nome, whatsapp: d.cliente.whatsapp, consentimentoWhatsapp: true },
          update: { nome: d.cliente.nome, consentimentoWhatsapp: true },
        });

        const agendamento = await tx.agendamento.create({
          data: {
            clienteId: cliente.id,
            profissionalId: d.profissionalId,
            servicoId: d.servicoId,
            inicio: d.inicio,
            fim: d.fim,
            valorFinal: d.valorFinal,
            percentualComissao: d.percentualComissao,
            comissaoProf: d.comissaoProf,
          },
          include: incluirRelacoes,
        });

        if (d.notificacoes.length > 0) {
          await tx.notificacao.createMany({
            data: d.notificacoes.map((n) => ({ ...n, agendamentoId: agendamento.id })),
          });
        }
        return agendamento;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, maxWait: 10_000, timeout: 15_000 },
    );
  },
};
