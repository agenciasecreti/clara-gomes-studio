# CLAUDE.md — Clara Gomes Studio

Guia para agentes de IA (Claude Code) que trabalham neste repositório. Responder e documentar sempre em **português brasileiro**.

## O que é este projeto

Projeto Integrador do curso de **ADS da Unifacisa** (equipe: Felipe Monteiro e Maurickson Xavier). O sistema é uma agenda web **Mobile First** para o salão de beleza Clara Gomes Studio, com:

- autoagendamento online;
- lembretes por WhatsApp;
- agenda sem conflitos;
- painel financeiro com comissões 60/40.

É um **trabalho acadêmico**, não um produto da SecreTI. Prefira soluções simples e explicáveis, porque os dois integrantes precisam defender cada decisão técnica na apresentação final (Entrega 4). Não superdimensione.

## Fonte de verdade: leia antes de implementar

1. [`docs/README.md`](docs/README.md): índice, status das entregas e mapa de artefatos.
2. [`docs/02-requisitos.md`](docs/02-requisitos.md): RF, RNF, RN, US e PB, com rastreabilidade.
3. [`docs/06-lacunas-e-decisoes.md`](docs/06-lacunas-e-decisoes.md): lacunas dos artefatos, propostas e o **Registro de decisões**.
4. [`docs/07-plano-entrega-3.md`](docs/07-plano-entrega-3.md) e [`docs/08-plano-entrega-4.md`](docs/08-plano-entrega-4.md): o que cada entrega exige.

**Regra:** se a tarefa tocar uma lacuna (L01–L27) que ainda não está no Registro de decisões, **pergunte antes** e não decida sozinho. Os PDFs em `docs/entregas/` são somente leitura.

## Stack aprovada na Entrega 2: não trocar

| Camada | Tecnologia |
|---|---|
| Web | React ^18.2, react-router-dom ^6.20, Tailwind ^3.3, axios ^1.6 |
| API | Node.js + Express ^4.18, cors, dotenv |
| Dados | MySQL + Prisma ^5 |
| Mensageria | API do WhatsApp |

Esta stack prevalece sobre as preferências gerais da SecreTI (Next.js/PostgreSQL).

## Regras de negócio dos artefatos entregues (obrigatórias)

| Regra | O que exige |
|---|---|
| **RN01** | Agendamentos só de **segunda a sábado, das 08:30 às 19:00**. Domingos e feriados ficam bloqueados por padrão. |
| **RN02** | O valor líquido de cada serviço executado e pago é dividido em **60% para o salão e 40% para o profissional**. Segundo a US04, a divisão é parametrizada. |
| **RN03** | Confirmação de presença por WhatsApp **24h antes** do horário. Pela US03, a mensagem traz nome do cliente, serviço, data, horário e profissional. |
| **RN04** | Se o cliente **não tiver preferência**, vai para o primeiro profissional livre na grade. Se escolher um profissional, a busca de horário se limita à grade dele. |
| **RF04 / RNF04** | O sistema bloqueia horários ocupados para evitar marcações duplas, com verificação em tempo real mesmo com acessos simultâneos. |
| **Modelo de dados** | Valores monetários em `DECIMAL(10,2)`, portanto `Decimal` no Prisma e nunca `Float`. `valor_final` congela o preço no momento do agendamento, e `comissao_prof` guarda 40% desse valor. |

## Estado das decisões (fonte: Registro de decisões do docs/06)

O [Registro de decisões](docs/06-lacunas-e-decisoes.md#registro-de-decisões) é a fonte da verdade. Confira-o antes de mudar qualquer ponto abaixo.

**Aprovadas por Felipe (2026-12-03), já implementadas:**

| Lacuna | Decisão |
|---|---|
| L17 | Monorepo `apps/web` + `apps/api` (npm workspaces), repositório público `agenciasecreti/clara-gomes-studio`. |
| L18 | TypeScript no front e na API. |
| L01–L05, L07, L08, L10 | Modelo revisado: usuários ADMIN/PROFISSIONAL com JWT, vínculo profissional–serviço, horários, bloqueios e feriados, novos status, `inicio`/`fim` congelados, categoria do serviço. |
| L12 | Interface `ProvedorMensagens`: `ConsoleProvider` em desenvolvimento e testes; adaptador da WhatsApp Cloud API (Meta) pronto. |
| L26 (2026-12-10) | Tudo no Railway: MySQL, api (sempre ativa) e web (SPA estática). Migrations no pré-deploy e seed só manual. Configuração no [README](README.md#implantação-railway). |
| Identidade visual | Design system derivado da logo ([`docs/10`](docs/10-design-system.md)), no lugar da identidade do protótipo da Entrega 2. |

**Adotadas por padrão na Entrega 3, ainda a confirmar pela equipe** (não reverter sem decisão; não ampliar sem registrar):

| Lacuna | Proposta adotada |
|---|---|
| L06 | Balanço calculado por agregação. Caixa por profissional (issue #24): tabela `retiradas`, saldo = comissões − retiradas, nunca negativo. Pedidos de saque do profissional (L28, issue #28): tabela `pedidos_saque`, disponível = saldo − pendentes; pagar gera uma retirada. |
| L09 | Tabela `notificacoes` como fila de reenvio. |
| L11 | Lock por profissional (`SELECT ... FOR UPDATE`) mais verificação de intervalo. |
| L13–L16 | Valor líquido = `valor_final`; RN04 só entre quem presta o serviço, desempate por `ordem`; grade de 30 min terminando até 19:00, fuso fixo UTC−3; campo Nome. |
| L19, L22 | Consentimento LGPD e limite de requisições na rota pública e no login. |
| L20, L21, L27 | Telas não prototipadas no padrão visual vigente; relatórios básicos (RF07); PDFs gerados do Markdown por `scripts/gerar-pdf.mjs`. |
| L24, L25 | Dependências complementares (Vite, JWT, bcrypt, zod, node-cron, Vitest, Supertest); sem `mysql2`. |

## Convenções de código

- **API:** Controller → Service → Repository (Express). Esse padrão foi definido na Entrega 2. A regra de negócio fica no Service; o acesso a dados, no Repository via Prisma.
- **Web:** `src/components` (interface), `src/pages` (telas) e `src/services` (HTTP), também definidos na Entrega 2.
- **Nomes:** domínio em português, igual ao modelo (`Agendamento`, `Servico`, `Profissional`, `Cliente`). camelCase no código; snake_case nas colunas, via `@map`.
- **Identidade visual:** seguir o design system em [`docs/10-design-system.md`](docs/10-design-system.md): usar os tokens `marca`, `grafite`, `creme` e `stone` do `tailwind.config.js`, nunca hex solto nem `blue`/`slate`. Ao criar um par de cores novo, acrescentá-lo a `scripts/verificar-contraste.mjs` e rodar o script. O [`docs/05`](docs/05-prototipos-interface.md#identidade-visual-observada) registra a identidade original da Entrega 2 e não deve ser alterado. Testar sempre em 360 px de largura.
- **WhatsApp:** testes automatizados **nunca** enviam mensagens reais.

## Testes (exigência da Entrega 3)

- Toda regra de negócio (RN01–RN04, conflito de agenda, cálculo 60/40) precisa de teste automatizado.
- Casos de teste registrados em `TestCasePlan.md`, que é obrigatório na Entrega 3. A estrutura e os casos `CT-xx` sugeridos estão em [`docs/07`](docs/07-plano-entrega-3.md#6-testes).
- Defeitos devem ficar registrados junto com a correção. O enunciado pede "defeitos identificados e respectivas correções".

## Git

- O enunciado pede **commits diários** que comprovem a evolução. A convenção de branches e commits está proposta em [`docs/07` §5](docs/07-plano-entrega-3.md#5-versionamento-evidência-de-histórico-de-desenvolvimento).
- **Só faça commit ou push quando for pedido.** Exceção: quando a tarefa segue o fluxo de issue descrito abaixo, o pedido de resolver a issue já autoriza o commit, o push e o PR.

### Fluxo obrigatório: issue antes de qualquer alteração (Felipe, 2026-12-10)

Toda alteração (código, documentação ou configuração) segue esta ordem:

1. **Issue primeiro:** registre a issue no GitHub **antes** de mexer em qualquer arquivo, com descrição, passos para reproduzir (no caso de defeito), causa (se já conhecida) e critério de aceite. Use os labels `bug`, `enhancement`, `documentation` ou `accessibility`.
2. **Branch** a partir da `main`, no formato `<tipo>/<nº da issue>-<assunto>`, por exemplo `fix/2-botao-confirmar-sem-texto`. Os tipos são os do [`docs/07` §5](docs/07-plano-entrega-3.md#5-versionamento-evidência-de-histórico-de-desenvolvimento).
3. **Solução:** se houver código, escreva primeiro um teste que reproduza o problema e falhe; depois corrija. Antes do commit, a suíte e o typecheck devem passar, e mudanças de interface devem ser verificadas em 360 px.
4. **Commit e PR:** commit em Conventional Commits, em português, com `Closes #N`; PR para a `main` descrevendo o que mudou, como foi testado e como a IA foi usada. O merge fica com a equipe, depois da revisão do colega.

## Registro de uso de IA (exigência da Entrega 3)

Depois de uma tarefa relevante (funcionalidade, correção de bug, refatoração, problema de segurança encontrado), proponha uma entrada para o log de uso de IA. A entrada segue o modelo de [`docs/07-plano-entrega-3.md` §7](docs/07-plano-entrega-3.md#7-registro-de-utilização-da-ia):
- prompt;
- resumo da resposta;
- análise crítica;
- intervenção humana;
- decisão.

Destaque principalmente os casos em que a sugestão da IA foi corrigida pela equipe.

## Segurança e LGPD

- Segredos (URL do banco, segredos de autenticação e tokens do WhatsApp) ficam só no `.env`, que **nunca** é commitado. Mantenha um `.env.example` atualizado.
- Dados pessoais de clientes (nome e WhatsApp): não registrar em log e usar **dados fictícios** em seeds, testes e evidências.
- A área administrativa deve ser segura, com acesso restrito ao perfil de Administrador (Visão e US05). O modelo de papéis está em aberto (L01).
