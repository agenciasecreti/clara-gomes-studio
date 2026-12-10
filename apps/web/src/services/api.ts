// Cliente HTTP da API (contrato em docs/09-api.md).
import axios, { type InternalAxiosRequestConfig } from 'axios';
import { EVENTO_SESSAO_EXPIRADA, limparSessao, lerToken } from './sessao';
import type {
  Agenda,
  AgendamentoCriado,
  Balanco,
  Bloqueio,
  CaixaProfissional,
  DadosBloqueio,
  DadosProfissional,
  DadosServico,
  Disponibilidade,
  ExtratoCaixa,
  NovoAgendamento,
  NovoStatus,
  PedidoSaque,
  PedidosSaque,
  Profissional,
  ProfissionalPublico,
  RespostaLogin,
  ResumoRelatorios,
  RetiradaRegistrada,
  Servico,
  ServicoPublico,
  Usuario,
} from './tipos';

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3333/api',
  timeout: 15000,
});

// Injeta o token JWT, quando houver sessão.
http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = lerToken();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

/** Rotas em que um 401 NÃO significa "sessão expirada". */
function rotaSemSessao(url = ''): boolean {
  return url.startsWith('/publico') || url.startsWith('/auth/login');
}

// 401 numa rota administrativa → limpa a sessão e avisa o AuthContext.
http.interceptors.response.use(
  (resposta) => resposta,
  (erro) => {
    if (axios.isAxiosError(erro) && erro.response?.status === 401 && !rotaSemSessao(erro.config?.url)) {
      limparSessao();
      window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA));
    }
    return Promise.reject(erro);
  },
);

// ---------- Área pública ----------

export async function listarServicosPublicos(): Promise<ServicoPublico[]> {
  const { data } = await http.get<ServicoPublico[]>('/publico/servicos');
  return data;
}

export async function listarProfissionaisPublicos(servicoId: string): Promise<ProfissionalPublico[]> {
  const { data } = await http.get<ProfissionalPublico[]>('/publico/profissionais', {
    params: { servicoId },
  });
  return data;
}

export async function consultarDisponibilidade(filtro: {
  servicoId: string;
  data: string;
  /** Vazio/null = "Qualquer profissional": o parâmetro é omitido da URL. */
  profissionalId?: string | null;
}): Promise<Disponibilidade> {
  const { data } = await http.get<Disponibilidade>('/publico/disponibilidade', {
    params: {
      servicoId: filtro.servicoId,
      data: filtro.data,
      profissionalId: filtro.profissionalId || undefined,
    },
  });
  return data;
}

export async function criarAgendamento(dados: NovoAgendamento): Promise<AgendamentoCriado> {
  const { data } = await http.post<AgendamentoCriado>('/publico/agendamentos', dados);
  return data;
}

// ---------- Autenticação ----------

export async function login(email: string, senha: string): Promise<RespostaLogin> {
  const { data } = await http.post<RespostaLogin>('/auth/login', { email, senha });
  return data;
}

export async function obterUsuarioAtual(): Promise<Usuario> {
  const { data } = await http.get<{ usuario: Usuario }>('/auth/me');
  return data.usuario;
}

/** Troca a senha do próprio usuário (issue #12). Senha atual errada → 400, sem derrubar a sessão. */
export async function alterarSenha(senhaAtual: string, novaSenha: string): Promise<void> {
  await http.patch('/auth/senha', { senhaAtual, novaSenha });
}

// ---------- Agenda e financeiro ----------

export async function obterAgenda(data: string, profissionalId?: string | null): Promise<Agenda> {
  const resposta = await http.get<Agenda>('/agenda', {
    params: { data, profissionalId: profissionalId || undefined },
  });
  return resposta.data;
}

export async function atualizarStatusAgendamento(id: string, status: NovoStatus): Promise<void> {
  await http.patch(`/agendamentos/${encodeURIComponent(id)}/status`, { status });
}

export async function obterBalanco(data: string): Promise<Balanco> {
  const resposta = await http.get<Balanco>('/financeiro/balanco', { params: { data } });
  return resposta.data;
}

export async function obterResumoRelatorios(data: string): Promise<ResumoRelatorios> {
  const resposta = await http.get<ResumoRelatorios>('/relatorios/resumo', { params: { data } });
  return resposta.data;
}

// ---------- Caixa por profissional (issue #24) ----------

export async function listarCaixas(): Promise<CaixaProfissional[]> {
  const resposta = await http.get<CaixaProfissional[]>('/financeiro/caixas');
  return resposta.data;
}

export async function obterExtratoCaixa(profissionalId: string): Promise<ExtratoCaixa> {
  const resposta = await http.get<ExtratoCaixa>(`/financeiro/caixas/${encodeURIComponent(profissionalId)}/extrato`);
  return resposta.data;
}

export async function registrarRetirada(
  profissionalId: string,
  dados: { valor: number; observacao: string | null },
): Promise<RetiradaRegistrada> {
  const resposta = await http.post<RetiradaRegistrada>(`/financeiro/caixas/${encodeURIComponent(profissionalId)}/retiradas`, dados);
  return resposta.data;
}

export async function excluirRetirada(id: string): Promise<void> {
  await http.delete(`/financeiro/retiradas/${encodeURIComponent(id)}`);
}

// ---------- Pedidos de saque (L28) ----------

export async function listarPedidosSaque(): Promise<PedidosSaque> {
  const resposta = await http.get<PedidosSaque>('/financeiro/pedidos-saque');
  return resposta.data;
}

export async function solicitarSaque(dados: { valor: number; observacao: string | null }): Promise<PedidoSaque> {
  const resposta = await http.post<PedidoSaque>('/financeiro/pedidos-saque', dados);
  return resposta.data;
}

export async function cancelarPedidoSaque(id: string): Promise<PedidoSaque> {
  const resposta = await http.post<PedidoSaque>(`/financeiro/pedidos-saque/${encodeURIComponent(id)}/cancelar`);
  return resposta.data;
}

export async function pagarPedidoSaque(id: string, observacao: string | null): Promise<PedidoSaque> {
  const resposta = await http.post<PedidoSaque>(`/financeiro/pedidos-saque/${encodeURIComponent(id)}/pagar`, { observacao });
  return resposta.data;
}

export async function recusarPedidoSaque(id: string, motivo: string): Promise<PedidoSaque> {
  const resposta = await http.post<PedidoSaque>(`/financeiro/pedidos-saque/${encodeURIComponent(id)}/recusar`, { motivo });
  return resposta.data;
}

// ---------- Serviços (US05) ----------

export async function listarServicos(): Promise<Servico[]> {
  const { data } = await http.get<Servico[]>('/servicos');
  return data;
}

export async function criarServico(dados: DadosServico): Promise<Servico> {
  const { data } = await http.post<Servico>('/servicos', dados);
  return data;
}

export async function atualizarServico(id: string, dados: DadosServico): Promise<Servico> {
  const { data } = await http.put<Servico>(`/servicos/${encodeURIComponent(id)}`, dados);
  return data;
}

/** DELETE inativa o serviço (não apaga). */
export async function inativarServico(id: string): Promise<void> {
  await http.delete(`/servicos/${encodeURIComponent(id)}`);
}

// ---------- Profissionais (RF03) ----------

export async function listarProfissionais(): Promise<Profissional[]> {
  const { data } = await http.get<Profissional[]>('/profissionais');
  return data;
}

export async function criarProfissional(dados: DadosProfissional): Promise<Profissional> {
  const { data } = await http.post<Profissional>('/profissionais', dados);
  return data;
}

export async function atualizarProfissional(id: string, dados: DadosProfissional): Promise<Profissional> {
  const { data } = await http.put<Profissional>(`/profissionais/${encodeURIComponent(id)}`, dados);
  return data;
}

/** DELETE inativa o profissional (não apaga). */
export async function inativarProfissional(id: string): Promise<void> {
  await http.delete(`/profissionais/${encodeURIComponent(id)}`);
}

// ---------- Bloqueios (L04) ----------

export async function listarBloqueios(data: string): Promise<Bloqueio[]> {
  const resposta = await http.get<Bloqueio[]>('/bloqueios', { params: { data } });
  return resposta.data;
}

export async function criarBloqueio(dados: DadosBloqueio): Promise<Bloqueio> {
  const { data } = await http.post<Bloqueio>('/bloqueios', dados);
  return data;
}

export async function removerBloqueio(id: string): Promise<void> {
  await http.delete(`/bloqueios/${encodeURIComponent(id)}`);
}
