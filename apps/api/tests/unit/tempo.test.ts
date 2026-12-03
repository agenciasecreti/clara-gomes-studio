import { describe, expect, it } from 'vitest';
import {
  dataCurta,
  dataLocal,
  dataValida,
  diaDaSemana,
  horaLocal,
  horaValida,
  limitesDoDia,
  minutosLocais,
  paraInstante,
  somarDias,
} from '../../src/lib/tempo.js';

describe('Datas e fuso do estúdio (L15, UTC−3)', () => {
  it('converte hora local em instante UTC e volta', () => {
    const instante = paraInstante('2026-12-05', '09:00');
    expect(instante.toISOString()).toBe('2026-12-05T12:00:00.000Z');
    expect(dataLocal(instante)).toBe('2026-12-05');
    expect(horaLocal(instante)).toBe('09:00');
    expect(minutosLocais(instante)).toBe(9 * 60);
  });

  it('21:30 local ainda é o mesmo dia local (00:30 UTC do dia seguinte)', () => {
    const instante = paraInstante('2026-12-05', '21:30');
    expect(instante.toISOString()).toBe('2026-12-06T00:30:00.000Z');
    expect(dataLocal(instante)).toBe('2026-12-05');
  });

  it('limites do dia local', () => {
    const { inicio, fim } = limitesDoDia('2026-12-05');
    expect(inicio.toISOString()).toBe('2026-12-05T03:00:00.000Z');
    expect(fim.toISOString()).toBe('2026-12-06T03:00:00.000Z');
  });

  it('dia da semana: 2026-12-06 é domingo e 2026-12-07 é segunda', () => {
    expect(diaDaSemana('2026-12-06')).toBe(0);
    expect(diaDaSemana('2026-12-07')).toBe(1);
  });

  it('soma dias atravessando o mês e o ano', () => {
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(somarDias('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('valida datas e horas', () => {
    expect(dataValida('2026-12-05')).toBe(true);
    expect(dataValida('2026-02-30')).toBe(false);
    expect(dataValida('05/12/2026')).toBe(false);
    expect(horaValida('09:00')).toBe(true);
    expect(horaValida('24:00')).toBe(false);
    expect(horaValida('9:00')).toBe(false);
  });

  it('formata data curta para as mensagens', () => {
    expect(dataCurta('2026-12-05')).toBe('05/12');
  });
});
