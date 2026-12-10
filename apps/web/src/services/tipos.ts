// Tipos do contrato da API (docs/09-api.md).
// Valores monetários chegam como string com 2 casas ("55.00").

export type Papel = 'ADMIN' | 'PROFISSIONAL';

export interface Usuario {
  id: string;
  email: string;
  nome: string;
  papel: Papel;
  profissionalId: string | null;
}

export interface RespostaLogin {
  token: string;
  usuario: Usuario;
}

// ---------- Área pública ----------

export interface ServicoPublico {
  id: string;
  nome: string;
  categoria: string;
  valor: string;
  duracaoMinutos: number;
}

export interface ProfissionalPublico {
  id: string;
  nome: string;
  funcao: string;
}

export interface Disponibilidade {
  data: string;
  horarios: string[];
}

export interface NovoAgendamento {
  servicoId: string;
  /** null = "Qualquer profissional" (RN04). */
  profissionalId: string | null;
  data: string;
  hora: string;
  nome: string;
  /** Somente dígitos (DDD + número). */
  whatsapp: string;
  consentimento: boolean;
}

export interface AgendamentoCriado {
  id: string;
  inicio: string;
  data: string;
  hora: string;
  horaFim: string;
  servico: { nome: string; valor: string };
  profissional: { nome: string };
  cliente: { nome: string };
  mensagemConfirmacao: string;
}

// ---------- Área administrativa ----------

export type StatusAgendamento =
  | 'PENDENTE'
  | 'CONFIRMADO'
  | 'CONCLUIDO'
  | 'CANCELADO'
  | 'NAO_COMPARECEU';

/** Status que o admin pode aplicar via PATCH. */
export type NovoStatus = Exclude<StatusAgendamento, 'PENDENTE'>;

export interface ProfissionalResumo {
  id: string;
  nome: string;
}

export interface Intervalo {
  inicio: string;
  fim: string;
}

export interface ItemAgendamento {
  tipo: 'AGENDAMENTO';
  id: string;
  hora: string;
  horaFim: string;
  status: StatusAgendamento;
  /** whatsapp só é enviado para ADMIN (LGPD). */
  cliente: { nome: string; whatsapp?: string };
  servico: { nome: string; valor: string };
  profissional: ProfissionalResumo;
}

export interface ItemBloqueio {
  tipo: 'BLOQUEIO';
  id: string;
  hora: string;
  horaFim: string;
  motivo: string;
  /** null quando o bloqueio vale para o salão inteiro. */
  profissional: ProfissionalResumo | null;
}

export type ItemAgenda = ItemAgendamento | ItemBloqueio;

export interface Ocioso {
  profissional: ProfissionalResumo;
  minutosLivres: number;
  intervalos: Intervalo[];
}

export interface Agenda {
  data: string;
  itens: ItemAgenda[];
  ociosos: Ocioso[];
}

/** Atendimento concluído/pago que compõe o repasse do dia (issue #26). Só o nome do cliente — LGPD. */
export interface ItemRepasse {
  id: string;
  hora: string;
  cliente: { nome: string };
  servico: { nome: string };
  valor: string;
  comissao: string;
}

export interface Repasse {
  profissional: { id: string; nome: string; funcao: string };
  atendimentos: number;
  valor: string;
  itens: ItemRepasse[];
}

export interface Balanco {
  data: string;
  percentualComissao: string;
  totalRecebido: string;
  caixaSalao: string;
  totalRepasses: string;
  repasses: Repasse[];
}

// ---------- Caixa por profissional (issue #24) ----------

export interface CaixaProfissional {
  profissional: { id: string; nome: string; funcao: string; ativo: boolean };
  totalComissoes: string;
  totalRetiradas: string;
  saldo: string;
  /** L28 — valor reservado por pedidos de saque pendentes */
  emAnalise?: string;
}

export type MovimentoCaixa =
  | { tipo: 'COMISSAO'; data: string; atendimentos: number; valor: string }
  | {
      tipo: 'RETIRADA';
      id: string;
      data: string;
      registradaEm: string;
      valor: string;
      observacao: string | null;
      registradaPor: string | null;
    };

export interface ExtratoCaixa extends CaixaProfissional {
  movimentos: MovimentoCaixa[];
}

export interface RetiradaRegistrada {
  id: string;
  profissionalId: string;
  valor: string;
  observacao: string | null;
  registradaEm: string;
  saldo: string;
}

// ---------- Pedidos de saque (L28) ----------

export type StatusPedidoSaque = 'PENDENTE' | 'PAGO' | 'RECUSADO' | 'CANCELADO';

export interface PedidoSaque {
  id: string;
  profissional: { id: string; nome: string; funcao: string };
  valor: string;
  status: StatusPedidoSaque;
  observacao: string | null;
  motivoRecusa: string | null;
  solicitadoEm: string;
  decididoEm: string | null;
  decididoPor: string | null;
}

/** ADMIN: `resumo` nulo e só os pendentes. PROFISSIONAL: resumo do próprio caixa e histórico dos pedidos. */
export interface PedidosSaque {
  resumo: { saldo: string; emAnalise: string; disponivel: string } | null;
  pedidos: PedidoSaque[];
}

export interface ResumoRelatorios {
  data: string;
  faturamentoDia: string;
  servicosMaisVendidos: {
    servico: { id: string; nome: string };
    quantidade: number;
    total: string;
  }[];
  horariosOciosos: Ocioso[];
}

export interface Servico extends ServicoPublico {
  ativo: boolean;
}

/** Corpo de POST/PUT /servicos: aqui o valor vai como número. */
export interface DadosServico {
  nome: string;
  categoria: string;
  valor: number;
  duracaoMinutos: number;
  ativo: boolean;
}

export interface HorarioTrabalho {
  /** 1 = segunda … 6 = sábado (RN01). */
  diaSemana: number;
  horaInicio: string;
  horaFim: string;
  intervaloInicio: string | null;
  intervaloFim: string | null;
}

export interface Profissional {
  id: string;
  nome: string;
  funcao: string;
  ordem: number;
  ativo: boolean;
  servicoIds: string[];
  horarios: HorarioTrabalho[];
}

export type DadosProfissional = Omit<Profissional, 'id'>;

export interface Bloqueio {
  id: string;
  profissionalId: string | null;
  data: string;
  horaInicio: string;
  horaFim: string;
  motivo: string;
}

export type DadosBloqueio = Omit<Bloqueio, 'id'>;
