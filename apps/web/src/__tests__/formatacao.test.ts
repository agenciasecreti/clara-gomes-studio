import { describe, expect, it } from 'vitest';
import {
  adicionarDias,
  apenasDigitos,
  dataLocalISO,
  formatarDataLonga,
  formatarMinutos,
  formatarMoeda,
  formatarPercentual,
  lerValorMonetario,
  mascararWhatsapp,
  parseDataLocal,
  proximosDias,
  rotuloDiaCurto,
  whatsappValido,
} from '../utils/formatacao';
import { montarHorarios } from '../utils/horarios';

describe('formatarMoeda', () => {
  it('formata a string da API em reais (pt-BR)', () => {
    expect(formatarMoeda('55.00')).toBe('R$ 55,00');
    expect(formatarMoeda('138')).toBe('R$ 138,00');
    expect(formatarMoeda('1234.5')).toBe('R$ 1.234,50');
    expect(formatarMoeda(66)).toBe('R$ 66,00');
  });

  it('trata valor ausente ou inválido como zero', () => {
    expect(formatarMoeda(undefined)).toBe('R$ 0,00');
    expect(formatarMoeda('abc')).toBe('R$ 0,00');
  });
});

describe('formatarPercentual', () => {
  it('remove casas decimais desnecessárias', () => {
    expect(formatarPercentual('40.00')).toBe('40');
    expect(formatarPercentual(60)).toBe('60');
    expect(formatarPercentual('37.5')).toBe('37,5');
  });
});

describe('datas no fuso local', () => {
  it('gera YYYY-MM-DD sem converter para UTC', () => {
    // 23:30 local: com toISOString() poderia virar o dia seguinte em UTC.
    expect(dataLocalISO(new Date(2026, 11, 5, 23, 30))).toBe('2026-12-05');
    expect(dataLocalISO(new Date(2026, 0, 1, 0, 5))).toBe('2026-01-01');
  });

  it('lê YYYY-MM-DD como data local (sem voltar um dia)', () => {
    const d = parseDataLocal('2026-12-05');
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(11);
    expect(d.getDate()).toBe(5);
  });

  it('soma dias atravessando mês e ano', () => {
    expect(adicionarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(adicionarDias('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('formata rótulos curtos e longos', () => {
    expect(rotuloDiaCurto('2026-12-05')).toBe('Sáb 05/12');
    expect(rotuloDiaCurto('2026-12-07')).toBe('Seg 07/12');
    expect(formatarDataLonga('2026-12-05')).toBe('Sábado, 05 de dezembro');
  });
});

describe('proximosDias (RN01)', () => {
  it('janela de 14 dias corridos a partir de hoje, sem domingos', () => {
    const dias = proximosDias(new Date(2026, 11, 3)); // quinta-feira
    expect(dias).toHaveLength(12);
    expect(dias[0]).toBe('2026-12-03');
    expect(dias).not.toContain('2026-12-06'); // domingo
    expect(dias).not.toContain('2026-12-13'); // domingo
    expect(dias.every((d) => parseDataLocal(d).getDay() !== 0)).toBe(true);
    expect(dias[dias.length - 1]).toBe('2026-12-16');
  });

  it('se hoje é domingo, começa na segunda', () => {
    expect(proximosDias(new Date(2026, 11, 6))[0]).toBe('2026-12-07');
  });
});

describe('WhatsApp', () => {
  it('aplica máscara simples e mantém só dígitos', () => {
    expect(mascararWhatsapp('83999990000')).toBe('(83) 99999-0000');
    expect(mascararWhatsapp('8333330000')).toBe('(83) 3333-0000');
    expect(mascararWhatsapp('839')).toBe('(83) 9');
    expect(apenasDigitos('(83) 99999-0000')).toBe('83999990000');
  });

  it('valida DDD + número (10 ou 11 dígitos)', () => {
    expect(whatsappValido('(83) 99999-0000')).toBe(true);
    expect(whatsappValido('8399999')).toBe(false);
  });
});

describe('outros formatos', () => {
  it('formata minutos livres', () => {
    expect(formatarMinutos(360)).toBe('6h');
    expect(formatarMinutos(90)).toBe('1h30');
    expect(formatarMinutos(30)).toBe('30 min');
  });

  it('lê valor digitado com vírgula ou ponto', () => {
    expect(lerValorMonetario('55,00')).toBe(55);
    expect(lerValorMonetario('1.234,50')).toBe(1234.5);
    expect(lerValorMonetario('40.5')).toBe(40.5);
    expect(lerValorMonetario('R$ 40')).toBe(40);
    expect(lerValorMonetario('')).toBeNaN();
  });
});

describe('montarHorarios (contrato de /profissionais)', () => {
  it('gera um horário por dia marcado, com intervalo', () => {
    const horarios = montarHorarios({
      dias: [3, 1],
      horaInicio: '08:30',
      horaFim: '19:00',
      intervaloInicio: '12:00',
      intervaloFim: '13:00',
    });
    expect(horarios).toEqual([
      { diaSemana: 1, horaInicio: '08:30', horaFim: '19:00', intervaloInicio: '12:00', intervaloFim: '13:00' },
      { diaSemana: 3, horaInicio: '08:30', horaFim: '19:00', intervaloInicio: '12:00', intervaloFim: '13:00' },
    ]);
  });

  it('sem intervalo envia null e ignora domingo (RN01)', () => {
    const horarios = montarHorarios({ dias: [0, 6], horaInicio: '09:00', horaFim: '18:00', intervaloInicio: '', intervaloFim: '' });
    expect(horarios).toEqual([{ diaSemana: 6, horaInicio: '09:00', horaFim: '18:00', intervaloInicio: null, intervaloFim: null }]);
  });
});
