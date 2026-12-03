import { Prisma, type StatusAgendamento } from '@prisma/client';
import { paraMinutos } from '../lib/tempo.js';

/**
 * Regras de negócio puras (sem banco, sem HTTP) — fáceis de testar e de explicar.
 * Cada função indica a regra/lacuna de origem (docs/02-requisitos.md e docs/06-lacunas-e-decisoes.md).
 */

// RN01 — Segunda a sábado, das 08:30 às 19:00
export const HORARIO_ABERTURA = '08:30';
export const HORARIO_FECHAMENTO = '19:00';
// L15 — grade de 30 minutos
export const PASSO_GRADE_MINUTOS = 30;
// L05 — status que ocupam a agenda
export const STATUS_QUE_OCUPAM: StatusAgendamento[] = ['PENDENTE', 'CONFIRMADO', 'CONCLUIDO'];

/** Intervalo em minutos desde 00:00 (hora local do estúdio). Fim exclusivo. */
export interface Intervalo {
  inicio: number;
  fim: number;
}

export interface Jornada {
  horaInicio: string;
  horaFim: string;
  intervaloInicio?: string | null;
  intervaloFim?: string | null;
}

type ValorDecimal = Prisma.Decimal | number | string;

// ---------------------------------------------------------------- RN01

/** diaSemana: 0 = domingo … 6 = sábado. Domingos e feriados bloqueados. */
export function ehDiaDeFuncionamento(diaSemana: number, ehFeriado: boolean): boolean {
  return diaSemana >= 1 && diaSemana <= 6 && !ehFeriado;
}

/** O serviço precisa começar a partir das 08:30 e terminar até 19:00 (L15). */
export function dentroDoHorarioDeFuncionamento(inicio: number, fim: number): boolean {
  return fim > inicio && inicio >= paraMinutos(HORARIO_ABERTURA) && fim <= paraMinutos(HORARIO_FECHAMENTO);
}

export function sobrepoe(a: Intervalo, b: Intervalo): boolean {
  return a.inicio < b.fim && b.inicio < a.fim;
}

// ---------------------------------------------------------------- Grade e disponibilidade (RF04, L15)

/** Inícios possíveis para um serviço de `duracaoMinutos`, em passos de 30 min. */
export function gerarGrade(duracaoMinutos: number): number[] {
  const inicios: number[] = [];
  const fechamento = paraMinutos(HORARIO_FECHAMENTO);
  for (let m = paraMinutos(HORARIO_ABERTURA); m + duracaoMinutos <= fechamento; m += PASSO_GRADE_MINUTOS) {
    inicios.push(m);
  }
  return inicios;
}

/** Intervalo de almoço da jornada (US01), se houver. */
export function intervaloDeAlmoco(jornada: Jornada): Intervalo | null {
  if (!jornada.intervaloInicio || !jornada.intervaloFim) return null;
  return { inicio: paraMinutos(jornada.intervaloInicio), fim: paraMinutos(jornada.intervaloFim) };
}

/** Limites efetivos da jornada, recortados pelo horário de funcionamento (RN01). */
export function limitesDaJornada(jornada: Jornada): Intervalo {
  return {
    inicio: Math.max(paraMinutos(jornada.horaInicio), paraMinutos(HORARIO_ABERTURA)),
    fim: Math.min(paraMinutos(jornada.horaFim), paraMinutos(HORARIO_FECHAMENTO)),
  };
}

/**
 * Horários livres de UM profissional em um dia.
 * Exclui: fora da jornada, almoço, intervalos ocupados (agendamentos/bloqueios) e horários antes de `naoAntesDe`.
 */
export function horariosLivres(params: {
  duracaoMinutos: number;
  jornada: Jornada;
  ocupados: Intervalo[];
  naoAntesDe?: number;
}): number[] {
  const { duracaoMinutos, jornada, ocupados, naoAntesDe } = params;
  const limites = limitesDaJornada(jornada);
  const almoco = intervaloDeAlmoco(jornada);
  const indisponiveis = almoco ? [...ocupados, almoco] : ocupados;

  return gerarGrade(duracaoMinutos).filter((inicio) => {
    const slot = { inicio, fim: inicio + duracaoMinutos };
    if (slot.inicio < limites.inicio || slot.fim > limites.fim) return false;
    if (naoAntesDe !== undefined && slot.inicio < naoAntesDe) return false;
    return !indisponiveis.some((b) => sobrepoe(slot, b));
  });
}

/** Períodos ociosos da jornada (US02, RF07). */
export function periodosOciosos(
  jornada: Jornada,
  ocupados: Intervalo[],
): { intervalos: Intervalo[]; minutosLivres: number } {
  const limites = limitesDaJornada(jornada);
  const almoco = intervaloDeAlmoco(jornada);
  const blocos = (almoco ? [...ocupados, almoco] : ocupados)
    .map((b) => ({ inicio: Math.max(b.inicio, limites.inicio), fim: Math.min(b.fim, limites.fim) }))
    .filter((b) => b.fim > b.inicio)
    .sort((a, b) => a.inicio - b.inicio);

  const intervalos: Intervalo[] = [];
  let cursor = limites.inicio;
  for (const bloco of blocos) {
    if (bloco.inicio > cursor) intervalos.push({ inicio: cursor, fim: bloco.inicio });
    cursor = Math.max(cursor, bloco.fim);
  }
  if (cursor < limites.fim) intervalos.push({ inicio: cursor, fim: limites.fim });

  return { intervalos, minutosLivres: intervalos.reduce((soma, i) => soma + (i.fim - i.inicio), 0) };
}

// ---------------------------------------------------------------- RN02

/**
 * Divisão do valor de um serviço (RN02): percentual para o profissional, restante para o salão.
 * A parte do salão é calculada por subtração para que as duas partes sempre somem o valor total.
 */
export function calcularDivisao(valor: ValorDecimal, percentualProfissional: ValorDecimal) {
  const total = new Prisma.Decimal(valor);
  const percentual = new Prisma.Decimal(percentualProfissional);
  if (total.isNegative()) throw new RangeError('Valor não pode ser negativo');
  if (percentual.lessThan(0) || percentual.greaterThan(100)) {
    throw new RangeError('Percentual deve estar entre 0 e 100');
  }
  const comissaoProf = total.mul(percentual).div(100).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
  return { comissaoProf, parteSalao: total.minus(comissaoProf) };
}

// ---------------------------------------------------------------- RN04 / L14

/** "Primeiro profissional livre": ordem fixa de cadastro (campo `ordem`), depois nome. */
export function ordenarCandidatos<T extends { ordem: number; nome: string }>(candidatos: T[]): T[] {
  return [...candidatos].sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR'));
}

// ---------------------------------------------------------------- L05

const TRANSICOES: Record<StatusAgendamento, StatusAgendamento[]> = {
  PENDENTE: ['CONFIRMADO', 'CONCLUIDO', 'CANCELADO', 'NAO_COMPARECEU'],
  CONFIRMADO: ['CONCLUIDO', 'CANCELADO', 'NAO_COMPARECEU'],
  CONCLUIDO: [],
  CANCELADO: [],
  NAO_COMPARECEU: [],
};

export function podeMudarStatus(de: StatusAgendamento, para: StatusAgendamento): boolean {
  return TRANSICOES[de].includes(para);
}

// ---------------------------------------------------------------- Cliente (L16, L19)

// Celular: DDD + 9 + 8 dígitos. Fixo (WhatsApp Business): DDD + [2-8] + 7 dígitos. DDD sem zero.
const RE_CELULAR = /^[1-9]{2}9\d{8}$/;
const RE_FIXO = /^[1-9]{2}[2-8]\d{7}$/;

/**
 * Aceita DDD + número ou já com DDI 55. Retorna só dígitos com 55, ou null.
 * Valida o formato brasileiro: um número estrangeiro (ex.: +1 202 555 0100) não pode
 * ser confundido com DDD 12 — o lembrete iria para outra pessoa (defeito DEF-02).
 */
export function normalizarWhatsapp(entrada: string): string | null {
  let digitos = entrada.replace(/\D/g, '');
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith('55')) digitos = digitos.slice(2);
  return RE_CELULAR.test(digitos) || RE_FIXO.test(digitos) ? `55${digitos}` : null;
}

/** Mascara o número para logs (LGPD): 5583999990000 → 5583*****0000 */
export function mascararWhatsapp(numero: string): string {
  if (numero.length <= 8) return '****';
  return `${numero.slice(0, 4)}${'*'.repeat(numero.length - 8)}${numero.slice(-4)}`;
}

// ---------------------------------------------------------------- Mensagens (RF05, US03, RN03)

export interface DadosMensagem {
  cliente: string;
  servico: string;
  profissional: string;
  /** "05/12" */
  data: string;
  /** "09:00" */
  hora: string;
}

/** US03: a mensagem contém nome do cliente, serviço, data, horário e profissional. */
export function montarMensagem(tipo: 'CONFIRMACAO' | 'LEMBRETE_24H', d: DadosMensagem): string {
  if (tipo === 'CONFIRMACAO') {
    return `Olá, ${d.cliente}! Seu agendamento de ${d.servico} com ${d.profissional} está confirmado para ${d.data} às ${d.hora}. Clara Gomes Studio`;
  }
  return `Olá, ${d.cliente}! Lembrete: amanhã (${d.data}) às ${d.hora} você tem ${d.servico} com ${d.profissional} no Clara Gomes Studio. Até lá!`;
}
