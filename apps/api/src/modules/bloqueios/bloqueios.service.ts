import type { Bloqueio } from '@prisma/client';
import { z } from 'zod';
import { erros } from '../../http/erros.js';
import { dataValida, horaLocal, horaValida, limitesDoDia, paraInstante, paraMinutos, dataLocal } from '../../lib/tempo.js';
import { bloqueiosRepository } from './bloqueios.repository.js';

const esquemaBloqueio = z
  .object({
    profissionalId: z.string().uuid().nullable().default(null),
    data: z.string().refine(dataValida, 'Data no formato YYYY-MM-DD'),
    horaInicio: z.string().refine(horaValida, 'Hora no formato HH:mm'),
    horaFim: z.string().refine(horaValida, 'Hora no formato HH:mm'),
    motivo: z.string().trim().min(2, 'Informe o motivo').max(120),
  })
  .refine((b) => paraMinutos(b.horaInicio) < paraMinutos(b.horaFim), { message: 'Início deve ser antes do fim', path: ['horaFim'] });

function serializar(b: Bloqueio & { profissional: { id: string; nome: string } | null }) {
  return {
    id: b.id,
    data: dataLocal(b.inicio),
    horaInicio: horaLocal(b.inicio),
    horaFim: horaLocal(b.fim),
    motivo: b.motivo,
    profissional: b.profissional,
  };
}

export const bloqueiosService = {
  async listar(data: unknown) {
    const d = z.string().refine(dataValida, 'Data no formato YYYY-MM-DD').parse(data);
    const { inicio, fim } = limitesDoDia(d);
    return (await bloqueiosRepository.listarNoPeriodo(inicio, fim)).map(serializar);
  },

  async criar(dados: unknown) {
    const b = esquemaBloqueio.parse(dados);
    const criado = await bloqueiosRepository.criar({
      profissionalId: b.profissionalId,
      inicio: paraInstante(b.data, b.horaInicio),
      fim: paraInstante(b.data, b.horaFim),
      motivo: b.motivo,
    });
    return serializar(criado);
  },

  async remover(id: string) {
    if (!(await bloqueiosRepository.buscarPorId(id))) throw erros.naoEncontrado('Bloqueio não encontrado');
    await bloqueiosRepository.remover(id);
  },
};
