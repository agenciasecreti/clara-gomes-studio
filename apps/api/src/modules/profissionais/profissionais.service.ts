import { z } from 'zod';
import { HORARIO_ABERTURA, HORARIO_FECHAMENTO } from '../../domain/regras.js';
import { erros } from '../../http/erros.js';
import { horaValida, paraMinutos } from '../../lib/tempo.js';
import { profissionaisRepository } from './profissionais.repository.js';

const hora = z.string().refine(horaValida, 'Hora no formato HH:mm');

const esquemaHorario = z
  .object({
    diaSemana: z.number().int().min(1, 'Dia 1 (segunda) a 6 (sábado)').max(6, 'Dia 1 (segunda) a 6 (sábado) — RN01'),
    horaInicio: hora,
    horaFim: hora,
    intervaloInicio: hora.nullish(),
    intervaloFim: hora.nullish(),
  })
  .superRefine((h, ctx) => {
    const ini = paraMinutos(h.horaInicio);
    const fim = paraMinutos(h.horaFim);
    if (ini >= fim) ctx.addIssue({ code: 'custom', message: 'Início deve ser antes do fim', path: ['horaFim'] });
    if (ini < paraMinutos(HORARIO_ABERTURA) || fim > paraMinutos(HORARIO_FECHAMENTO)) {
      ctx.addIssue({ code: 'custom', message: 'Jornada fora do horário de funcionamento (08:30–19:00, RN01)', path: ['horaInicio'] });
    }
    if (Boolean(h.intervaloInicio) !== Boolean(h.intervaloFim)) {
      ctx.addIssue({ code: 'custom', message: 'Informe início e fim do intervalo', path: ['intervaloFim'] });
    } else if (h.intervaloInicio && h.intervaloFim) {
      const ii = paraMinutos(h.intervaloInicio);
      const fi = paraMinutos(h.intervaloFim);
      if (ii >= fi || ii < ini || fi > fim) {
        ctx.addIssue({ code: 'custom', message: 'Intervalo precisa estar dentro da jornada', path: ['intervaloInicio'] });
      }
    }
  });

export const esquemaProfissional = z.object({
  nome: z.string().trim().min(2, 'Nome muito curto').max(120),
  funcao: z.string().trim().min(2, 'Informe a função').max(60),
  ordem: z.coerce.number().int().min(0).default(0),
  ativo: z.boolean().default(true),
  servicoIds: z.array(z.string().uuid()).default([]),
  horarios: z
    .array(esquemaHorario)
    .default([])
    .refine((l) => new Set(l.map((h) => h.diaSemana)).size === l.length, 'Dia da semana repetido'),
});

type ProfissionalComDetalhes = NonNullable<Awaited<ReturnType<typeof profissionaisRepository.buscarPorId>>>;

export function serializarProfissional(p: ProfissionalComDetalhes) {
  return {
    id: p.id,
    nome: p.nome,
    funcao: p.funcao,
    ordem: p.ordem,
    ativo: p.ativo,
    servicoIds: p.servicos.map((s) => s.servicoId),
    horarios: p.horarios.map((h) => ({
      diaSemana: h.diaSemana,
      horaInicio: h.horaInicio,
      horaFim: h.horaFim,
      intervaloInicio: h.intervaloInicio,
      intervaloFim: h.intervaloFim,
    })),
  };
}

async function validar(dados: unknown) {
  const d = esquemaProfissional.parse(dados);
  const ids = [...new Set(d.servicoIds)];
  if ((await profissionaisRepository.contarServicosExistentes(ids)) !== ids.length) {
    throw erros.validacao('Um ou mais serviços informados não existem');
  }
  return { ...d, servicoIds: ids };
}

export const profissionaisService = {
  async listarPorServico(servicoId: unknown) {
    const id = z.string().uuid('servicoId inválido').parse(servicoId);
    const lista = await profissionaisRepository.listarPorServico(id);
    return lista.map((p) => ({ id: p.id, nome: p.nome, funcao: p.funcao }));
  },

  async listarTodos() {
    return (await profissionaisRepository.listar()).map(serializarProfissional);
  },

  async criar(dados: unknown) {
    return serializarProfissional(await profissionaisRepository.criar(await validar(dados)));
  },

  async atualizar(id: string, dados: unknown) {
    if (!(await profissionaisRepository.buscarPorId(id))) throw erros.naoEncontrado('Profissional não encontrado');
    return serializarProfissional(await profissionaisRepository.atualizar(id, await validar(dados)));
  },

  async inativar(id: string) {
    if (!(await profissionaisRepository.buscarPorId(id))) throw erros.naoEncontrado('Profissional não encontrado');
    await profissionaisRepository.inativar(id);
  },
};
