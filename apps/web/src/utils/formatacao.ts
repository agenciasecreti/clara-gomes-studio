// Utilitários de formatação e de datas.
// Datas do contrato da API são "YYYY-MM-DD" no fuso local; por isso NUNCA usamos
// toISOString() (converte para UTC e pode "voltar" um dia) nem new Date('YYYY-MM-DD')
// (interpreta como meia-noite UTC).

const formatadorMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const formatadorPercentual = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

export const DIAS_SEMANA_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;
export const DIAS_SEMANA_LONGOS = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
] as const;
const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;

/** Converte "55.00" (string da API) ou número em número. Valor inválido vira 0. */
export function paraNumero(valor: string | number | null | undefined): number {
  if (valor === null || valor === undefined || valor === '') return 0;
  const n = typeof valor === 'number' ? valor : Number(valor);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Formata valor monetário em reais: "55.00" → "R$ 55,00".
 * O Intl usa espaço não separável (U+00A0) após "R$"; trocamos por espaço comum
 * para o texto ser previsível (testes, leitores de tela, copiar/colar).
 */
export function formatarMoeda(valor: string | number | null | undefined): string {
  return formatadorMoeda.format(paraNumero(valor)).replace(/ /g, ' ');
}

/** "40.00" → "40"; "37.5" → "37,5". */
export function formatarPercentual(valor: string | number): string {
  return formatadorPercentual.format(paraNumero(valor));
}

const doisDigitos = (n: number) => String(n).padStart(2, '0');

/** Date (fuso local) → "YYYY-MM-DD". */
export function dataLocalISO(data: Date): string {
  return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`;
}

/** "YYYY-MM-DD" → Date à meia-noite no fuso local. */
export function parseDataLocal(iso: string): Date {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(ano, (mes ?? 1) - 1, dia ?? 1);
}

/** Data de hoje no fuso local, como "YYYY-MM-DD". */
export function hojeISO(): string {
  return dataLocalISO(new Date());
}

/** Soma (ou subtrai) dias a uma data "YYYY-MM-DD". */
export function adicionarDias(iso: string, dias: number): string {
  const d = parseDataLocal(iso);
  d.setDate(d.getDate() + dias);
  return dataLocalISO(d);
}

/**
 * Próximos dias para o cliente escolher (RN01): janela de `quantidade` dias corridos
 * a partir de `base` (inclusive), sem domingos.
 */
export function proximosDias(base: Date, quantidade = 14): string[] {
  const inicio = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  const dias: string[] = [];
  for (let i = 0; i < quantidade; i += 1) {
    const d = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
    if (d.getDay() !== 0) dias.push(dataLocalISO(d));
  }
  return dias;
}

/** "2026-12-05" → "Sáb 05/12". */
export function rotuloDiaCurto(iso: string): string {
  const d = parseDataLocal(iso);
  return `${DIAS_SEMANA_CURTOS[d.getDay()]} ${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}`;
}

/** "2026-12-05" → "05/12/2026". */
export function formatarDataBR(iso: string): string {
  const d = parseDataLocal(iso);
  return `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** "2026-12-05" → "Sábado, 05 de dezembro". */
export function formatarDataLonga(iso: string): string {
  const d = parseDataLocal(iso);
  return `${DIAS_SEMANA_LONGOS[d.getDay()]}, ${doisDigitos(d.getDate())} de ${MESES[d.getMonth()]}`;
}

/** 360 → "6h"; 90 → "1h30"; 45 → "45 min". */
export function formatarMinutos(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h}h` : `${h}h${doisDigitos(m)}`;
}

/** Mantém só os dígitos. */
export function apenasDigitos(texto: string): string {
  return texto.replace(/\D/g, '');
}

/** Máscara simples de WhatsApp (DDD + número): "83999990000" → "(83) 99999-0000". */
export function mascararWhatsapp(texto: string): string {
  const d = apenasDigitos(texto).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** WhatsApp válido para o salão: DDD + número (10 ou 11 dígitos). */
export function whatsappValido(texto: string): boolean {
  const d = apenasDigitos(texto);
  return d.length === 10 || d.length === 11;
}

/**
 * Lê valor digitado pela proprietária: "55", "55,00", "1.234,50" ou "55.00" → número.
 * Retorna NaN se não for número.
 */
export function lerValorMonetario(texto: string): number {
  const t = texto.trim().replace(/^R\$\s*/, '');
  if (!t) return Number.NaN;
  return Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
}
