# 02 — Requisitos, Histórias de Usuário e Backlog

> **Natureza deste documento:** consolidação fiel da Entrega 1, com os IDs originais preservados. A matriz de rastreabilidade (seção 6) apenas cruza itens já existentes nos PDFs. Lacunas e propostas estão em [06-lacunas-e-decisoes.md](06-lacunas-e-decisoes.md).
>
> Fonte: [Especificação de Requisitos](<entregas/Entrega 1/Especificação_de_Requisitos.pdf>) · [Histórias de Usuário](<entregas/Entrega 1/Histórias_de_Usuário.pdf>) · [Product Backlog](<entregas/Entrega 1/Product_Backlog.pdf>) · [Diagramas de Modelagem](<entregas/Entrega 2/Diagramas_de_Modelagem.pdf>) · [Protótipos de Interface](<entregas/Entrega 2/Protótipos_de-Interface.pdf>)

## 1. Requisitos Funcionais (RF)

| ID | Descrição |
|---|---|
| **RF01** | O sistema deve permitir que clientes realizem **autoagendamentos online** selecionando o serviço, o profissional e o horário disponível. |
| **RF02** | O sistema deve permitir **gerenciar (CRUD) o catálogo de serviços**, incluindo nome, duração (em minutos) e valor. |
| **RF03** | O sistema deve permitir o **cadastro de profissionais** do estabelecimento, vinculando-os aos serviços que prestam. |
| **RF04** | O sistema deve gerenciar uma **agenda central**, bloqueando automaticamente horários já ocupados para evitar marcações duplas. |
| **RF05** | O sistema deve enviar **lembretes e confirmações automáticas via WhatsApp** para os clientes agendados. |
| **RF06** | O sistema deve **calcular automaticamente a distribuição financeira** de cada serviço (comissão) e registrar a entrada no caixa. |
| **RF07** | O sistema deve gerar **relatórios básicos**: faturamento do dia, serviços mais vendidos e horários ociosos. |

## 2. Requisitos Não Funcionais (RNF)

| ID | Categoria | Descrição |
|---|---|---|
| **RNF01** | Usabilidade / Responsividade | Interface **Mobile First**, com excelente usabilidade em smartphones — a equipe do salão opera 100% via celular. |
| **RNF02** | Disponibilidade | Sistema disponível **24 horas por dia**, permitindo agendamentos fora do horário comercial. |
| **RNF03** | Integração | Comunicação de mensagens via integração segura com **API oficial ou confiável do WhatsApp**. |
| **RNF04** | Desempenho | Verificação de horários disponíveis em **tempo real**, evitando concorrência de acessos simultâneos na mesma vaga. |

## 3. Regras de Negócio (RN)

| ID | Nome | Regra |
|---|---|---|
| **RN01** | Horário de Funcionamento | Agendamentos só no intervalo de funcionamento: **segunda a sábado, das 08:30 às 19:00**. **Domingos e feriados bloqueados** por padrão. |
| **RN02** | Política de Comissões | Todo serviço executado e pago tem seu **valor líquido** dividido: **60% para o caixa do estabelecimento** e **40% para o profissional** que realizou o atendimento. |
| **RN03** | Política de Lembretes | Disparo automático de confirmação de presença via WhatsApp, por padrão, com **1 dia (24 horas) de antecedência** ao horário marcado. |
| **RN04** | Regra de Agendamento | Clientes novos ou **sem preferência** são atribuídos ao **primeiro profissional livre** na grade; se o cliente **escolher um profissional**, a busca de horário fica restrita à grade daquele profissional. |

## 4. Histórias de Usuário (US)

### US01 — Autoagendamento pelo Cliente

> "Como **cliente** do estúdio, eu quero visualizar os horários disponíveis e agendar um serviço de forma autônoma, para não precisar esperar o atendimento manual via WhatsApp."

Critérios de aceitação:

- [ ] O cliente deve poder selecionar a **categoria** e o **serviço** desejado.
- [ ] O cliente deve visualizar um **calendário** com os dias e horários livres.
- [ ] O sistema **não pode permitir** marcação em horário de **almoço já bloqueado** ou **fora do expediente**.
- [ ] O cliente deve receber uma **tela de confirmação** após finalizar o agendamento.

### US02 — Gestão da Agenda Diária

> "Como **proprietária**, eu quero visualizar a agenda completa do dia na tela do meu celular, para gerenciar a ocupação dos profissionais e administrar encaixes."

Critérios de aceitação:

- [ ] Interface **totalmente otimizada** para telas de smartphone.
- [ ] A agenda deve identificar claramente os **horários ocupados** e os **períodos ociosos**.
- [ ] A proprietária deve poder **filtrar a agenda por profissional**.

### US03 — Notificações Automáticas

> "Como **cliente**, eu quero receber lembretes automáticos no meu WhatsApp, para não esquecer meu compromisso e diminuir as faltas do estúdio."

Critérios de aceitação:

- [ ] O sistema deve **integrar-se à API do WhatsApp**.
- [ ] A mensagem deve ser enviada **exatamente 1 dia antes** do horário marcado.
- [ ] A mensagem deve conter **nome do cliente, serviço, data, horário e profissional**.

### US04 — Cálculo de Comissões (Balanço Diário)

> "Como **proprietária**, eu quero que o sistema calcule automaticamente a distribuição dos valores, para não precisar somar manualmente a comissão no fim do dia."

Critérios de aceitação:

- [ ] Ao marcar um serviço como **"Concluído/Pago"**, o sistema registra a entrada financeira.
- [ ] O sistema aplica automaticamente a divisão **parametrizada (60% salão / 40% profissional)**.
- [ ] A tela de balanço exibe o **total devido ao caixa** e o **montante a repassar a cada funcionário**.

### US05 — Manutenção de Serviços e Preços

> "Como **proprietária**, eu quero gerenciar o catálogo de serviços, alterando preços ou duração, para manter o agendamento atualizado para os clientes."

Critérios de aceitação:

- [ ] Acesso **restrito ao perfil de Administrador** (Proprietária).
- [ ] Capacidade de **adicionar** novo serviço, **editar valor** (ex.: reajuste de R$ 35 para R$ 40) e **tempo estimado**.

## 5. Product Backlog (priorizado)

| ID | Funcionalidade | Prioridade | Escopo |
|---|---|---|---|
| **PB-01** | Interface web pública responsiva para agendamento online pelo próprio cliente | 1 | **MVP (Essencial)** |
| **PB-02** | Módulo de Agenda Administrativa com bloqueio de conflitos de horários em tempo real | 2 | **MVP (Essencial)** |
| **PB-03** | Cadastro e gerenciamento de Profissionais e seus respectivos horários de trabalho | 3 | **MVP (Essencial)** |
| **PB-04** | Cadastro e gerenciamento de Serviços (nome, preço, duração em minutos) | 4 | **MVP (Essencial)** |
| **PB-05** | Integração com API de WhatsApp para envio automático de lembretes (24h de antecedência) | 5 | **MVP (Essencial)** |
| **PB-06** | Fechamento de caixa diário com cálculo automático de comissões (60% Salão / 40% Profissional) | 6 | **MVP (Essencial)** |
| **PB-07** | Banco de dados com cadastro detalhado de Clientes e histórico de serviços realizados | 7 | Desejável |
| **PB-08** | Dashboard visual para a proprietária com relatórios de horários ociosos e serviços mais rentáveis | 8 | Desejável |
| **PB-09** | Disparo de mensagens em massa para clientes ausentes ou promoções de aniversário | 9 | Futuro |
| **PB-10** | Gestão e controle de estoque de produtos consumíveis (esmaltes, ceras, cremes) | 10 | Futuro |
| **PB-11** | Recebimento de pagamentos antecipados online (cartão/PIX) no autoagendamento | 11 | Futuro |

## 6. Matriz de rastreabilidade

Cruzamento entre os artefatos das Entregas 1 e 2 (casos de uso em [04-modelagem-e-dados.md](04-modelagem-e-dados.md); telas em [05-prototipos-interface.md](05-prototipos-interface.md)).

| RF | História | Backlog | Regras / RNF | Caso de uso (ator) | Tela do protótipo |
|---|---|---|---|---|---|
| RF01 — Autoagendamento | US01 | PB-01 | RN01, RN04, RNF01, RNF02 | Consultar catálogo; Realizar autoagendamento (Cliente) | 1 — Agendamento; 2 — Confirmação |
| RF02 — CRUD de serviços | US05 | PB-04 | — | Gerenciar Serviços, Preços e Profissionais (Proprietária) | — (sem tela) |
| RF03 — Profissionais × serviços | — (sem US) | PB-03 | RN04 | Gerenciar Serviços, Preços e Profissionais (Proprietária) | — (sem tela) |
| RF04 — Agenda central sem conflitos | US02 (e critério de bloqueio da US01) | PB-02 | RN01, RNF04 | Acompanhar Agenda Diária (Proprietária); Acessar agenda filtrada (Profissional) | 3 — Agenda Diária |
| RF05 — Lembretes WhatsApp | US03 | PB-05 | RN03, RNF03 | Receber confirmação e lembretes (Cliente) | 2 — Confirmação (prévia da mensagem) |
| RF06 — Comissão e caixa | US04 | PB-06 | RN02 | Registrar pagamentos e ver finanças (Proprietária); Ver comissões diárias (Profissional) | 4 — Painel Financeiro |
| RF07 — Relatórios básicos | US02 (parcial: períodos ociosos) | PB-08 | — | Visualizar painel de finanças (Proprietária) | 4 — Painel Financeiro (parcial) |
| — | — | PB-07 | — | — | — |
| — | — | PB-09, PB-10, PB-11 (Futuro) | — | — | — |

Observações factuais da matriz (tratadas em [06](06-lacunas-e-decisoes.md)):

- RF03 não possui história de usuário própria nem tela no protótipo.
- RF07 é requisito funcional, mas o item correspondente do backlog (PB-08) está classificado como **Desejável**.
- PB-07 (cadastro detalhado de clientes) não tem RF correspondente; a tabela `clientes` existe no modelo de dados.

---

Anterior: [01 — Visão](01-visao-e-contexto.md) · Próximo: [03 — Arquitetura e Stack](03-arquitetura-e-stack.md)
