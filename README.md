# Clara Gomes Studio — Agenda Online

Agenda web **mobile first** para o salão de beleza Clara Gomes Studio: autoagendamento pelo cliente, agenda sem conflitos, confirmação e lembrete por WhatsApp e painel financeiro com divisão 60/40.

Projeto Integrador do curso de **Análise e Desenvolvimento de Sistemas — Unifacisa**.
Equipe: **Felipe Monteiro** e **Maurickson Xavier**.

| Entrega | Situação | Artefatos |
|---|---|---|
| 1 — Concepção e requisitos | Entregue | [`docs/entregas/`](docs/entregas/) |
| 2 — Arquitetura e protótipos | Entregue | [`docs/entregas/`](docs/entregas/) |
| 3 — Implementação assistida por IA | Este repositório | Código, [`TestCasePlan.md`](TestCasePlan.md), [`Registro_de_Utilização_da_IA.pdf`](Registro_de_Utilização_da_IA.pdf), histórico de commits |
| 4 — Implantação e apresentação | A fazer | [`docs/08-plano-entrega-4.md`](docs/08-plano-entrega-4.md) |

## Funcionalidades

- **Cliente (sem login):** escolhe serviço, profissional (ou "qualquer"), data e horário livre; recebe confirmação.
- **Proprietária (ADMIN):** agenda do dia com filtro por profissional, status dos atendimentos, balanço diário 60/40, relatórios, cadastro de serviços, profissionais e bloqueios.
- **Profissional:** vê só a própria agenda e o próprio repasse.
- **Mensagens:** confirmação imediata e lembrete 24h antes, com fila de reenvio.

Regras de negócio: funcionamento de segunda a sábado, 08:30–19:00 (domingos e feriados fechados) · 60% salão / 40% profissional · lembrete 24h antes · sem preferência, vai para o primeiro profissional livre. Detalhes em [`docs/02-requisitos.md`](docs/02-requisitos.md).

## Stack

| Camada | Tecnologia |
|---|---|
| Web | React 18, Vite, Tailwind CSS, React Router, Axios |
| API | Node.js, Express, TypeScript, Zod, JWT |
| Dados | MySQL + Prisma |
| Mensageria | WhatsApp Cloud API (adaptador pronto) · provedor simulado em desenvolvimento |
| Testes | Vitest, Supertest, Testing Library · GitHub Actions |

Decisões e desvios em relação à Entrega 2 (monorepo, TypeScript, modelo de dados revisado) estão no [Registro de decisões](docs/06-lacunas-e-decisoes.md).

## Estrutura

```
apps/
  api/   Express — Controller → Service → Repository · prisma/ (schema, migrations, seed) · tests/
  web/   React — src/pages, src/components, src/services
docs/    Documentação das entregas, contrato da API (09-api.md) e evidências de teste
```

## Como rodar localmente

Pré-requisitos: **Node.js 20+** e **MySQL 8+**.

```bash
# 1. Dependências (raiz do monorepo)
npm install

# 2. Variáveis de ambiente — preencher usuário/senha do MySQL e um JWT_SECRET
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env

# 3. Banco: cria as tabelas e carrega dados fictícios de demonstração
npm run db:migrate
npm run db:seed

# 4. Em dois terminais
npm run dev:api   # http://localhost:3333/api
npm run dev:web   # http://localhost:5173
```

Usuários de demonstração (apenas ambiente local, dados fictícios):

| Papel | E-mail | Senha |
|---|---|---|
| Proprietária (ADMIN) | `admin@exemplo.com` | `admin123` |
| Profissional (Ana) | `ana@exemplo.com` | `prof123` |

Por padrão `WHATSAPP_PROVIDER=console`: as mensagens são registradas na tabela `notificacoes` e no console (com o número mascarado), sem envio real.

## Testes

```bash
npm run test:api   # unitários + integração (exige TEST_DATABASE_URL terminando em _test)
npm run test:web   # componentes da interface
```

Plano, casos, execuções e defeitos: [`TestCasePlan.md`](TestCasePlan.md).

## Segurança e LGPD

- Segredos só no `.env` (fora do Git); modelos em `.env.example`.
- Senhas com hash bcrypt; área administrativa com JWT e papéis.
- Consentimento obrigatório para usar nome e WhatsApp do cliente; logs sem dados pessoais.
- Seeds, testes e evidências usam apenas dados fictícios.

## Documentação

Índice completo em [`docs/README.md`](docs/README.md). Contrato da API em [`docs/09-api.md`](docs/09-api.md).
