# 06 — Lacunas, Inconsistências e Decisões em Aberto

> **Natureza deste documento:** **análise e propostas geradas com apoio de IA (Claude Code) a partir dos PDFs, pendentes de validação pela equipe** (não é conteúdo das Entregas 1 e 2). Cada lacuna aponta onde o problema aparece nos artefatos entregues, o impacto e uma proposta. **Nenhuma proposta vale como decisão até ser registrada na seção [Registro de decisões](#registro-de-decisões).**
>
> Base: documentos [01](01-visao-e-contexto.md)–[05](05-prototipos-interface.md) e enunciados das [Entrega 3](<entregas/Entrega 3/enunciado-entrega-3.md>) e [Entrega 4](<entregas/Entrega 4/enunciado-entrega-4.md>).

## Como usar

- **Prioridade:** **Crítico** (impede o MVP) · **Alto** (afeta regra de negócio, segurança ou entrega) · **Médio** (qualidade/consistência) · **Baixo** (melhoria).
- **Decidir até:** momento em que a decisão precisa estar tomada — `E3-início` (antes de codar), `E3` (durante a Entrega 3) ou `E4`.
- Ao decidir, preencha o [Registro de decisões](#registro-de-decisões). As decisões alimentam o `Registro_de_Utilização_da_IA.pdf` (E3) e a arguição da apresentação final (E4).

## Resumo

| ID | Lacuna | Prioridade | Decidir até |
|---|---|---|---|
| [L01](#l01--sem-usuários-e-autenticação) | Sem usuários e autenticação | **Crítico** | E3-início |
| [L02](#l02--sem-vínculo-profissional--serviço) | Sem vínculo profissional × serviço | **Crítico** | E3-início |
| [L03](#l03--sem-horários-de-trabalho-dos-profissionais) | Sem horários de trabalho dos profissionais | Alto | E3-início |
| [L04](#l04--sem-bloqueios-almoço-feriados-folgas) | Sem bloqueios (almoço, feriados, folgas) | Alto | E3-início |
| [L05](#l05--status-do-agendamento-insuficiente) | Status do agendamento insuficiente | Alto | E3-início |
| [L06](#l06--fechamentocaixa-sem-tabela) | `FechamentoCaixa` sem tabela | Médio | E3 |
| [L07](#l07--divergências-entre-uml-e-modelo-de-dados) | Divergências entre UML e modelo de dados | Médio | E3-início |
| [L08](#l08--serviço-sem-categoria) | Serviço sem categoria | Médio/Baixo | E3 |
| [L09](#l09--fila-de-notificações-sem-persistência) | Fila de notificações sem persistência | Alto | E3 |
| [L10](#l10--agendamento-sem-horário-de-término) | Agendamento sem horário de término | Alto | E3-início |
| [L11](#l11--concorrência-índice-único-não-impede-sobreposição) | Concorrência: índice único não impede sobreposição | Alto | E3-início |
| [L12](#l12--provedor-de-whatsapp-indefinido) | Provedor de WhatsApp indefinido | Alto | E3-início |
| [L13](#l13--valor-líquido-indefinido-rn02) | "Valor líquido" indefinido (RN02) | Médio | E3 |
| [L14](#l14--rn04-primeiro-profissional-livre-ambíguo) | RN04 "primeiro profissional livre" ambíguo | Médio | E3 |
| [L15](#l15--grade-de-horários-e-fuso-indefinidos) | Grade de horários e fuso indefinidos | Médio | E3-início |
| [L16](#l16--protótipo-sem-nome-do-cliente) | Protótipo sem nome do cliente | Médio | E3 |
| [L17](#l17--dois-repositórios--entrega-com-uma-url) | Dois repositórios × entrega com uma URL | **Alto** | E3-início |
| [L18](#l18--typescript-citado-mas-não-adotado) | TypeScript citado, mas não adotado | Médio | E3-início |
| [L19](#l19--lgpd-consentimento-e-segredos) | LGPD, consentimento e segredos | Alto | E3 |
| [L20](#l20--telas-não-prototipadas) | Telas não prototipadas | Médio | E3 |
| [L21](#l21--rf07-requisito--pb-08-desejável) | RF07 (requisito) × PB-08 (desejável) | Médio | E3 |
| [L22](#l22--agendamento-com-whatsapp-de-terceiros) | Agendamento com WhatsApp de terceiros | Baixo | E4 |
| [L23](#l23--resposta-do-cliente-ao-lembrete) | Resposta do cliente ao lembrete | Médio | E3 |
| [L24](#l24--dependências-ausentes) | Dependências ausentes (inclui testes) | Médio | E3-início |
| [L25](#l25--mysql2-dispensável-com-prisma) | `mysql2` dispensável com Prisma | Baixo | E3-início |
| [L26](#l26--hospedagem-da-entrega-4) | Hospedagem da Entrega 4 | Alto | E4 (avaliar já na E3) |
| [L27](#l27--geração-dos-pdfs-exigidos) | Geração dos PDFs exigidos | Médio | E3 |
| [L28](#l28--pedidos-de-saque-do-profissional) | Pedidos de saque do profissional | Médio | E4 |

---

## Detalhamento

### L01 — Sem usuários e autenticação

- **Onde aparece:** Visão ("área administrativa segura"); US05 ("acesso restrito ao perfil de Administrador"); Arquitetura (backend "autentica usuários"); casos de uso do Profissional (agenda filtrada e comissões próprias). O [modelo de dados](04-modelagem-e-dados.md) não tem tabela de usuários.
- **Impacto:** sem isso não há área administrativa nem visão do profissional — bloqueia US02, US04, US05.
- **Proposta:** tabela `usuarios` (`id`, `email` UNIQUE, `senha_hash`, `papel` ∈ {`ADMIN`, `PROFISSIONAL`}, `profissional_id` FK opcional e UNIQUE, `ativo`, `criado_em`). Senha com **bcrypt**; autenticação **JWT** enviada no header `Authorization: Bearer` (mais simples com front e API em domínios diferentes — ver L26); expiração curta; middleware de autorização por papel. Cliente final **não** faz login (link público).

### L02 — Sem vínculo profissional × serviço

- **Onde aparece:** RF03 ("vinculando-os aos serviços que prestam"); RN04 (atribuição depende de quem presta o serviço). O modelo não tem tabela associativa.
- **Impacto:** impossível filtrar profissionais por serviço no autoagendamento.
- **Proposta:** tabela `profissional_servicos` (`profissional_id`, `servico_id`, PK composta).

### L03 — Sem horários de trabalho dos profissionais

- **Onde aparece:** PB-03 ("Profissionais e seus respectivos horários de trabalho"). Modelo não tem a estrutura.
- **Impacto:** a grade disponível seria igual para todos, o que não reflete a operação.
- **Proposta:** tabela `horarios_trabalho` (`profissional_id`, `dia_semana` 1–6, `hora_inicio`, `hora_fim`, `intervalo_inicio`, `intervalo_fim`), sempre dentro da janela da RN01. O intervalo cobre o **almoço recorrente**.

### L04 — Sem bloqueios (almoço, feriados, folgas)

- **Onde aparece:** US01 ("horário de almoço já bloqueado"); Tela 3 ("12:00 - Almoço / Horário Bloqueado"); RN01 ("feriados são bloqueados por padrão").
- **Impacto:** RN01 e US01 não podem ser cumpridas.
- **Proposta:** almoço recorrente em `horarios_trabalho` (L03); bloqueios pontuais em `bloqueios` (`profissional_id` opcional — nulo = salão inteiro —, `inicio`, `fim`, `motivo`); feriados em `feriados` (`data` UNIQUE, `descricao`), com seed dos feriados nacionais do ano.

### L05 — Status do agendamento insuficiente

- **Onde aparece:** `agendamentos.status` só aceita `PENDENTE` e `CONCLUIDO`; a Visão trata de **faltas e cancelamentos**; a US04 fala em "Concluído/Pago"; a RN03 fala em **confirmação de presença**.
- **Impacto:** não há como registrar no-show (problema central do projeto), cancelamento ou confirmação.
- **Proposta:** enum `PENDENTE` → `CONFIRMADO` → `CONCLUIDO` (= pago, gera entrada financeira), além de `CANCELADO` e `NAO_COMPARECEU`. Ocupam a agenda: `PENDENTE`, `CONFIRMADO`, `CONCLUIDO`. Somente `CONCLUIDO` entra no balanço.

### L06 — `FechamentoCaixa` sem tabela

- **Onde aparece:** classe `FechamentoCaixa` (UML) e "Transações" (Arquitetura); o modelo guarda apenas `comissao_prof` por agendamento.
- **Impacto:** indefinição sobre como o balanço diário é produzido e se o dia pode ser "fechado".
- **Proposta (MVP):** balanço calculado por **agregação** dos agendamentos `CONCLUIDO` do dia (`SUM(valor_final)`, `SUM(comissao_prof)` por profissional) — sem redundância. Opcional: tabela `fechamentos_caixa` (`data` UNIQUE, totais, `fechado_por`, `fechado_em`) para congelar o dia. Como a US04 pede divisão **parametrizada**, guardar também `percentual_comissao` no agendamento (congelado no ato, como `valor_final`).

### L07 — Divergências entre UML e modelo de dados

- **Onde aparece:** ver tabela em [04 §4](04-modelagem-e-dados.md#4-diferenças-factuais-entre-a-uml-e-o-modelo-de-dados).
- **Impacto:** código gerado a partir da UML ficaria inconsistente com o banco; `Float` gera erro de arredondamento em dinheiro.
- **Proposta:** o **schema Prisma** passa a ser a fonte de verdade: `Decimal` (`@db.Decimal(10,2)`) para valores, `profissionalId` no agendamento, nome único `duracaoMinutos` (mapeado com `@map`). Atualizar a UML na documentação da E4.

### L08 — Serviço sem categoria

- **Onde aparece:** US01 ("selecionar a categoria e o serviço"); `servicos` não tem categoria; a Tela 1 também não mostra categoria.
- **Proposta:** coluna `categoria` (ex.: Unhas, Cabelo, Estética) em `servicos`, ou tabela `categorias` se for preciso gerenciar. Para o MVP, a coluna basta.

### L09 — Fila de notificações sem persistência

- **Onde aparece:** Arquitetura ("fila assíncrona de reenvio"); RN03/US03 (lembrete 24h); RF05 ("lembretes **e confirmações**").
- **Impacto:** sem registro, não há reenvio, auditoria nem garantia de não duplicar mensagens.
- **Proposta:** tabela `notificacoes` (`agendamento_id`, `tipo` ∈ {`CONFIRMACAO`, `LEMBRETE_24H`}, `status` ∈ {`PENDENTE`, `ENVIADA`, `FALHOU`}, `tentativas`, `agendar_para`, `enviada_em`, `erro`, `id_mensagem_provedor`), UNIQUE(`agendamento_id`, `tipo`) para idempotência. Um job (cron) a cada poucos minutos envia as vencidas e reagenda falhas com limite de tentativas.

### L10 — Agendamento sem horário de término

- **Onde aparece:** `agendamentos` guarda só `data_hora`; a duração está em `servicos` e pode mudar (US05).
- **Impacto:** não é possível verificar sobreposição de forma confiável (RF04), e alterar a duração de um serviço afetaria agendamentos antigos.
- **Proposta:** `inicio` e `fim` (ou `duracao_minutos` congelada) no agendamento, calculados no ato da reserva — mesmo princípio do `valor_final`.

### L11 — Concorrência: índice único não impede sobreposição

- **Onde aparece:** RNF04; mitigação da Arquitetura ("restrições de integridade no MySQL + controle transacional").
- **Impacto:** um índice UNIQUE(`profissional_id`, `data_hora`) só barra reservas com o **mesmo início**; 09:00–10:00 e 09:30–10:30 passariam. O MySQL não tem *exclusion constraint*.
- **Proposta:** transação interativa do Prisma: (1) `SELECT ... FOR UPDATE` na linha do profissional (serializa reservas por profissional); (2) verificar sobreposição `inicio < :novoFim AND fim > :novoInicio` entre agendamentos ativos; (3) inserir; (4) commit. Manter o UNIQUE como defesa extra. **Criar caso de teste de concorrência** (duas requisições simultâneas → uma sucesso, uma `409 Conflict`).

### L12 — Provedor de WhatsApp indefinido

- **Onde aparece:** RNF03 ("API oficial ou confiável"); RF05; PB-05.
- **Impacto:** é o diferencial do projeto e depende de conta/configuração externa.
- **Opções:**

| Opção | Prós | Contras |
|---|---|---|
| **WhatsApp Cloud API (Meta, oficial)** | Atende "oficial"; número de teste para desenvolvimento | Exige conta Meta Business, **templates aprovados** para mensagens iniciadas pela empresa e cadastro dos números de teste |
| Provedor parceiro oficial (ex.: Twilio) | SDK simples, sandbox | Custo por mensagem; sandbox com restrições |
| Bibliotecas não oficiais (WhatsApp Web) | Rápido de testar | Viola termos de uso, risco de bloqueio do número — **não atende RNF03** |
| **Provedor simulado (mock)** | Testes e demonstração sem dependência externa | Não envia de fato |

- **Proposta:** interface `ProvedorMensagens` no backend com duas implementações — `MetaCloudProvider` (produção/demonstração) e `ConsoleProvider` (desenvolvimento e testes automatizados) — escolhida por variável de ambiente. Isola a dependência externa (inversão de dependência) e garante que os testes não disparem mensagens reais.

### L13 — "Valor líquido" indefinido (RN02)

- **Onde aparece:** RN02 ("valor líquido dividido 60/40").
- **Impacto:** se houver taxa de cartão ou desconto, o cálculo muda.
- **Proposta:** no MVP, valor líquido = `valor_final` (preço congelado). Confirmar com a Clara se taxas de maquininha devem ser descontadas antes do rateio; se sim, adicionar `forma_pagamento` e `taxa` no registro de pagamento.

### L14 — RN04 "primeiro profissional livre" ambíguo

- **Onde aparece:** RN04; Tela 1 ("Profissional: Qualquer").
- **Impacto:** resultado não determinístico e difícil de testar.
- **Proposta:** candidatos = profissionais **ativos**, que **prestam o serviço** (L02), com o intervalo livre (L03/L04/L10). Desempate por **ordem fixa de cadastro** (campo `ordem`) — determinístico e testável. Alternativa: menor número de atendimentos no dia (balanceia a carga).

### L15 — Grade de horários e fuso indefinidos

- **Onde aparece:** RN01 (08:30–19:00); Tela 1 (09:00, 10:00, 14:30).
- **Impacto:** a geração dos horários disponíveis precisa dessas regras.
- **Proposta:** intervalos de **30 minutos** (compatível com 08:30 e 14:30 do protótipo); o serviço precisa **terminar até 19:00**; não oferecer horários no passado nem com antecedência mínima menor que X minutos (definir). Datas gravadas em **UTC** e exibidas no fuso do estabelecimento (UTC−3; confirmar a cidade para escolher o identificador IANA).

### L16 — Protótipo sem nome do cliente

- **Onde aparece:** Tela 1 só pede WhatsApp; `clientes.nome` é NOT NULL; a US03 exige o nome na mensagem; a mensagem da Tela 2 não traz nome nem profissional.
- **Proposta:** incluir campo **Nome** na Tela 1; identificar o cliente pelo WhatsApp (UNIQUE) e reaproveitar o cadastro em agendamentos seguintes; ajustar o modelo da mensagem para conter nome, serviço, data, horário e profissional (US03).

### L17 — Dois repositórios × entrega com uma URL

- **Onde aparece:** [Estrutura Técnica](03-arquitetura-e-stack.md#51-repositórios-e-versionamento-como-definido-na-entrega-2) define `equipe-fm/clara-gomes-web` e `equipe-fm/clara-gomes-api`; a [Entrega 3](<entregas/Entrega 3/enunciado-entrega-3.md>) pede **"URL para o repositório no GitHub"** com `TestCasePlan.md` e `Registro_de_Utilização_da_IA.pdf` "dentro do seu projeto". A pasta atual não é um repositório git.
- **Proposta:** **monorepo único** com npm workspaces, registrado como desvio consciente da Entrega 2 (a separação front/back é mantida em pastas):

```text
clara-gomes-studio/
├── apps/
│   ├── web/      # React + Vite + Tailwind (SPA)
│   └── api/      # Node.js + Express + Prisma
├── docs/         # esta documentação
├── TestCasePlan.md                      # Entrega 3
├── Registro_de_Utilização_da_IA.pdf     # Entrega 3
├── README.md                            # Entrega 4
├── Manual_do_Usuário.pdf                # Entrega 4
├── Relatório_de_Utilização_de_IA.pdf    # Entrega 4
└── CLAUDE.md
```

### L18 — TypeScript citado, mas não adotado

- **Onde aparece:** Arquitetura ("o Prisma [...] mapeando o banco para TypeScript"); as dependências da Estrutura Técnica não incluem `typescript`.
- **Proposta:** adotar **TypeScript** no front e na API (tipos gerados pelo Prisma, menos erros em regras de negócio). Se a equipe preferir JavaScript pelo prazo, registrar a decisão e remover a menção da documentação final.

### L19 — LGPD, consentimento e segredos

- **Onde aparece:** coleta de nome e WhatsApp na área pública; envio de mensagens ao cliente; nenhum artefato trata privacidade.
- **Impacto:** dado pessoal sem base legal registrada; a Meta também exige **opt-in** para mensagens.
- **Proposta:**
  - Checkbox de consentimento na Tela 1 (finalidade: agendamento e lembretes via WhatsApp) + link para aviso de privacidade curto.
  - Minimização: coletar só nome e WhatsApp.
  - Exclusão de dados do cliente a pedido (rotina administrativa).
  - **Segredos** (URL do banco, `JWT_SECRET`, token do WhatsApp) apenas em `.env`, **nunca commitados**; versionar só `.env.example`; `.gitignore` desde o primeiro commit.
  - Logs sem dados pessoais completos; seeds e evidências de teste com **dados fictícios**.

### L20 — Telas não prototipadas

- **Onde aparece:** o protótipo cobre 4 telas; não há login, CRUD de serviços (US05), cadastro de profissionais/horários (RF03/PB-03), visão do profissional nem relatórios (RF07).
- **Proposta:** criar essas telas seguindo a identidade visual observada em [05](05-prototipos-interface.md#identidade-visual-observada) (cabeçalho azul-marinho, cartões com borda lateral, Mobile First).

### L21 — RF07 (requisito) × PB-08 (desejável)

- **Onde aparece:** RF07 exige relatórios básicos; PB-08 (dashboard de relatórios) está como **Desejável**.
- **Proposta:** na E3, entregar a versão **simples** de RF07 (faturamento do dia já está no Painel Financeiro; "serviços mais vendidos" e "horários ociosos" como listas). Dashboard visual (gráficos) fica como desejável.

### L22 — Agendamento com WhatsApp de terceiros

- **Onde aparece:** área pública sem autenticação do cliente.
- **Proposta:** MVP: limite de requisições por IP/número e lembrete funcionando como verificação implícita. Futuro: código de verificação (OTP) via WhatsApp.

### L23 — Resposta do cliente ao lembrete

- **Onde aparece:** RN03 ("confirmação de presença"); Arquitetura ("webhooks"). Não está definido se o sistema processa a resposta do cliente.
- **Proposta:** MVP: envio apenas (saída). Se houver tempo: webhook de entrada que interpreta "1 = confirmo / 2 = cancelo" e atualiza o status (L05) — demonstra integração bidirecional.

### L24 — Dependências ausentes

- **Onde aparece:** [lista de dependências](03-arquitetura-e-stack.md#53-dependências-principais) da Entrega 2.
- **Proposta (complementos, mantendo as versões majoritárias da Entrega 2):**

| Necessidade | Pacote sugerido | Onde |
|---|---|---|
| Build/dev server do React | `vite` + `@vitejs/plugin-react` | web |
| Autenticação | `jsonwebtoken`, `bcryptjs` | api |
| Validação de entrada | `zod` | api (e web) |
| Agendamento dos lembretes | `node-cron` | api |
| Datas e fuso | `date-fns` + `date-fns-tz` (ou `dayjs`) | api e web |
| Segurança HTTP | `helmet`, `express-rate-limit` | api |
| **Testes (exigência da E3)** | `vitest` + `supertest` (API); `vitest` + `@testing-library/react` (web) | api e web |
| TypeScript (se L18 aprovado) | `typescript`, `tsx`, `@types/*` | api e web |

### L25 — `mysql2` dispensável com Prisma

- **Onde aparece:** dependências do backend.
- **Proposta:** o Prisma 5 usa engine própria e não precisa do `mysql2`. Remover, ou justificar se houver uso fora do Prisma.

### L26 — Hospedagem da Entrega 4

- **Onde aparece:** [Entrega 4](<entregas/Entrega 4/enunciado-entrega-4.md>) exige aplicação implantada "com acesso para avaliação"; RNF02 (24h).
- **Restrições:** a SPA é estática, mas a API precisa ficar **sempre ativa** para o cron de lembretes (L09) — serviços gratuitos que "dormem" quebram a RN03 —, e é preciso MySQL gerenciado.
- **Proposta:** **API + MySQL no Railway** (mesmo projeto, variáveis de ambiente no painel) e **SPA na Vercel** (ou também no Railway). Avaliar custos/créditos do plano no momento da implantação. Testar o deploy ainda na E3 para reduzir risco na E4.

### L27 — Geração dos PDFs exigidos

- **Onde aparece:** `Registro_de_Utilização_da_IA.pdf` (E3), `Manual_do_Usuário.pdf` e `Relatório_de_Utilização_de_IA.pdf` (E4).
- **Proposta:** manter a **fonte em Markdown** no repositório (`docs/ia/`, `docs/manual/`) e gerar os PDFs por script (ex.: `md-to-pdf` via `npm run docs:pdf`, ou `pandoc`), com os nomes de arquivo exatamente como pedidos nos enunciados. Facilita revisão por diff e atualização contínua.

### L28 — Pedidos de saque do profissional

- **Onde aparece:** Felipe pediu em 10/12/2026 que o profissional pudesse **pedir** o saque do valor acumulado. No caixa da issue #24, só a proprietária registra retiradas.
- **Decisão (issue #28):**
  - Nova tabela `pedidos_saque`, com status `PENDENTE` → `PAGO`, `RECUSADO` ou `CANCELADO`.
  - **Disponível** = saldo do caixa − pedidos pendentes. O crédito fica disponível assim que o atendimento é concluído, e o cálculo conta os atendimentos desde sempre.
  - O profissional pede qualquer valor até o disponível (parcial, sem valor mínimo) e pode cancelar enquanto o pedido está pendente.
  - A ADMIN **paga** em uma etapa: o pagamento grava uma `Retirada` ligada ao pedido. Ou a ADMIN **recusa**, informando o motivo.
  - A retirada de um pedido pago não pode ser excluída solta.
  - A retirada direta da issue #24 continua limitada ao saldo. Se ela consumir o saldo de um pedido pendente, o pagamento do pedido responde 409.
  - **Concorrência:** trava por profissional (`SELECT ... FOR UPDATE`, padrão da L11) ao pedir e ao pagar.
- **Alternativas descartadas:**
  - Crédito disponível só no dia seguinte.
  - Saque apenas do saldo total.
  - Aprovação em duas etapas.
  - Uma tabela `saques` paralela às `retiradas`: foi a primeira versão do PR #33, descartada quando o PR #25 entrou na `main`.

---

## Proposta consolidada de modelo de dados revisado

> **Proposta — a validar pela equipe antes de escrever o `schema.prisma`.** Incorpora L01–L10, L14 e L16. Campos de auditoria (`criado_em`, `atualizado_em`) omitidos no diagrama.

```mermaid
erDiagram
    CLIENTES ||--o{ AGENDAMENTOS : "realiza"
    PROFISSIONAIS ||--o{ AGENDAMENTOS : "atende"
    SERVICOS ||--o{ AGENDAMENTOS : "e agendado em"
    PROFISSIONAIS ||--o{ PROFISSIONAL_SERVICOS : "presta"
    SERVICOS ||--o{ PROFISSIONAL_SERVICOS : "e prestado por"
    PROFISSIONAIS ||--o{ HORARIOS_TRABALHO : "trabalha em"
    PROFISSIONAIS |o--o{ BLOQUEIOS : "tem"
    PROFISSIONAIS |o--o| USUARIOS : "acessa como"
    AGENDAMENTOS ||--o{ NOTIFICACOES : "gera"

    CLIENTES {
        char id PK
        varchar nome
        varchar whatsapp UK
        boolean consentimento_whatsapp
        timestamp data_cadastro
    }
    PROFISSIONAIS {
        char id PK
        varchar nome
        varchar funcao
        int ordem "desempate RN04"
        boolean ativo
    }
    SERVICOS {
        char id PK
        varchar nome
        varchar categoria
        decimal valor "DECIMAL(10,2)"
        int duracao_minutos
        boolean ativo
    }
    PROFISSIONAL_SERVICOS {
        char profissional_id PK
        char servico_id PK
    }
    USUARIOS {
        char id PK
        varchar email UK
        varchar senha_hash
        varchar papel "ADMIN ou PROFISSIONAL"
        char profissional_id FK "opcional"
        boolean ativo
    }
    HORARIOS_TRABALHO {
        char id PK
        char profissional_id FK
        int dia_semana "1 a 6"
        time hora_inicio
        time hora_fim
        time intervalo_inicio "almoco"
        time intervalo_fim
    }
    BLOQUEIOS {
        char id PK
        char profissional_id FK "nulo = salao inteiro"
        datetime inicio
        datetime fim
        varchar motivo
    }
    FERIADOS {
        date data PK
        varchar descricao
    }
    AGENDAMENTOS {
        char id PK
        char cliente_id FK
        char profissional_id FK
        char servico_id FK
        datetime inicio "UTC"
        datetime fim "UTC"
        decimal valor_final "preco congelado"
        decimal percentual_comissao "congelado, ex 40"
        decimal comissao_prof
        varchar status "PENDENTE CONFIRMADO CONCLUIDO CANCELADO NAO_COMPARECEU"
    }
    NOTIFICACOES {
        char id PK
        char agendamento_id FK
        varchar tipo "CONFIRMACAO ou LEMBRETE_24H"
        varchar status "PENDENTE ENVIADA FALHOU"
        int tentativas
        datetime agendar_para
        datetime enviada_em
    }
```

---

## Registro de decisões

Preencher conforme as decisões forem tomadas. Cada linha é evidência de **decisão técnica com intervenção humana** — exigida no Registro de IA (E3) e útil na arguição (E4).

| Data | Lacuna(s) | Decisão | Alternativas descartadas | Responsável |
|---|---|---|---|---|
| 2026-12-03 | L17 | Monorepo único (`apps/web` + `apps/api`, npm workspaces), público em `agenciasecreti/clara-gomes-studio` | Dois repositórios (Entrega 2) — a Entrega 3 pede uma URL | Felipe (aprovado) |
| 2026-12-03 | L18 | TypeScript no front e na API | JavaScript | Felipe (aprovado) |
| 2026-12-03 | L01–L05, L07, L08, L10 | Modelo de dados revisado conforme a proposta consolidada deste documento | Modelo original da Entrega 2 | Felipe (aprovado) |
| 2026-12-03 | L12 | Interface `ProvedorMensagens`: `ConsoleProvider` ativo em desenvolvimento/testes; adaptador da WhatsApp Cloud API (Meta) pronto para receber credenciais | Bibliotecas não oficiais | Felipe (aprovado) |
| 2026-12-03 | L06, L09, L11, L13, L14, L15, L16, L19, L24, L25 | Propostas deste documento **adotadas por padrão** para viabilizar a Entrega 3 (agregação no balanço; tabela `notificacoes`; lock por profissional + verificação de intervalo; valor líquido = `valor_final`; desempate por `ordem`; grade de 30 min com fuso fixo UTC−3; campo Nome; consentimento; dependências complementares; sem `mysql2`) | — | **A confirmar pela equipe** |
| 2026-12-03 | L20, L21, L22, L27 | Telas não prototipadas (login, cadastros de serviços e profissionais) feitas no mesmo padrão visual das Telas 1–4; relatórios básicos (RF07) entregues junto com o balanço; limite de requisições no login e na reserva pública; PDFs gerados do Markdown pelo script `scripts/gerar-pdf.mjs` | Deixar RF07 para depois (PB-08 "Desejável") | **A confirmar pela equipe** |
| 2026-12-03 | Identidade visual (desvio do protótipo da E2, [doc 05](05-prototipos-interface.md#identidade-visual-observada)) | Design system derivado da **logo oficial** do studio ([doc 10](10-design-system.md)): tokens `marca` (rosé), `grafite` e `creme` com contraste WCAG AA medido (`scripts/verificar-contraste.mjs`); neutros `stone`; títulos em Cormorant Garamond hospedada pelo app (`@fontsource`). Vale para todas as telas e substitui o "mesmo padrão visual das Telas 1–4" da linha L20 | Manter o azul-marinho do protótipo; usar o rosé da logo `#AA686A` direto no botão (4,29:1, reprova AA); paleta e fonte script genéricas sugeridas por ferramenta de UI; Google Fonts (envia IP do cliente a terceiros) | Felipe (aprovado) |
| 2026-12-10 | L26 | **Tudo no Railway**, num projeto com três serviços: MySQL gerenciado (só rede interna), api (sempre ativa, para o job de lembretes) e web (SPA estática servida pelo Railpack/Caddy). Deploy automático da `main`, migrations no pré-deploy e seed só manual. WhatsApp com `ConsoleProvider` no ambiente publicado até haver credenciais da Meta. Detalhes no [README](../README.md#implantação-railway) | SPA na Vercel (dois painéis para gerenciar); API servindo a SPA (muda o código e a arquitetura da E2) | Felipe (aprovado) |
| 2026-12-10 | L06 (ampliação) — issue #24 | **Caixa por profissional:** as comissões dos atendimentos concluídos acumulam dia a dia e a proprietária registra **retiradas** (pagamentos totais ou parciais). O saldo continua calculado por **agregação** (Σ `comissao_prof` − Σ retiradas). A tabela nova `retiradas` guarda só as saídas. **O saldo nunca pode ficar negativo:** retirada acima do saldo é recusada (409), com trava por profissional contra acessos simultâneos. Só o ADMIN registra e exclui; o profissional consulta o próprio caixa | Permitir adiantamento (saldo negativo) — descartado por Felipe; tabela de fechamento diário congelando os totais (redundante com a agregação); guardar o saldo numa coluna (risco de divergir dos lançamentos) | Felipe (pedido e regra do saldo); detalhes técnicos adotados pelo Claude Code, **a confirmar pela equipe** |
| 2026-12-10 | L28 — issue #28 | **Pedidos de saque:** o profissional pede um valor até o disponível (saldo − pedidos pendentes), parcial e sem mínimo, e pode cancelar enquanto o pedido está pendente. A ADMIN paga em uma etapa, o que gera uma retirada, ou recusa com motivo. Trava por profissional ao pedir e ao pagar | Crédito disponível só no dia seguinte; saque só do total; aprovação em duas etapas; tabela `saques` paralela às `retiradas` | Felipe (aprovado) |

---

Anterior: [05 — Protótipos](05-prototipos-interface.md) · Próximo: [07 — Plano da Entrega 3](07-plano-entrega-3.md)
