/**
 * Proteção contra apagar o banco errado: os testes só rodam em um banco cujo nome termina em "_test".
 * A URL vem de TEST_DATABASE_URL (.env local ou variável do CI).
 */
export function urlDoBancoDeTeste(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('Defina TEST_DATABASE_URL (veja apps/api/.env.example).');
  const nomeDoBanco = new URL(url).pathname.replace(/^\//, '');
  if (!nomeDoBanco.endsWith('_test')) {
    throw new Error(`Recusado: o banco de teste precisa terminar em "_test" (recebido "${nomeDoBanco}").`);
  }
  return url;
}
