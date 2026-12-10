# Clara Gomes Studio — Agenda Online

Agenda web **mobile first** para o salão de beleza Clara Gomes Studio: autoagendamento pelo cliente, agenda sem conflitos, confirmação e lembrete por WhatsApp e painel financeiro com divisão 60/40.

Projeto Integrador do curso de **Análise e Desenvolvimento de Sistemas — Unifacisa**.
Equipe: **Felipe Monteiro** e **Maurickson Xavier**.

| Entrega | Situação | Artefatos |
|---|---|---|
| 1 — Concepção e requisitos | Entregue | [`docs/entregas/`](docs/entregas/) |
| 2 — Arquitetura e protótipos | Entregue | [`docs/entregas/`](docs/entregas/) |
| 3 — Implementação assistida por IA | Este repositório | Código, [`TestCasePlan.md`](TestCasePlan.md), [`Registro_de_Utilização_da_IA.pdf`](Registro_de_Utilização_da_IA.pdf), histórico de commits |
| 4 — Implantação e apresentação | Em andamento: aplicação publicada | [`docs/08-plano-entrega-4.md`](docs/08-plano-entrega-4.md) · [seção Implantação](#implantação-railway) |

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

Usuários de demonstração (dados fictícios, criados pelo seed):

| Papel | E-mail | Senha |
|---|---|---|
| Proprietária (ADMIN) | `admin@exemplo.com` | `admin123` |
| Profissional (Ana) | `ana@exemplo.com` | `prof123` |

> ⚠️ O seed também foi executado no ambiente publicado (ver [Implantação](#implantação-railway)). Essas senhas são públicas e precisam ser trocadas lá antes da avaliação.

Por padrão `WHATSAPP_PROVIDER=console`: as mensagens são registradas na tabela `notificacoes` e no console (com o número mascarado), sem envio real.

## Testes

```bash
npm run test:api   # unitários + integração (exige TEST_DATABASE_URL terminando em _test)
npm run test:web   # componentes da interface
```

Plano, casos, execuções e defeitos: [`TestCasePlan.md`](TestCasePlan.md).

## Implantação (Railway)

A aplicação está publicada no [Railway](https://railway.com), no projeto **Clara Gomes Studio**, com três serviços. A decisão está registrada na [L26](docs/06-lacunas-e-decisoes.md#registro-de-decisões).

| | URL |
|---|---|
| Site (agendamento do cliente) | https://web-production-a0239988.up.railway.app |
| Área administrativa | https://web-production-a0239988.up.railway.app/admin/login |
| API (verificação de saúde) | https://api-production-6db49df5.up.railway.app/api/saude |

### Serviços

| Serviço | Origem | Build | Start | Antes de cada deploy |
|---|---|---|---|---|
| **MySQL** | Template oficial do Railway (acessível só pela rede interna) | — | — | — |
| **api** | Este repositório, branch `main` | `npx prisma generate --schema apps/api/prisma/schema.prisma && npm run build -w apps/api` | `npm run start -w apps/api` | `npm run db:deploy -w apps/api` (aplica as migrations) |
| **web** | Este repositório, branch `main` | `npm run build -w apps/web` | Automático: o Railpack serve `apps/web/dist` com Caddy e fallback de SPA | — |

- Os dois serviços usam a raiz do monorepo, porque o `package-lock.json` fica nela. O deploy roda a cada push na `main`, filtrado por pasta: `apps/api/**` ou `apps/web/**`, além de `package.json` e `package-lock.json`.
- **api** com verificação de saúde em `/api/saude` e **sem modo de hibernação**: o job de lembretes (RN03) roda a cada minuto e não pode parar.

### Variáveis de ambiente (configuradas no painel do Railway, nunca no repositório)

| Serviço | Variável | Valor |
|---|---|---|
| api | `DATABASE_URL` | `${{MySQL.MYSQL_URL}}` (referência ao serviço MySQL) |
| api | `JWT_SECRET` | Segredo aleatório longo, gerado na implantação |
| api | `CORS_ORIGIN` | URL do serviço web |
| api | `PORT` | `8080` |
| api | `NODE_ENV` | `production` |
| api | `JWT_EXPIRES_IN`, `APP_UTC_OFFSET`, `PERCENTUAL_COMISSAO` | `8h`, `-03:00`, `40` |
| api | `WHATSAPP_PROVIDER` | `console`. Para envio real: `meta` + `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` e os templates (ver `apps/api/.env.example`) |
| api | `NOTIFICACOES_CRON_ATIVO` | `true` |
| web | `VITE_API_URL` | URL do serviço api + `/api` (lida **no build**: mudou, precisa de novo deploy) |
| web | `VITE_MOSTRAR_ACESSO_DEMO` | `false` |
| web | `RAILPACK_SPA_OUTPUT_DIR` | `apps/web/dist` |

### Dados iniciais (seed)

O seed **apaga todos os dados** antes de popular e, com `NODE_ENV=production`, só roda com `SEED_FORCAR=true`. Por isso ele não faz parte do deploy. Para executá-lo uma única vez no ambiente publicado (por exemplo, ao recriar o banco de avaliação):

1. No serviço **api**, troque temporariamente o comando de pré-deploy para `npm run db:deploy -w apps/api && SEED_FORCAR=true npm run db:seed -w apps/api`.
2. Dispare um deploy novo e confira no log a mensagem `Seed concluído`.
3. **Volte** o pré-deploy para `npm run db:deploy -w apps/api`. Senão, o próximo deploy apaga o banco de novo.

### Manutenção

- **Nova migration:** criar localmente com `npm run db:migrate` e fazer o commit. O pré-deploy aplica a migration no próximo deploy da api.
- **Logs e lembretes:** no painel do Railway, serviço api → *Deployments* → *Logs*. Com o provedor `console`, as mensagens aparecem lá, com o número mascarado.
- **Backup:** o volume do MySQL fica no Railway. Antes de rodar o seed ou uma migration destrutiva, gerar um backup pelo painel do serviço MySQL.

## Segurança e LGPD

- Segredos só no `.env` (fora do Git); modelos em `.env.example`.
- Senhas com hash bcrypt; área administrativa com JWT e papéis.
- Consentimento obrigatório para usar nome e WhatsApp do cliente; logs sem dados pessoais.
- Seeds, testes e evidências usam apenas dados fictícios.

## Documentação

Índice completo em [`docs/README.md`](docs/README.md). Contrato da API em [`docs/09-api.md`](docs/09-api.md).
