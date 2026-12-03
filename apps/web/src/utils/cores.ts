// Cores de destaque por profissional (borda lateral dos cartões).
// São cores CATEGÓRICAS (distinguir profissionais), não de identidade: matizes bem distintos
// entre si e sem rosé/rosa, para não se confundirem com a cor da marca (docs/10-design-system.md).
// Classes LITERAIS completas: o Tailwind só gera no build as classes que encontra
// escritas por inteiro no código (classe montada por interpolação some no CSS final).
const CORES_BORDA = [
  'border-l-blue-500',
  'border-l-green-500',
  'border-l-purple-500',
  'border-l-orange-500',
  'border-l-cyan-600',
  'border-l-teal-500',
  'border-l-amber-500',
  'border-l-indigo-500',
] as const;

/** Cor estável pela posição do profissional na lista. */
export function corDoIndice(indice: number): string {
  const i = indice < 0 ? 0 : indice;
  return CORES_BORDA[i % CORES_BORDA.length];
}
