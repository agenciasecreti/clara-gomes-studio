import type { Servico } from '@prisma/client';
import { z } from 'zod';
import { dinheiro } from '../../http/formatar.js';
import { erros } from '../../http/erros.js';
import { servicosRepository } from './servicos.repository.js';

export const esquemaServico = z.object({
  nome: z.string().trim().min(2, 'Nome muito curto').max(120),
  categoria: z.string().trim().min(2, 'Informe a categoria').max(60),
  valor: z.coerce
    .number({ invalid_type_error: 'Valor inválido' })
    .positive('O valor deve ser maior que zero')
    .max(99_999_999)
    .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'Use no máximo 2 casas decimais'),
  duracaoMinutos: z.coerce.number().int('Duração em minutos inteiros').min(15, 'Mínimo de 15 minutos').max(600),
  ativo: z.boolean().optional(),
});

export function serializarServico(s: Servico) {
  return {
    id: s.id,
    nome: s.nome,
    categoria: s.categoria,
    valor: dinheiro(s.valor),
    duracaoMinutos: s.duracaoMinutos,
    ativo: s.ativo,
  };
}

export const servicosService = {
  async listarPublico() {
    const lista = await servicosRepository.listar(true);
    return lista.map(({ ativo: _ativo, ...s }) => serializarServico({ ...s, ativo: true }));
  },

  async listarTodos() {
    return (await servicosRepository.listar(false)).map(serializarServico);
  },

  async criar(dados: unknown) {
    const d = esquemaServico.parse(dados);
    const criado = await servicosRepository.criar({ ...d, valor: d.valor.toFixed(2), ativo: d.ativo ?? true });
    return serializarServico(criado);
  },

  /** US05 — reajuste não altera agendamentos já feitos (valor_final congelado). */
  async atualizar(id: string, dados: unknown) {
    const d = esquemaServico.parse(dados);
    if (!(await servicosRepository.buscarPorId(id))) throw erros.naoEncontrado('Serviço não encontrado');
    const atualizado = await servicosRepository.atualizar(id, { ...d, valor: d.valor.toFixed(2) });
    return serializarServico(atualizado);
  },

  async inativar(id: string) {
    if (!(await servicosRepository.buscarPorId(id))) throw erros.naoEncontrado('Serviço não encontrado');
    await servicosRepository.atualizar(id, { ativo: false });
  },
};
