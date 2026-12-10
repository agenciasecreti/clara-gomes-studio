// Dados FICTÍCIOS para testes (LGPD: nunca usar dados reais de clientes).
import type {
  AgendamentoCriado,
  Agenda,
  Balanco,
  CaixaProfissional,
  Saque,
  ServicoPublico,
  Usuario,
  VisaoGeralCaixa,
} from '../services/tipos';

export const servicosPublicos: ServicoPublico[] = [
  { id: 's1', nome: 'Pé e Mão', categoria: 'Unhas', valor: '55.00', duracaoMinutos: 60 },
  { id: 's2', nome: 'Corte', categoria: 'Cabelo', valor: '60.00', duracaoMinutos: 60 },
];

export const agendamentoCriado: AgendamentoCriado = {
  id: 'ag1',
  inicio: '2026-12-05T12:00:00.000Z',
  data: '2026-12-05',
  hora: '09:00',
  horaFim: '10:00',
  servico: { nome: 'Pé e Mão', valor: '55.00' },
  profissional: { nome: 'Ana' },
  cliente: { nome: 'Maria Silva' },
  mensagemConfirmacao:
    'Olá, Maria Silva! Seu agendamento de Pé e Mão com Ana está confirmado para 05/12 às 09:00. Clara Gomes Studio',
};

export const usuarioAdmin: Usuario = {
  id: 'u1',
  email: 'admin@exemplo.com',
  nome: 'Clara',
  papel: 'ADMIN',
  profissionalId: null,
};

export const usuarioProfissional: Usuario = {
  id: 'u2',
  email: 'ana@exemplo.com',
  nome: 'Ana',
  papel: 'PROFISSIONAL',
  profissionalId: 'p1',
};

/** Números do protótipo (Tela 4): Ana 3 × R$ 55; Juliana 1 × R$ 65. */
export const balancoPrototipo: Balanco = {
  data: '2026-12-05',
  percentualComissao: '40.00',
  totalRecebido: '230.00',
  caixaSalao: '138.00',
  totalRepasses: '92.00',
  repasses: [
    { profissional: { id: 'p1', nome: 'Ana', funcao: 'Manicure' }, atendimentos: 3, valor: '66.00' },
    { profissional: { id: 'p2', nome: 'Juliana', funcao: 'Estética' }, atendimentos: 1, valor: '26.00' },
  ],
};

export const agendaPrototipo: Agenda = {
  data: '2026-12-05',
  itens: [
    {
      tipo: 'AGENDAMENTO',
      id: 'a1',
      hora: '09:00',
      horaFim: '10:00',
      status: 'PENDENTE',
      cliente: { nome: 'Maria Silva', whatsapp: '5583999990000' },
      servico: { nome: 'Pé e Mão', valor: '55.00' },
      profissional: { id: 'p1', nome: 'Ana' },
    },
    {
      tipo: 'AGENDAMENTO',
      id: 'a2',
      hora: '10:00',
      horaFim: '11:00',
      status: 'CONCLUIDO',
      cliente: { nome: 'Luiza Dias', whatsapp: '5583988880000' },
      servico: { nome: 'Corte', valor: '60.00' },
      profissional: { id: 'p3', nome: 'Clara' },
    },
    {
      tipo: 'BLOQUEIO',
      id: 'b1',
      hora: '12:00',
      horaFim: '13:00',
      motivo: 'Almoço',
      profissional: { id: 'p1', nome: 'Ana' },
    },
  ],
  ociosos: [{ profissional: { id: 'p1', nome: 'Ana' }, minutosLivres: 360, intervalos: [{ inicio: '14:00', fim: '19:00' }] }],
};

/** Simula um erro do axios com status HTTP e corpo { erro }. */
export function erroHttp(status: number, erro = 'Erro'): Error {
  return Object.assign(new Error(`HTTP ${status}`), {
    isAxiosError: true,
    response: { status, data: { erro } },
  });
}

/** Caixa fictício da Ana (L28): 3 × R$ 22,00 de comissão e um saque de R$ 30,00 em análise. */
export const caixaAna: CaixaProfissional = {
  profissional: { id: 'p1', nome: 'Ana', funcao: 'Manicure', ativo: true },
  totalCreditos: '66.00',
  totalPago: '0.00',
  saldo: '66.00',
  emAberto: '30.00',
  disponivel: '36.00',
  extrato: [
    {
      tipo: 'SAQUE',
      id: 'sq1',
      data: '2026-12-05T20:00:00.000Z',
      profissional: { id: 'p1', nome: 'Ana', funcao: 'Manicure' },
      valor: '30.00',
      status: 'SOLICITADO',
      forma: null,
      observacao: 'Pix na chave cadastrada',
      solicitadoEm: '2026-12-05T20:00:00.000Z',
      decididoEm: null,
      decididoPor: null,
    },
    { tipo: 'CREDITO', id: 'ag1', data: '2026-12-05T18:00:00.000Z', descricao: 'Pé e Mão', valor: '22.00', valorServico: '55.00' },
  ],
};

export const saquePendente: Saque = {
  id: 'sq1',
  profissional: { id: 'p1', nome: 'Ana', funcao: 'Manicure' },
  valor: '30.00',
  status: 'SOLICITADO',
  forma: null,
  observacao: 'Pix na chave cadastrada',
  solicitadoEm: '2026-12-05T20:00:00.000Z',
  decididoEm: null,
  decididoPor: null,
};

export const visaoGeralCaixa: VisaoGeralCaixa = {
  profissionais: [
    { profissional: { id: 'p1', nome: 'Ana', funcao: 'Manicure', ativo: true }, totalCreditos: '66.00', totalPago: '0.00', saldo: '66.00', emAberto: '30.00', disponivel: '36.00' },
    { profissional: { id: 'p2', nome: 'Beatriz', funcao: 'Manicure', ativo: true }, totalCreditos: '0.00', totalPago: '0.00', saldo: '0.00', emAberto: '0.00', disponivel: '0.00' },
  ],
  pendentes: [saquePendente],
};
