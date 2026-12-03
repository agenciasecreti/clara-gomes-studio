import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Configuração do Vite (build/dev) e do Vitest (testes de componentes).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/setupTests.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
});
