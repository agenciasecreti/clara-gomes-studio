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

export interface Repasse {
  profissional: { id: string; nome: string; funcao: string };
  atendimentos: number;
  valor: string;
}

export interface Balanco {
  data: string;
  percentualComissao: string;
  totalRecebido: string;
  caixaSalao: string;
  totalRepasses: string;
  repasses: Repasse[];
}

// ---------- Caixa do profissional (L28) ----------

export type StatusSaque = 'SOLICITADO' | 'PAGO' | 'RECUSADO' | 'CANCELADO';
export type FormaPagamento = 'PIX' | 'DINHEIRO';

export interface TotaisCaixa {
  totalCreditos: string;
  totalPago: string;
  saldo: string;
  emAberto: string;
  disponivel: string;
}

export interface Saque {
  id: string;
  profissional: { id: string; nome: string; funcao: string };
  valor: string;
  status: StatusSaque;
  forma: FormaPagamento | null;
  observacao: string | null;
  solicitadoEm: string;
  decididoEm: string | null;
  decididoPor: { id: string; nome: string } | null;
}

export type ItemExtrato =
  | { tipo: 'CREDITO'; id: string; data: string; descricao: string; valor: string; valorServico: string }
  | ({ tipo: 'SAQUE'; data: string } & Saque);

export interface CaixaProfissional extends TotaisCaixa {
  profissional: { id: string; nome: string; funcao: string; ativo: boolean };
  extrato: ItemExtrato[];
}

export interface VisaoGeralCaixa {
  profissionais: ({ profissional: { id: string; nome: string; funcao: string; ativo: boolean } } & TotaisCaixa)[];
  pendentes: Saque[];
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
