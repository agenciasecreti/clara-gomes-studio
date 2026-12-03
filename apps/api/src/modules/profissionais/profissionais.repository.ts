import { prisma } from '../../lib/prisma.js';

const incluirDetalhes = {
  servicos: { select: { servicoId: true } },
  horarios: { orderBy: { diaSemana: 'asc' as const } },
};

export interface DadosProfissional {
  nome: string;
  funcao: string;
  ordem: number;
  ativo: boolean;
  servicoIds: string[];
  horarios: {
    diaSemana: number;
    horaInicio: string;
    horaFim: string;
    intervaloInicio?: string | null;
    intervaloFim?: string | null;
  }[];
}

export const profissionaisRepository = {
  listar() {
    return prisma.profissional.findMany({ include: incluirDetalhes, orderBy: [{ ordem: 'asc' }, { nome: 'asc' }] });
  },

  listarPorServico(servicoId: string) {
    return prisma.profissional.findMany({
      where: { ativo: true, servicos: { some: { servicoId } } },
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
    });
  },

  buscarPorId(id: string) {
    return prisma.profissional.findUnique({ where: { id }, include: incluirDetalhes });
  },

  criar(d: DadosProfissional) {
    return prisma.profissional.create({
      data: {
        nome: d.nome,
        funcao: d.funcao,
        ordem: d.ordem,
        ativo: d.ativo,
        servicos: { create: d.servicoIds.map((servicoId) => ({ servicoId })) },
        horarios: { create: d.horarios },
      },
      include: incluirDetalhes,
    });
  },

  /** Substitui vínculos e horários em uma única transação. */
  atualizar(id: string, d: DadosProfissional) {
    return prisma.$transaction(async (tx) => {
      await tx.profissionalServico.deleteMany({ where: { profissionalId: id } });
      await tx.horarioTrabalho.deleteMany({ where: { profissionalId: id } });
      return tx.profissional.update({
        where: { id },
        data: {
          nome: d.nome,
          funcao: d.funcao,
          ordem: d.ordem,
          ativo: d.ativo,
          servicos: { create: d.servicoIds.map((servicoId) => ({ servicoId })) },
          horarios: { create: d.horarios },
        },
        include: incluirDetalhes,
      });
    });
  },

  inativar(id: string) {
    return prisma.profissional.update({ where: { id }, data: { ativo: false } });
  },

  contarServicosExistentes(ids: string[]) {
    return prisma.servico.count({ where: { id: { in: ids } } });
  },
};
