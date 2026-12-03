// Leitura padronizada dos erros da API ({ "erro": "...", "detalhes"?: ... }).
// Separado de api.ts para continuar real quando os testes mockam api.ts.
import axios from 'axios';

/** Status HTTP do erro (ou undefined se não houve resposta, ex.: API fora do ar). */
export function statusDoErro(erro: unknown): number | undefined {
  return axios.isAxiosError(erro) ? erro.response?.status : undefined;
}

/** Mensagem legível: usa `erro` da API quando houver; senão, a mensagem padrão. */
export function mensagemDoErro(erro: unknown, padrao: string): string {
  if (axios.isAxiosError(erro)) {
    const dados = erro.response?.data as { erro?: unknown } | undefined;
    if (dados && typeof dados.erro === 'string' && dados.erro.trim()) return dados.erro;
    if (!erro.response) return 'Não foi possível falar com o servidor. Verifique sua conexão.';
  }
  return padrao;
}
