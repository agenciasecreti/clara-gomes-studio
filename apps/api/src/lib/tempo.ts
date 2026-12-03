import { env } from '../config/env.js';

/**
 * Utilitários de data/hora (lacuna L15).
 * Datas são gravadas em UTC; a "hora local" do estúdio usa um deslocamento fixo
 * (APP_UTC_OFFSET, padrão -03:00 — o Brasil não tem horário de verão desde 2019).
 */
const [, sinal, hh, mm] = /^([+-])(\d{2}):(\d{2})$/.exec(env.APP_UTC_OFFSET)!;
export const DESLOCAMENTO_MINUTOS = (sinal === '-' ? -1 : 1) * (Number(hh) * 60 + Number(mm));

const RE_DATA = /^\d{4}-\d{2}-\d{2}$/;
const RE_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const UM_DIA_MS = 86_400_000;

/** "2026-12-05" + "09:00" (hora local) → instante UTC */
export function paraInstante(data: string, hora: string): Date {
  return new Date(`${data}T${hora}:00.000${env.APP_UTC_OFFSET}`);
}

function paraRelogioLocal(instante: Date): Date {
  return new Date(instante.getTime() + DESLOCAMENTO_MINUTOS * 60_000);
}

/** Instante UTC → "YYYY-MM-DD" no fuso do estúdio */
export function dataLocal(instante: Date): string {
  return paraRelogioLocal(instante).toISOString().slice(0, 10);
}

/** Instante UTC → "HH:mm" no fuso do estúdio */
export function horaLocal(instante: Date): string {
  return paraRelogioLocal(instante).toISOString().slice(11, 16);
}

/** Instante UTC → minutos desde 00:00 no fuso do estúdio */
export function minutosLocais(instante: Date): number {
  const local = paraRelogioLocal(instante);
  return local.getUTCHours() * 60 + local.getUTCMinutes();
}

/** 0 = domingo … 6 = sábado */
export function diaDaSemana(data: string): number {
  return new Date(`${data}T12:00:00.000Z`).getUTCDay();
}

export function limitesDoDia(data: string): { inicio: Date; fim: Date } {
  const inicio = paraInstante(data, '00:00');
  return { inicio, fim: new Date(inicio.getTime() + UM_DIA_MS) };
}

export function somarDias(data: string, dias: number): string {
  const d = new Date(`${data}T12:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function hojeLocal(agora: Date = new Date()): string {
  return dataLocal(agora);
}

export function paraMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

export function paraHora(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function dataValida(valor: string): boolean {
  if (!RE_DATA.test(valor)) return false;
  const d = new Date(`${valor}T12:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === valor;
}

export function horaValida(valor: string): boolean {
  return RE_HORA.test(valor);
}

/** "2026-12-05" → "05/12" */
export function dataCurta(data: string): string {
  const [, mes, dia] = data.split('-');
  return `${dia}/${mes}`;
}
