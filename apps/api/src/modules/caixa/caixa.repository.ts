import { Prisma, type FormaPagamento, type StatusSaque } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';

type Cliente = Prisma.TransactionClient | typeof prisma;

const zero = () => new Prisma.Decimal(0);

export interface Totais {
  creditos: Prisma.Decimal;
  pagos: Prisma.Decimal;
  emAberto: Prisma.Decimal;
}

const incluirSaque = {
  profissional: { select: { id: true, nome: true, funcao: true } },
  decididoPor: { select: { id: true, nome: true } },
} as const;

/** Créditos (comissões dos concluídos) e saques agrupados por status (L28 — agregação, como L06). */
async function totaisDe(db: Cliente, profissionalId: string): Promise<Totais> {
  const [creditos, saques] = await Promise.all([
    db.agendamento.aggregate({ where: { profissionalId, status: 'CONCLUIDO' }, _sum: { comissaoProf: true } }),
    db.saque.groupBy({ by: ['status'], where: { profissionalId, status: { in: ['PAGO', 'SOLICITADO'] } }, _sum: { valor: true } }),
  ]);
  const soma = (status: StatusSaque) => new Prisma.Decimal(saques.find((s) => s.status === status)?._sum.valor ?? 0);
  return { creditos: new Prisma.Decimal(creditos._sum.comissaoProf ?? 0), pagos: soma('PAGO'), emAberto: soma('SOLICITADO') };
}

export const caixaRepository = {
  buscarProfissional(id: string) {
    return prisma.profissional.findUnique({ where: { id }, select: { id: true, nome: true, funcao: true, ativo: true } });
  },

  totais(profissionalId: string) {
    return totaisDe(prisma, profissionalId);
  },

  /** Totais de todos os profissionais de uma vez (lista da administradora). */
  async totaisDeTodos() {
    const [profissionais, creditos, saques] = await Promise.all([
      prisma.profissional.findMany({ select: { id: true, nome: true, funcao: true, ativo: true }, orderBy: [{ ordem: 'asc' }, { nome: 'asc' }] }),
      prisma.agendamento.groupBy({ by: ['profissionalId'], where: { status: 'CONCLUIDO' }, _sum: { comissaoProf: true } }),
      prisma.saque.groupBy({ by: ['profissionalId', 'status'], where: { status: { in: ['PAGO', 'SOLICITADO'] } }, _sum: { valor: true } }),
    ]);
    return profissionais.map((profissional) => {
      const soma = (status: StatusSaque) =>
        new Prisma.Decimal(saques.find((s) => s.profissionalId === profissional.id && s.status === status)?._sum.valor ?? 0);
      const totais: Totais = {
        creditos: new Prisma.Decimal(creditos.find((c) => c.profissionalId === profissional.id)?._sum.comissaoProf ?? zero()),
        pagos: soma('PAGO'),
        emAberto: soma('SOLICITADO'),
      };
      return { profissional, totais };
    });
  },

  /** Últimos atendimentos concluídos (créditos do extrato). */
  creditosRecentes(profissionalId: string, limite: number) {
    return prisma.agendamento.findMany({
      where: { profissionalId, status: 'CONCLUIDO' },
      select: { id: true, inicio: true, concluidoEm: true, valorFinal: true, comissaoProf: true, servico: { select: { nome: true } } },
      orderBy: { inicio: 'desc' },
      take: limite,
    });
  },

  saquesRecentes(profissionalId: string, limite: number) {
    return prisma.saque.findMany({ where: { profissionalId }, include: incluirSaque, orderBy: { solicitadoEm: 'desc' }, take: limite });
  },

  saquesPendentes() {
    return prisma.saque.findMany({ where: { status: 'SOLICITADO' }, include: incluirSaque, orderBy: { solicitadoEm: 'asc' } });
  },

  buscarSaque(id: string) {
    return prisma.saque.findUnique({ where: { id }, include: incluirSaque });
  },

  /**
   * Cria um saque com proteção contra concorrência (L28, mesmo padrão do L11):
   * trava a linha do profissional, recalcula o disponível e só grava se couber.
   * `valor` nulo = todo o disponível (repasse do período). Retorna null se não houver saldo suficiente.
   */
  criarComTrava(d: {
    profissionalId: string;
    valor: Prisma.Decimal | null;
    status: 'SOLICITADO' | 'PAGO';
    forma?: FormaPagamento;
    observacao?: string;
    decididoPorId?: string;
  }) {
    return prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT id FROM profissionais WHERE id = ${d.profissionalId} FOR UPDATE`;
        const t = await totaisDe(tx, d.profissionalId);
        const disponivel = t.creditos.minus(t.pagos).minus(t.emAberto);
        const valor = d.valor ?? disponivel;
        if (valor.lte(0) || valor.gt(disponivel)) return null;
        const agora = new Date();
        return tx.saque.create({
          data: {
            profissionalId: d.profissionalId,
            valor,
            status: d.status,
            forma: d.forma ?? null,
            observacao: d.observacao ?? null,
            ...(d.status === 'PAGO' ? { decididoEm: agora, decididoPorId: d.decididoPorId ?? null } : {}),
          },
          include: incluirSaque,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, maxWait: 10_000, timeout: 15_000 },
    );
  },

  /** Muda o status só se o saque ainda estiver SOLICITADO (evita decidir duas vezes). Retorna false se já mudou. */
  async decidir(
    id: string,
    dados: { status: 'PAGO' | 'RECUSADO' | 'CANCELADO'; forma?: FormaPagamento; observacao?: string; decididoPorId: string },
  ) {
    const r = await prisma.saque.updateMany({
      where: { id, status: 'SOLICITADO' },
      data: {
        status: dados.status,
        decididoEm: new Date(),
        decididoPorId: dados.decididoPorId,
        ...(dados.forma ? { forma: dados.forma } : {}),
        ...(dados.observacao !== undefined ? { observacao: dados.observacao } : {}),
      },
    });
    return r.count === 1;
  },
};
