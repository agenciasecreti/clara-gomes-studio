import { Prisma, type StatusAgendamento, type TipoNotificacao } from '@prisma/client';
import { z } from 'zod';
import { env } from '../../config/env.js';
import {
  calcularDivisao,
  dentroDoHorarioDeFuncionamento,
  ehDiaDeFuncionamento,
  horariosLivres,
  type Intervalo,
  intervaloDeAlmoco,
  montarMensagem,
  normalizarWhatsapp,
  ordenarCandidatos,
  periodosOciosos,
  podeMudarStatus,
} from '../../domain/regras.js';
import { dinheiro } from '../../http/formatar.js';
import { erros } from '../../http/erros.js';
import {
  dataCurta,
  dataValida,
  diaDaSemana,
  hojeLocal,
  horaLocal,
  horaValida,
  limitesDoDia,
  minutosLocais,
  paraHora,
  paraInstante,
  paraMinutos,
} from '../../lib/tempo.js';
import { agendamentosRepository as repo } from './agendamentos.repository.js';

const UM_DIA_MS = 86_400_000;
const data = z.string({ required_error: 'Informe a data' }).refine(dataValida, 'Data no formato YYYY-MM-DD');

const esquemaDisponibilidade = z.object({
  servicoId: z.string({ required_error: 'Informe o serviço' }).uuid('Serviço inválido'),
  data,
  profissionalId: z.string().uuid('Profissional inválido').optional(),
});

const esquemaNovoAgendamento = z.object({
  servicoId: z.string({ required_error: 'Informe o serviço' }).uuid('Serviço inválido'),
  profissionalId: z.string().uuid('Profissional inválido').nullish(),
  data,
  hora: z.string({ required_error: 'Informe o horário' }).refine(horaValida, 'Hora no formato HH:mm'),
  nome: z.string({ required_error: 'Informe seu nome' }).trim().min(2, 'Informe seu nome').max(120),
  whatsapp: z.string({ required_error: 'Informe seu WhatsApp' }),
  consentimento: z.literal(true, {
    errorMap: () => ({ message: 'É preciso autorizar o uso do nome e do WhatsApp para agendar (LGPD)' }),
  }),
});

const esquemaStatus = z.object({
  status: z.enum(['CONFIRMADO', 'CONCLUIDO', 'CANCELADO', 'NAO_COMPARECEU'], {
    errorMap: () => ({ message: 'Status inválido' }),
  }),
});

const esquemaAgenda = z.object({ data, profissionalId: z.string().uuid('Profissional inválido').optional() });

type Agendamento = NonNullable<Awaited<ReturnType<typeof repo.buscarPorId>>>;

/** Converte um intervalo de instantes em minutos do dia (recortado em 0–1440). */
function emMinutosDoDia(inicio: Date, fim: Date, inicioDoDia: Date): Intervalo {
  const paraMin = (d: Date) => Math.min(1440, Math.max(0, Math.round((d.getTime() - inicioDoDia.getTime()) / 60_000)));
  return { inicio: paraMin(inicio), fim: paraMin(fim) };
}

/** Intervalos ocupados (agendamentos ativos + bloqueios) de cada profissional no dia. */
async function ocupacaoDoDia(profissionalIds: string[], dia: string): Promise<Map<string, Intervalo[]>> {
  const { inicio, fim } = limitesDoDia(dia);
  const ocupacao = new Map<string, Intervalo[]>(profissionalIds.map((id) => [id, []]));
  if (profissionalIds.length === 0) return ocupacao;

  const [agendamentos, bloqueios] = await Promise.all([
    repo.agendamentosQueOcupam(profissionalIds, inicio, fim),
    repo.bloqueiosQueAfetam(profissionalIds, inicio, fim),
  ]);
  for (const a of agendamentos) ocupacao.get(a.profissionalId)?.push(emMinutosDoDia(a.inicio, a.fim, inicio));
  for (const b of bloqueios) {
    const intervalo = emMinutosDoDia(b.inicio, b.fim, inicio);
    const alvos = b.profissionalId ? [b.profissionalId] : profissionalIds; // nulo = salão inteiro
    for (const id of alvos) ocupacao.get(id)?.push(intervalo);
  }
  return ocupacao;
}

/** Horários livres por profissional elegível, já na ordem da RN04. */
async function livresPorProfissional(
  servico: { id: string; duracaoMinutos: number },
  dia: string,
  profissionalId: string | undefined,
  agora: Date,
) {
  if (!ehDiaDeFuncionamento(diaDaSemana(dia), await repo.ehFeriado(dia))) return [];
  const hoje = hojeLocal(agora);
  if (dia < hoje) return [];
  const naoAntesDe = dia === hoje ? minutosLocais(agora) + 1 : undefined;

  const elegiveis = ordenarCandidatos(await repo.profissionaisElegiveis(servico.id, diaDaSemana(dia), profissionalId)).filter(
    (p) => p.horarios.length > 0,
  );
  const ocupacao = await ocupacaoDoDia(
    elegiveis.map((p) => p.id),
    dia,
  );
  return elegiveis.map((p) => ({
    profissional: p,
    livres: horariosLivres({
      duracaoMinutos: servico.duracaoMinutos,
      jornada: p.horarios[0],
      ocupados: ocupacao.get(p.id) ?? [],
      naoAntesDe,
    }),
  }));
}

function serializarItemAgenda(a: Agendamento, mostrarContato: boolean) {
  return {
    tipo: 'AGENDAMENTO' as const,
    id: a.id,
    hora: horaLocal(a.inicio),
    horaFim: horaLocal(a.fim),
    status: a.status,
    cliente: { nome: a.cliente.nome, ...(mostrarContato ? { whatsapp: a.cliente.whatsapp } : {}) },
    servico: { nome: a.servico.nome, valor: dinheiro(a.valorFinal) },
    profissional: { id: a.profissional.id, nome: a.profissional.nome },
  };
}

export const agendamentosService = {
  /** GET /publico/disponibilidade — RN01, RN04, L15. Sem profissional = "Qualquer". */
  async disponibilidade(consulta: unknown, agora: Date = new Date()) {
    const q = esquemaDisponibilidade.parse(consulta);
    const servico = await repo.buscarServicoAtivo(q.servicoId);
    if (!servico) throw erros.naoEncontrado('Serviço não encontrado');

    const porProfissional = await livresPorProfissional(servico, q.data, q.profissionalId, agora);
    const horarios = [...new Set(porProfissional.flatMap((p) => p.livres))].sort((a, b) => a - b).map(paraHora);
    return { data: q.data, horarios };
  },

  /** POST /publico/agendamentos — autoagendamento (RF01, US01). */
  async criar(dados: unknown, agora: Date = new Date()) {
    const d = esquemaNovoAgendamento.parse(dados);
    const whatsapp = normalizarWhatsapp(d.whatsapp);
    if (!whatsapp) throw erros.validacao('WhatsApp inválido. Informe DDD + número.');

    const servico = await repo.buscarServicoAtivo(d.servicoId);
    if (!servico) throw erros.naoEncontrado('Serviço não encontrado');

    // RN01 — dia e horário de funcionamento
    if (!ehDiaDeFuncionamento(diaDaSemana(d.data), await repo.ehFeriado(d.data))) {
      throw erros.regraDeNegocio('O estúdio não atende neste dia (domingos e feriados são fechados).');
    }
    const inicioMin = paraMinutos(d.hora);
    if (!dentroDoHorarioDeFuncionamento(inicioMin, inicioMin + servico.duracaoMinutos)) {
      throw erros.regraDeNegocio('Horário fora do funcionamento: segunda a sábado, das 08:30 às 19:00.');
    }
    const inicio = paraInstante(d.data, d.hora);
    if (inicio.getTime() <= agora.getTime()) throw erros.regraDeNegocio('Este horário já passou.');
    const fim = new Date(inicio.getTime() + servico.duracaoMinutos * 60_000);

    // RN04 — com preferência: só aquele profissional; sem preferência: primeiro livre na ordem
    const porProfissional = await livresPorProfissional(servico, d.data, d.profissionalId ?? undefined, agora);
    if (d.profissionalId && porProfissional.length === 0) {
      throw erros.regraDeNegocio('Este profissional não realiza o serviço escolhido neste dia.');
    }
    const candidatos = porProfissional.filter((p) => p.livres.includes(inicioMin)).map((p) => p.profissional);

    const percentual = new Prisma.Decimal(env.PERCENTUAL_COMISSAO);
    const { comissaoProf } = calcularDivisao(servico.valor, percentual);

    for (const profissional of candidatos) {
      const dadosMensagem = {
        cliente: d.nome,
        servico: servico.nome,
        profissional: profissional.nome,
        data: dataCurta(d.data),
        hora: d.hora,
      };
      const notificacoes: { tipo: TipoNotificacao; mensagem: string; agendarPara: Date }[] = [
        { tipo: 'CONFIRMACAO', mensagem: montarMensagem('CONFIRMACAO', dadosMensagem), agendarPara: agora },
      ];
      // RN03 — lembrete 24h antes (só se ainda houver essa antecedência)
      const momentoLembrete = new Date(inicio.getTime() - UM_DIA_MS);
      if (momentoLembrete.getTime() > agora.getTime()) {
        notificacoes.push({ tipo: 'LEMBRETE_24H', mensagem: montarMensagem('LEMBRETE_24H', dadosMensagem), agendarPara: momentoLembrete });
      }

      const agendamento = await repo.reservarComTrava({
        profissionalId: profissional.id,
        servicoId: servico.id,
        cliente: { nome: d.nome, whatsapp },
        inicio,
        fim,
        valorFinal: servico.valor,
        percentualComissao: percentual,
        comissaoProf,
        notificacoes,
      });

      if (agendamento) {
        return {
          id: agendamento.id,
          inicio: agendamento.inicio.toISOString(),
          data: d.data,
          hora: d.hora,
          horaFim: horaLocal(agendamento.fim),
          servico: { nome: servico.nome, valor: dinheiro(agendamento.valorFinal) },
          profissional: { nome: profissional.nome },
          cliente: { nome: agendamento.cliente.nome },
          mensagemConfirmacao: notificacoes[0].mensagem,
        };
      }
      // Ocupado por outra reserva no meio do caminho: tenta o próximo profissional (RN04)
    }
    throw erros.conflito('Este horário não está mais disponível. Escolha outro horário.');
  },

  /** Períodos ociosos por profissional no dia (US02, RF07). */
  async ociososDoDia(dia: string, profissionalId?: string) {
    if (!ehDiaDeFuncionamento(diaDaSemana(dia), await repo.ehFeriado(dia))) return [];
    const profissionais = (await repo.profissionaisComJornada(diaDaSemana(dia), profissionalId)).filter(
      (p) => p.horarios.length > 0,
    );
    const ocupacao = await ocupacaoDoDia(
      profissionais.map((p) => p.id),
      dia,
    );
    return profissionais.map((p) => {
      const { intervalos, minutosLivres } = periodosOciosos(p.horarios[0], ocupacao.get(p.id) ?? []);
      return {
        profissional: { id: p.id, nome: p.nome },
        minutosLivres,
        intervalos: intervalos.map((i) => ({ inicio: paraHora(i.inicio), fim: paraHora(i.fim) })),
      };
    });
  },

  /** GET /agenda — agenda do dia (US02). Profissional só enxerga a própria. */
  async agenda(consulta: unknown, usuario: { papel: string; profissionalId: string | null }) {
    const q = esquemaAgenda.parse(consulta);
    const ehAdmin = usuario.papel === 'ADMIN';
    const profissionalId = ehAdmin ? q.profissionalId : (usuario.profissionalId ?? undefined);
    if (!ehAdmin && !profissionalId) return { data: q.data, itens: [], ociosos: [] };

    const { inicio, fim } = limitesDoDia(q.data);
    const funciona = ehDiaDeFuncionamento(diaDaSemana(q.data), await repo.ehFeriado(q.data));
    const [agendamentos, profissionais] = await Promise.all([
      repo.agendamentosDoPeriodo(inicio, fim, profissionalId),
      funciona ? repo.profissionaisComJornada(diaDaSemana(q.data), profissionalId) : Promise.resolve([]),
    ]);
    const idsComJornada = profissionais.filter((p) => p.horarios.length > 0).map((p) => p.id);
    const bloqueios = await repo.bloqueiosQueAfetam(profissionalId ? [profissionalId] : idsComJornada, inicio, fim);

    const itens = [
      ...agendamentos.map((a) => serializarItemAgenda(a, ehAdmin)),
      ...bloqueios.map((b) => ({
        tipo: 'BLOQUEIO' as const,
        id: b.id,
        hora: horaLocal(b.inicio),
        horaFim: horaLocal(b.fim),
        motivo: b.motivo,
        profissional: b.profissional,
      })),
      ...profissionais.flatMap((p) => {
        const jornada = p.horarios[0];
        if (!jornada || !intervaloDeAlmoco(jornada)) return [];
        return [
          {
            tipo: 'BLOQUEIO' as const,
            id: `almoco-${p.id}`,
            hora: jornada.intervaloInicio!,
            horaFim: jornada.intervaloFim!,
            motivo: 'Almoço',
            profissional: { id: p.id, nome: p.nome },
          },
        ];
      }),
    ].sort((a, b) => a.hora.localeCompare(b.hora) || (a.profissional?.nome ?? '').localeCompare(b.profissional?.nome ?? ''));

    return { data: q.data, itens, ociosos: await this.ociososDoDia(q.data, profissionalId) };
  },

  /** PATCH /agendamentos/:id/status — L05. CONCLUIDO = pago (US04). */
  async alterarStatus(id: string, dados: unknown) {
    const { status } = esquemaStatus.parse(dados);
    const atual = await repo.buscarPorId(id);
    if (!atual) throw erros.naoEncontrado('Agendamento não encontrado');
    if (!podeMudarStatus(atual.status, status as StatusAgendamento)) {
      throw erros.regraDeNegocio(`Não é possível mudar o status de ${atual.status} para ${status}.`);
    }
    const atualizado = await repo.atualizarStatus(id, status as StatusAgendamento, status === 'CONCLUIDO' ? new Date() : null);
    return serializarItemAgenda(atualizado, true);
  },
};

