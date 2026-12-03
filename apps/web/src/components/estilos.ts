// Classes Tailwind compartilhadas pelos formulários (design system — docs/10-design-system.md).
// Hover do botão sempre ESCURECE (marca-600 → marca-700): clarear o rosé reprovaria o contraste AA.
const transicao = 'transition-colors duration-200 motion-reduce:transition-none';

export const classeCampo =
  'mt-1 block h-11 w-full rounded-lg border border-stone-500 bg-white px-3 text-base text-stone-800 focus:border-marca-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600';
export const classeRotulo = 'block text-sm font-semibold text-stone-700';
export const classeBotaoPrimario = `min-h-[44px] w-full rounded-lg bg-marca-600 px-4 text-base font-semibold text-white hover:bg-marca-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600 focus-visible:ring-offset-2 disabled:bg-stone-200 disabled:text-stone-600 ${transicao}`;
export const classeBotaoSecundario = `min-h-[44px] w-full rounded-lg border-2 border-marca-700 bg-white px-4 text-base font-semibold text-marca-700 hover:bg-marca-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600 focus-visible:ring-offset-2 disabled:opacity-50 ${transicao}`;
export const classeBotaoPequeno = `min-h-[44px] rounded-lg border px-3 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-marca-600 disabled:opacity-50 ${transicao}`;
