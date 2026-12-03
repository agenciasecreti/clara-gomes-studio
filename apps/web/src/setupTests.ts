import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';

// Cada teste começa com o armazenamento local limpo (sessão admin).
afterEach(() => {
  window.localStorage.clear();
});
