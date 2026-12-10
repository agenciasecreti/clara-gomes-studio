// Verifica o contraste WCAG 2.1 dos pares de cores usados no design system (docs/10-design-system.md).
// Uso (na raiz):  node scripts/verificar-contraste.mjs     — sai com código 1 se algum par reprovar.
// Mínimos: 4,5:1 para texto normal; 3:1 para componentes não textuais (bordas de campo, anel de foco).
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminancia = (h) => {
  const [r, g, b] = hex2rgb(h).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// [uso, cor do texto/elemento, cor do fundo, mínimo exigido]
const PARES = [
  ['Botão primário (branco / marca-600)', '#FFFFFF', '#9B5560', 4.5],
  ['Botão primário em hover (branco / marca-700)', '#FFFFFF', '#8A4A52', 4.5],
  ['Botão secundário e links (marca-700 / branco)', '#8A4A52', '#FFFFFF', 4.5],
  ['Botão secundário em hover (marca-700 / marca-50)', '#8A4A52', '#FBF4F4', 4.5],
  ['Links sobre a página (marca-700 / creme-50)', '#8A4A52', '#F8F5F3', 4.5],
  ['Títulos (marca-800 / creme-50)', '#6E3A41', '#F8F5F3', 4.5],
  ['Chip selecionado e selo Confirmado (marca-800 / marca-100)', '#6E3A41', '#F6E6E6', 4.5],
  ['Aviso informativo (marca-900 / marca-50)', '#4F2A2F', '#FBF4F4', 4.5],
  ['Título do cabeçalho (creme / grafite)', '#EEE8E5', '#2A2D30', 4.5],
  ['Subtítulo e item inativo da barra (stone-300 / grafite)', '#D6D3D1', '#2A2D30', 4.5],
  ['Item ativo da barra (marca-300 / grafite-700)', '#E49EA0', '#3C3D42', 4.5],
  ['Texto principal (stone-800 / creme-50)', '#292524', '#F8F5F3', 4.5],
  ['Texto secundário (stone-600 / creme-50)', '#57534E', '#F8F5F3', 4.5],
  ['Texto secundário em cartão (stone-600 / branco)', '#57534E', '#FFFFFF', 4.5],
  ['Valores em dinheiro (green-700 / branco)', '#15803D', '#FFFFFF', 4.5],
  ['Valores em dinheiro (green-700 / creme-50)', '#15803D', '#F8F5F3', 4.5],
  ['Selo Pendente (amber-800 / amber-100)', '#92400E', '#FEF3C7', 4.5],
  ['Selo Concluído (green-800 / green-100)', '#166534', '#DCFCE7', 4.5],
  ['Selo Faltou (red-800 / red-100)', '#991B1B', '#FEE2E2', 4.5],
  ['Selo Cancelado (stone-700 / stone-200)', '#44403C', '#E7E5E4', 4.5],
  ['Aviso de erro (red-800 / red-50)', '#991B1B', '#FEF2F2', 4.5],
  ['Botão Inativar (red-600 / branco)', '#DC2626', '#FFFFFF', 4.5],
  ['Agenda: Concluir/Pago (green-700 / branco; hover green-50)', '#15803D', '#F0FDF4', 4.5],
  ['Agenda: Faltou (amber-700 / branco; hover amber-50)', '#B45309', '#FFFBEB', 4.5],
  ['Agenda: Cancelar (red-700 / branco; hover red-50)', '#B91C1C', '#FEF2F2', 4.5],
  ['Agenda: Voltar da confirmação (stone-700 / hover stone-100)', '#44403C', '#F5F5F4', 4.5],
  ['Confirmar inativação (branco / red-600)', '#FFFFFF', '#DC2626', 4.5],
  ['Financeiro: aba selecionada (marca-800 / branco)', '#6E3A41', '#FFFFFF', 4.5],
  ['Financeiro: aba não selecionada (stone-700 / stone-200)', '#44403C', '#E7E5E4', 4.5],
  ['Caixa: valor de retirada (stone-800 / branco)', '#292524', '#FFFFFF', 4.5],
  ['Caixa: rótulo do formulário de retirada (stone-700 / creme-50)', '#44403C', '#F8F5F3', 4.5],
  ['Caixa: botão Excluir retirada (red-700 / branco; hover red-50)', '#B91C1C', '#FEF2F2', 4.5],
  ['Caixa: confirmar exclusão em hover (branco / red-700)', '#FFFFFF', '#B91C1C', 4.5],
  ['Borda de campo (stone-500 / branco) — não textual', '#78716C', '#FFFFFF', 3],
  ['Borda de campo no formulário de retirada (stone-500 / creme-50) — não textual', '#78716C', '#F8F5F3', 3],
  ['Anel de foco (marca-600 / branco) — não textual', '#9B5560', '#FFFFFF', 3],
  ['Anel de foco (marca-600 / creme-50) — não textual', '#9B5560', '#F8F5F3', 3],
];

let reprovados = 0;
for (const [uso, frente, fundo, minimo] of PARES) {
  const valor = contraste(frente, fundo);
  const ok = valor >= minimo;
  if (!ok) reprovados++;
  console.info(`${ok ? 'OK ' : 'FALHA'}  ${valor.toFixed(2).padStart(5)}:1 (mín. ${minimo})  ${uso}`);
}
console.info(reprovados ? `\n${reprovados} par(es) reprovado(s).` : `\nTodos os ${PARES.length} pares atendem ao WCAG 2.1 AA.`);
process.exit(reprovados ? 1 : 0);
