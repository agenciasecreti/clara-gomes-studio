import { prisma } from '../../lib/prisma.js';

export const notificacoesRepository = {
  pendentesVencidas(agora: Date, limite: number) {
    return prisma.notificacao.findMany({
      where: { status: 'PENDENTE', agendarPara: { lte: agora } },
      include: {
        agendamento: {
          include: { cliente: true, servico: { select: { nome: true } }, profissional: { select: { nome: true } } },
        },
      },
      orderBy: { agendarPara: 'asc' },
      take: limite,
    });
  },
  marcarEnviada(id: string, idMensagemProvedor: string, quando: Date) {
    return prisma.notificacao.update({
      where: { id },
      data: { status: 'ENVIADA', enviadaEm: quando, idMensagemProvedor, erro: null },
    });
  },
  reagendar(id: string, tentativas: number, erro: string, agendarPara: Date) {
    return prisma.notificacao.update({ where: { id }, data: { tentativas, erro, agendarPara } });
  },
  marcarFalha(id: string, tentativas: number, erro: string) {
    return prisma.notificacao.update({ where: { id }, data: { status: 'FALHOU', tentativas, erro } });
  },
  cancelar(id: string) {
    return prisma.notificacao.update({ where: { id }, data: { status: 'CANCELADA' } });
  },
};
