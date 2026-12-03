import { Prisma } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  calcularDivisao,
  dentroDoHorarioDeFuncionamento,
  ehDiaDeFuncionamento,
  gerarGrade,
  horariosLivres,
  mascararWhatsapp,
  montarMensagem,
  normalizarWhatsapp,
  ordenarCandidatos,
  periodosOciosos,
  podeMudarStatus,
  sobrepoe,
} from '../../src/domain/regras.js';
import { paraHora, paraMinutos } from '../../src/lib/tempo.js';

const jornadaAna = { horaInicio: '08:30', horaFim: '19:00', intervaloInicio: '12:00', intervaloFim: '13:00' };
const horas = (lista: number[]) => lista.map(paraHora);

describe('RN01 — dias e horário de funcionamento', () => {
  it('CT-01: domingo não é dia de funcionamento; segunda a sábado são', () => {
    expect(ehDiaDeFuncionamento(0, false)).toBe(false);
    for (const dia of [1, 2, 3, 4, 5, 6]) expect(ehDiaDeFuncionamento(dia, false)).toBe(true);
  });

  it('CT-03: feriado bloqueia mesmo em dia útil', () => {
    expect(ehDiaDeFuncionamento(3, true)).toBe(false);
  });

  it('CT-02: serviço precisa começar a partir de 08:30 e terminar até 19:00', () => {
    expect(dentroDoHorarioDeFuncionamento(paraMinutos('08:30'), paraMinutos('09:30'))).toBe(true);
    expect(dentroDoHorarioDeFuncionamento(paraMinutos('18:00'), paraMinutos('19:00'))).toBe(true);
    expect(dentroDoHorarioDeFuncionamento(paraMinutos('18:30'), paraMinutos('19:30'))).toBe(false);
    expect(dentroDoHorarioDeFuncionamento(paraMinutos('08:00'), paraMinutos('09:00'))).toBe(false);
  });

  it('a grade de 30 min de um serviço de 60 min vai de 08:30 a 18:00', () => {
    const grade = horas(gerarGrade(60));
    expect(grade[0]).toBe('08:30');
    expect(grade.at(-1)).toBe('18:00');
    expect(grade).not.toContain('18:30');
  });
});

describe('Disponibilidade (RF04, US01)', () => {
  it('sobreposição considera o fim exclusivo', () => {
    expect(sobrepoe({ inicio: 540, fim: 600 }, { inicio: 570, fim: 630 })).toBe(true);
    expect(sobrepoe({ inicio: 540, fim: 600 }, { inicio: 600, fim: 660 })).toBe(false);
  });

  it('CT-04: horário de almoço não aparece como disponível', () => {
    const livres = horas(horariosLivres({ duracaoMinutos: 60, jornada: jornadaAna, ocupados: [] }));
    expect(livres).toContain('11:00');
    expect(livres).not.toContain('11:30');
    expect(livres).not.toContain('12:00');
    expect(livres).not.toContain('12:30');
    expect(livres).toContain('13:00');
  });

  it('CT-05: horário ocupado e os que se sobrepõem a ele saem da lista', () => {
    const ocupados = [{ inicio: paraMinutos('09:00'), fim: paraMinutos('10:00') }];
    const livres = horas(horariosLivres({ duracaoMinutos: 60, jornada: jornadaAna, ocupados }));
    expect(livres).toContain('10:00');
    expect(livres).not.toContain('08:30'); // 08:30–09:30 sobrepõe 09:00
    expect(livres).not.toContain('09:00');
    expect(livres).not.toContain('09:30');
  });

  it('respeita uma jornada menor que o horário do salão', () => {
    const livres = horas(
      horariosLivres({ duracaoMinutos: 30, jornada: { horaInicio: '14:00', horaFim: '16:00' }, ocupados: [] }),
    );
    expect(livres).toEqual(['14:00', '14:30', '15:00', '15:30']);
  });

  it('não oferece horários anteriores a "agora" no dia de hoje', () => {
    const livres = horariosLivres({ duracaoMinutos: 30, jornada: jornadaAna, ocupados: [], naoAntesDe: paraMinutos('17:45') });
    expect(horas(livres)).toEqual(['18:00', '18:30']);
  });

  it('calcula os períodos ociosos da jornada (US02)', () => {
    const ocupados = [{ inicio: paraMinutos('08:30'), fim: paraMinutos('10:00') }];
    const { intervalos, minutosLivres } = periodosOciosos(jornadaAna, ocupados);
    expect(intervalos.map((i) => [paraHora(i.inicio), paraHora(i.fim)])).toEqual([
      ['10:00', '12:00'],
      ['13:00', '19:00'],
    ]);
    expect(minutosLivres).toBe(120 + 360);
  });
});

describe('RN02 — divisão 60/40', () => {
  it('CT-10: serviço de R$ 55,00 → profissional R$ 22,00 e salão R$ 33,00', () => {
    const { comissaoProf, parteSalao } = calcularDivisao('55.00', 40);
    expect(comissaoProf.toFixed(2)).toBe('22.00');
    expect(parteSalao.toFixed(2)).toBe('33.00');
  });

  it('as duas partes sempre somam o valor total, mesmo com arredondamento', () => {
    for (const valor of ['0.01', '33.33', '47.99', '199.95', '1234.57']) {
      const { comissaoProf, parteSalao } = calcularDivisao(valor, 40);
      expect(comissaoProf.plus(parteSalao).equals(new Prisma.Decimal(valor))).toBe(true);
      expect(comissaoProf.decimalPlaces()).toBeLessThanOrEqual(2);
    }
  });

  it('arredonda a comissão meio-para-cima (R$ 0,05 × 40% = R$ 0,02)', () => {
    expect(calcularDivisao('0.05', 40).comissaoProf.toFixed(2)).toBe('0.02');
    expect(calcularDivisao('10.01', 40).comissaoProf.toFixed(2)).toBe('4.00');
  });

  it('o percentual é parametrizável (US04)', () => {
    expect(calcularDivisao('100.00', 50).comissaoProf.toFixed(2)).toBe('50.00');
  });

  it('recusa valor negativo e percentual fora de 0–100', () => {
    expect(() => calcularDivisao('-1', 40)).toThrow(RangeError);
    expect(() => calcularDivisao('10', 101)).toThrow(RangeError);
  });
});

describe('RN04 — ordem dos candidatos', () => {
  it('CT-07: ordena pelo campo ordem e depois pelo nome', () => {
    const ordenados = ordenarCandidatos([
      { nome: 'Juliana', ordem: 3 },
      { nome: 'Beatriz', ordem: 1 },
      { nome: 'Ana', ordem: 2 },
      { nome: 'Aline', ordem: 2 },
    ]);
    expect(ordenados.map((p) => p.nome)).toEqual(['Beatriz', 'Aline', 'Ana', 'Juliana']);
  });
});

describe('L05 — ciclo de vida do agendamento', () => {
  it('permite PENDENTE → CONFIRMADO → CONCLUIDO', () => {
    expect(podeMudarStatus('PENDENTE', 'CONFIRMADO')).toBe(true);
    expect(podeMudarStatus('CONFIRMADO', 'CONCLUIDO')).toBe(true);
  });
  it('não permite reabrir um agendamento concluído ou cancelado', () => {
    expect(podeMudarStatus('CONCLUIDO', 'PENDENTE')).toBe(false);
    expect(podeMudarStatus('CANCELADO', 'CONFIRMADO')).toBe(false);
    expect(podeMudarStatus('CONCLUIDO', 'CANCELADO')).toBe(false);
  });
});

describe('WhatsApp do cliente (LGPD)', () => {
  it('normaliza números com máscara e DDI', () => {
    expect(normalizarWhatsapp('(83) 99999-0000')).toBe('5583999990000');
    expect(normalizarWhatsapp('+55 83 99999-0000')).toBe('5583999990000');
    expect(normalizarWhatsapp('8333330000')).toBe('558333330000');
  });
  it('recusa números incompletos ou estrangeiros', () => {
    expect(normalizarWhatsapp('99999-0000')).toBeNull();
    expect(normalizarWhatsapp('+1 202 555 0100')).toBeNull(); // DEF-02
    expect(normalizarWhatsapp('(01) 99999-0000')).toBeNull(); // DDD com zero
    expect(normalizarWhatsapp('(83) 0999-0000')).toBeNull();
  });
  it('aceita DDD 55 (RS) sem confundir com o DDI', () => {
    expect(normalizarWhatsapp('(55) 99999-0000')).toBe('5555999990000');
  });
  it('mascara o número para logs', () => {
    expect(mascararWhatsapp('5583999990000')).toBe('5583*****0000');
  });
});

describe('RN03 / US03 — conteúdo das mensagens', () => {
  const dados = { cliente: 'Maria Silva', servico: 'Pé e Mão', profissional: 'Ana', data: '05/12', hora: '09:00' };
  it.each(['CONFIRMACAO', 'LEMBRETE_24H'] as const)('%s traz nome, serviço, data, horário e profissional', (tipo) => {
    const texto = montarMensagem(tipo, dados);
    for (const parte of Object.values(dados)) expect(texto).toContain(parte);
  });
});
