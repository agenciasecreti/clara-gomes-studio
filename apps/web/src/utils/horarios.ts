import type { HorarioTrabalho } from '../services/tipos';

export interface HorarioSimplificado {
  /** 1 = segunda … 6 = sábado. */
  dias: number[];
  horaInicio: string;
  horaFim: string;
  /** Vazio = sem intervalo (enviado como null). */
  intervaloInicio: string;
  intervaloFim: string;
}

/**
 * Converte o horário simplificado do formulário no array `horarios` do contrato:
 * um item por dia marcado, todos com o mesmo expediente e intervalo.
 */
export function montarHorarios(h: HorarioSimplificado): HorarioTrabalho[] {
  return [...new Set(h.dias)]
    .filter((d) => d >= 1 && d <= 6) // domingo fechado (RN01)
    .sort((a, b) => a - b)
    .map((diaSemana) => ({
      diaSemana,
      horaInicio: h.horaInicio,
      horaFim: h.horaFim,
      intervaloInicio: h.intervaloInicio || null,
      intervaloFim: h.intervaloFim || null,
    }));
}
