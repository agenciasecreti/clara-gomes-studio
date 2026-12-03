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

## Propostas pendentes: não aplicar sem decisão registrada

Estas propostas estão no [`docs/06`](docs/06-lacunas-e-decisoes.md) e **ainda não foram decididas** pela equipe. Confira o Registro de decisões antes de usá-las.

| Lacuna | Proposta |
|---|---|
| L17 | Monorepo `apps/web` + `apps/api`. A Entrega 3 pede uma URL de repositório, e a Entrega 2 previa dois. |
| L18 | Adotar TypeScript. |
| L24, L25 | Dependências complementares: Vite, JWT, bcrypt, zod, node-cron e testes com Vitest e Supertest. Também remover o `mysql2`. |
| L01 | Usuários com papéis ADMIN e PROFISSIONAL, com JWT. |
| L02 a L05, L10 | Modelo revisado: vínculo profissional–serviço, horários, bloqueios e feriados, novos status, `inicio`/`fim` congelados. |
| L06 | Percentual de comissão congelado no agendamento; balanço calculado por agregação. |
| L11 | Lock por profissional (`SELECT ... FOR UPDATE`) mais verificação de intervalo. |
| L12 | Interface `ProvedorMensagens`, com uma implementação real e outra que só registra no console. |
| L14 | Na RN04, considerar apenas quem presta o serviço; desempate por ordem fixa. |
| L15 | Grade de 30 minutos, serviço terminando até 19:00, datas gravadas em UTC. |
| L19, L22 | Consentimento LGPD e limite de requisições na rota pública. |

## Convenções de código

- **API:** Controller → Service → Repository (Express). Esse padrão foi definido na Entrega 2. A regra de negócio fica no Service; o acesso a dados, no Repository via Prisma.
- **Web:** `src/components` (interface), `src/pages` (telas) e `src/services` (HTTP), também definidos na Entrega 2.
- **Nomes:** domínio em português, igual ao modelo (`Agendamento`, `Servico`, `Profissional`, `Cliente`). camelCase no código; snake_case nas colunas, via `@map`.
- **Identidade visual:** seguir a descrição em [`docs/05-prototipos-interface.md`](docs/05-prototipos-interface.md#identidade-visual-observada). Testar sempre em 360 px de largura.
- **WhatsApp:** testes automatizados **nunca** enviam mensagens reais.

## Testes (exigência da Entrega 3)

- Toda regra de negócio (RN01–RN04, conflito de agenda, cálculo 60/40) precisa de teste automatizado.
- Casos de teste registrados em `TestCasePlan.md`, que é obrigatório na Entrega 3. A estrutura e os casos `CT-xx` sugeridos estão em [`docs/07`](docs/07-plano-entrega-3.md#6-testes).
- Defeitos devem ficar registrados junto com a correção. O enunciado pede "defeitos identificados e respectivas correções".

## Git

- O enunciado pede **commits diários** que comprovem a evolução. A convenção de branches e commits está proposta em [`docs/07` §5](docs/07-plano-entrega-3.md#5-versionamento-evidência-de-histórico-de-desenvolvimento).
- **Só faça commit ou push quando for pedido.**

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
