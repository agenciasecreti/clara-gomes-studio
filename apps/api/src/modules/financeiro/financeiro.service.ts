import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { dinheiro } from '../../http/formatar.js';
import { dataValida, horaLocal, limitesDoDia, somarDias } from '../../lib/tempo.js';
import { agendamentosService } from '../agendamentos/agendamentos.service.js';
import { financeiroRepository as repo } from './financeiro.repository.js';

const esquemaData = z.object({
  data: z.string({ required_error: 'Informe a data' }).refine(dataValida, 'Data no formato YYYY-MM-DD'),
});
const zero = () => new Prisma.Decimal(0);

export const financeiroService = {
  /**
   * Balanço do dia (US04, RN02). Agregação dos concluídos — sem tabela de fechamento (L06).
   * Caixa = total recebido − repasses; a comissão de cada atendimento foi congelada na reserva.
   */
  async balanco(consulta: unknown, usuario: { papel: string; profissionalId: string | null }) {
    const { data } = esquemaData.parse(consulta);
    const somenteProprio = usuario.papel !== 'ADMIN';
    if (somenteProprio && !usuario.profissionalId) {
      return { data, percentualComissao: dinheiro(env.PERCENTUAL_COMISSAO), totalRecebido: '0.00', caixaSalao: '0.00', totalRepasses: '0.00', repasses: [] };
    }
    const { inicio, fim } = limitesDoDia(data);
    const concluidos = await repo.concluidosNoPeriodo(inicio, fim, somenteProprio ? usuario.profissionalId! : undefined);

    type Item = { id: string; hora: string; cliente: { nome: string }; servico: { nome: string }; valor: string; comissao: string };
    const porProfissional = new Map<
      string,
      { profissional: { id: string; nome: string; funcao: string }; atendimentos: number; valor: Prisma.Decimal; itens: Item[] }
    >();
    let totalRecebido = zero();
    let totalRepasses = zero();
    for (const a of concluidos) {
      totalRecebido = totalRecebido.plus(a.valorFinal);
      totalRepasses = totalRepasses.plus(a.comissaoProf);
      const atual = porProfissional.get(a.profissionalId) ?? { profissional: a.profissional, atendimentos: 0, valor: zero(), itens: [] };
      atual.atendimentos += 1;
      atual.valor = atual.valor.plus(a.comissaoProf);
      atual.itens.push({
        id: a.id,
        hora: horaLocal(a.inicio),
        cliente: { nome: a.cliente.nome },
        servico: { nome: a.servico.nome },
        valor: dinheiro(a.valorFinal),
        comissao: dinheiro(a.comissaoProf),
      });
      porProfissional.set(a.profissionalId, atual);
    }

    return {
      data,
      percentualComissao: dinheiro(env.PERCENTUAL_COMISSAO),
      totalRecebido: dinheiro(totalRecebido),
      caixaSalao: dinheiro(totalRecebido.minus(totalRepasses)),
      totalRepasses: dinheiro(totalRepasses),
      repasses: [...porProfissional.values()]
        .sort((a, b) => b.valor.comparedTo(a.valor) || a.profissional.nome.localeCompare(b.profissional.nome))
        .map((r) => ({ profissional: r.profissional, atendimentos: r.atendimentos, valor: dinheiro(r.valor), itens: r.itens })),
    };
  },

  /** Relatórios básicos (RF07): faturamento do dia, serviços mais vendidos (30 dias) e horários ociosos. */
  async resumo(consulta: unknown) {
    const { data } = esquemaData.parse(consulta);
    const dia = limitesDoDia(data);
    const periodo = { inicio: limitesDoDia(somarDias(data, -29)).inicio, fim: dia.fim };

    const [concluidosDia, agrupados, ociosos] = await Promise.all([
      repo.concluidosNoPeriodo(dia.inicio, dia.fim),
      repo.servicosMaisVendidos(periodo.inicio, periodo.fim),
      agendamentosService.ociososDoDia(data),
    ]);
    const nomes = new Map((await repo.nomesDosServicos(agrupados.map((g) => g.servicoId))).map((s) => [s.id, s.nome]));

    const servicosMaisVendidos = agrupados
      .map((g) => ({
        servico: { id: g.servicoId, nome: nomes.get(g.servicoId) ?? '—' },
        quantidade: g._count._all,
        total: new Prisma.Decimal(g._sum.valorFinal ?? 0),
      }))
      .sort((a, b) => b.quantidade - a.quantidade || b.total.comparedTo(a.total))
      .slice(0, 5)
      .map((s) => ({ ...s, total: dinheiro(s.total) }));

    return {
      data,
      faturamentoDia: dinheiro(concluidosDia.reduce((soma, a) => soma.plus(a.valorFinal), zero())),
      servicosMaisVendidos,
      horariosOciosos: ociosos,
    };
  },
};
