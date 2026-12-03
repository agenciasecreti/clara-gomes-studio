/** Erro de aplicação com status HTTP — tratado em middlewares/tratar-erros.ts */
export class ErroApi extends Error {
  constructor(
    public readonly status: number,
    mensagem: string,
    public readonly detalhes?: unknown,
  ) {
    super(mensagem);
    this.name = 'ErroApi';
  }
}

export const erros = {
  validacao: (mensagem: string, detalhes?: unknown) => new ErroApi(400, mensagem, detalhes),
  naoAutenticado: (mensagem = 'Faça login para continuar') => new ErroApi(401, mensagem),
  proibido: (mensagem = 'Acesso restrito ao perfil de Administrador') => new ErroApi(403, mensagem),
  naoEncontrado: (mensagem = 'Registro não encontrado') => new ErroApi(404, mensagem),
  conflito: (mensagem: string) => new ErroApi(409, mensagem),
  regraDeNegocio: (mensagem: string) => new ErroApi(422, mensagem),
};
