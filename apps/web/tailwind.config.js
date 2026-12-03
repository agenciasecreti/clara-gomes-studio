/** @type {import('tailwindcss').Config} */
// Design system derivado da logo do Clara Gomes Studio — ver docs/10-design-system.md.
// Contrastes medidos (WCAG 2.1): branco sobre marca-600 = 5,44:1; marca-700 sobre creme-50 = 6,08:1.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        marca: {
          50: '#FBF4F4',
          100: '#F6E6E6',
          200: '#EDCFD0',
          300: '#E49EA0', // logo — rosa claro (texto só sobre grafite)
          400: '#C2797C', // logo — rosé médio (decorativo, não usar em texto)
          500: '#AA686A', // logo — rosé escuro (decorativo: branco sobre ele = 4,29:1)
          600: '#9B5560', // derivado para AA — botão primário, anel de foco
          700: '#8A4A52', // hover do botão, links, texto de marca
          800: '#6E3A41',
          900: '#4F2A2F',
        },
        grafite: {
          DEFAULT: '#2A2D30', // logo — fundo externo
          700: '#3C3D42',
        },
        creme: {
          DEFAULT: '#EEE8E5', // logo — selo
          50: '#F8F5F3', // fundo das páginas
        },
      },
      fontFamily: {
        // Títulos (≥ 20 px). Cormorant Garamond (@fontsource, importada em src/main.tsx); as demais são reserva enquanto ela carrega.
        titulo: ['"Cormorant Garamond"', 'ui-serif', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
      },
    },
  },
  plugins: [],
};
