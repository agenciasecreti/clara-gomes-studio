# Clara Gomes Studio — Agenda Online

Agenda web **mobile first** para o salão de beleza Clara Gomes Studio: autoagendamento pelo cliente, agenda sem conflitos, confirmação e lembrete por WhatsApp e painel financeiro com divisão 60/40.

**Aplicação publicada:** https://web-production-a0239988.up.railway.app · **Área do estúdio:** [/admin/login](https://web-production-a0239988.up.railway.app/admin/login) · **Manual:** [`Manual_do_Usuário.pdf`](Manual_do_Usuário.pdf)

Projeto Integrador do curso de **Análise e Desenvolvimento de Sistemas — Unifacisa**.

## Sumário

1. [Sobre o projeto](#1-sobre-o-projeto)
2. [Stack e arquitetura](#2-stack-e-arquitetura)
3. [Pré-requisitos](#3-pré-requisitos)
4. [Instalação](#4-instalação)
5. [Configuração](#5-configuração)
6. [Execução](#6-execução)
7. [Testes](#7-testes)
8. [Implantação (Railway)](#8-implantação-railway)
9. [Manutenção](#9-manutenção)
10. [Estrutura de pastas](#10-estrutura-de-pastas)
11. [Documentação](#11-documentação)
12. [Equipe](#12-equipe)

## 1. Sobre o projeto

**Problema.** No Clara Gomes Studio, os agendamentos eram feitos manualmente pelo WhatsApp. Isso consumia em média **1h30 por dia** da equipe e gerava marcações duplicadas. Faltas sem lembrete causaram **perdas acima de R$ 400 em um único mês** ([docs/01](docs/01-visao-e-contexto.md)).

**Solução.**

| Perfil | O que faz |
|---|---|
| **Cliente** (sem login) | Escolhe serviço, profissional (ou "qualquer"), dia e horário livre, e recebe a confirmação |
| **Proprietária** (ADMIN) | Agenda do dia com filtro por profissional, registro de atendimento (concluído/pago, falta, cancelado), balanço diário 60/40, relatórios, cadastro de serviços e de profissionais |
| **Profissional** | Vê só a própria agenda e o próprio repasse |
| **Mensagens** | Confirmação imediata e lembrete 24h antes, com fila de reenvio |

**Regras de negócio** ([docs/02](docs/02-requisitos.md)):

| Regra | O que diz |
|---|---|
| RN01 | Atendimento de segunda a sábado, das 08:30 às 19:00. Domingos e feriados ficam bloqueados |
| RN02 | 60% para o salão e 40% para o profissional |
| RN03 | Lembrete 24h antes |
| RN04 | Sem preferência de profissional, o agendamento vai para o primeiro profissional livre |

O sistema também impede agendamentos sobrepostos, mesmo quando duas pessoas reservam ao mesmo tempo.

| Entrega | Situação | Artefatos |
|---|---|---|
| 1 — Concepção e requisitos | Entregue | [`docs/entregas/`](docs/entregas/) |
| 2 — Arquitetura e protótipos | Entregue | [`docs/entregas/`](docs/entregas/) |
| 3 — Implementação assistida por IA | Entregue | Código, [`TestCasePlan.md`](TestCasePlan.md), [`Registro_de_Utilização_da_IA.pdf`](Registro_de_Utilização_da_IA.pdf), [`Relatorio_Entrega_3.pdf`](Relatorio_Entrega_3.pdf) |
| 4 — Implantação e apresentação | Em andamento | Aplicação publicada, este README, [`Manual_do_Usuário.pdf`](Manual_do_Usuário.pdf), relatório de IA ([rascunho](docs/ia/relatorio-uso-ia.md)) · [plano](docs/08-plano-entrega-4.md) |

## 2. Stack e arquitetura

| Camada | Tecnologia |
|---|---|
| Web | React 18, Vite, Tailwind CSS, React Router, Axios |
| API | Node.js, Express, TypeScript, Zod, JWT, node-cron |
| Dados | MySQL 8 + Prisma 5 |
| Mensageria | WhatsApp Cloud API (adaptador pronto) · provedor simulado (`console`) em desenvolvimento e na avaliação |
| Testes | Vitest, Supertest, Testing Library · GitHub Actions |

```
Navegador (SPA React) ──HTTPS/JSON──▶ API Express ──Prisma──▶ MySQL
                                          │
                                          └─ job a cada minuto ──▶ WhatsApp (Meta) ou console
```

- **API:** camadas Controller → Service → Repository. A regra de negócio fica no Service.
- **Autenticação:** JWT no header `Authorization: Bearer`, com papéis ADMIN e PROFISSIONAL.
- **Mensagens:** a tabela `notificacoes` funciona como fila. Em caso de falha, o envio é reagendado com espera crescente.
- **Mais detalhes:**
  - arquitetura completa em [docs/03](docs/03-arquitetura-e-stack.md);
  - modelo de dados em [docs/04](docs/04-modelagem-e-dados.md);
  - contrato da API em [docs/09](docs/09-api.md);
  - decisões e desvios em relação à Entrega 2 (monorepo, TypeScript, modelo revisado) no [Registro de decisões](docs/06-lacunas-e-decisoes.md#registro-de-decisões).

## 3. Pré-requisitos

- **Node.js 20 ou superior** (LTS) e **npm**.
- **MySQL 8**, local ou em contêiner, com um usuário dedicado ao projeto (nunca o `root`).
- **Git**.
- Opcional: **Google Chrome ou Chromium**, para gerar os PDFs da documentação.

## 4. Instalação

```bash
git clone https://github.com/agenciasecreti/clara-gomes-studio.git
cd clara-gomes-studio
npm install
```

O `npm install` na raiz instala as dependências dos dois apps (npm workspaces: `apps/api` e `apps/web`).

**Banco local.** Crie os bancos e o usuário no MySQL. O banco `_shadow` é usado pelo Prisma para gerar migrations, e o `_test` pelos testes automatizados:

```sql
CREATE DATABASE clara_gomes_studio;
CREATE DATABASE clara_gomes_studio_shadow;
CREATE DATABASE clara_gomes_studio_test;
CREATE USER 'cgs'@'localhost' IDENTIFIED BY 'troque-esta-senha';
GRANT ALL PRIVILEGES ON clara_gomes_studio.* TO 'cgs'@'localhost';
GRANT ALL PRIVILEGES ON clara_gomes_studio_shadow.* TO 'cgs'@'localhost';
GRANT ALL PRIVILEGES ON clara_gomes_studio_test.* TO 'cgs'@'localhost';
```

## 5. Configuração

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

Os arquivos `.env` ficam **fora do Git**. Não coloque segredos no repositório.

**API (`apps/api/.env`).** As variáveis são validadas na inicialização: se faltar uma obrigatória, a API não sobe e informa qual é.

| Variável | Obrigatória | Padrão | Para que serve |
|---|---|---|---|
| `DATABASE_URL` | Sim | — | Conexão MySQL usada pelo Prisma, no formato `mysql://usuario:senha@host:3306/clara_gomes_studio` |
| `SHADOW_DATABASE_URL` | Só para `db:migrate` | — | Banco auxiliar do Prisma para criar migrations |
| `TEST_DATABASE_URL` | Só para os testes | — | Banco dos testes. **É apagado a cada execução** e por isso precisa terminar em `_test` |
| `JWT_SECRET` | Sim | — | Segredo dos tokens de login, com no mínimo 16 caracteres. Gere com `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | Não | `8h` | Validade do login |
| `PORT` | Não | `3333` | Porta HTTP da API |
| `CORS_ORIGIN` | Não | `http://localhost:5173` | Endereço da web autorizado a chamar a API |
| `NODE_ENV` | Não | `development` | Em `production`, o seed só roda com `SEED_FORCAR=true` |
| `APP_UTC_OFFSET` | Não | `-03:00` | Fuso fixo do estúdio (L15) |
| `PERCENTUAL_COMISSAO` | Não | `40` | Percentual do profissional (RN02). O salão fica com o restante |
| `WHATSAPP_PROVIDER` | Não | `console` | `console`: registra as mensagens no log, sem enviar. `meta`: envia pela WhatsApp Cloud API |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | Só com `meta` | — | Credenciais da Cloud API (Meta) |
| `WHATSAPP_TEMPLATE_CONFIRMACAO`, `WHATSAPP_TEMPLATE_LEMBRETE`, `WHATSAPP_TEMPLATE_IDIOMA` | Só com `meta` | idioma `pt_BR` | Templates aprovados na Meta (mensagens iniciadas pela empresa exigem template) |
| `NOTIFICACOES_CRON_ATIVO` | Não | `true` | Liga o job que envia a fila de mensagens a cada minuto |

**Web (`apps/web/.env`).** As duas variáveis são lidas **no build**: se mudar alguma, é preciso gerar o build de novo.

| Variável | Para que serve |
|---|---|
| `VITE_API_URL` | Endereço da API com `/api`. Localmente: `http://localhost:3333/api` |
| `VITE_MOSTRAR_ACESSO_DEMO` | `true` mostra os usuários de demonstração na tela de login. **Só para uso local; nunca em ambiente publicado** |

## 6. Execução

**Desenvolvimento**, com recarga automática:

```bash
npm run db:migrate   # cria/atualiza as tabelas (usa DATABASE_URL e SHADOW_DATABASE_URL)
```

```bash
npm run db:seed      # APAGA os dados e carrega a demonstração fictícia
```

Depois, em dois terminais:

```bash
npm run dev:api      # http://localhost:3333/api  (saúde: /api/saude)
```

```bash
npm run dev:web      # http://localhost:5173
```

Usuários criados pelo seed (dados fictícios):

| Papel | E-mail | Senha |
|---|---|---|
| Proprietária (ADMIN) | `admin@exemplo.com` | `admin123` |
| Profissional (Ana) | `ana@exemplo.com` | `prof123` |

> ⚠️ O seed também foi executado no ambiente publicado. Essas senhas são públicas e precisam ser trocadas lá antes da avaliação, pela tela **Conta** do painel.

**Produção local**, igual ao que roda no Railway:

```bash
npm run build                    # compila a API (apps/api/dist) e a web (apps/web/dist)
```

```bash
npm run db:deploy -w apps/api    # aplica as migrations sem criar novas
```

```bash
npm run start -w apps/api        # API compilada
```

```bash
npm run preview -w apps/web     # serve o build da web em http://localhost:4173 para conferência
```

## 7. Testes

```bash
npm run test:api                  # unitários + integração contra MySQL real (exige TEST_DATABASE_URL)
```

```bash
npm run test:web                  # componentes da interface, com a API simulada
```

```bash
npm run test:coverage -w apps/api # cobertura da API
```

```bash
npm run typecheck -w apps/api     # checagem de tipos da API
```

```bash
node scripts/verificar-contraste.mjs   # contraste WCAG AA dos pares de cores do design system
```

- Estado em 10/12/2026: **85 testes na API** (cobertura de linhas 86,5%) e **52 na interface**, todos aprovados.
- O GitHub Actions roda as duas suítes a cada push e em cada PR.
- Os testes nunca enviam WhatsApp real.
- Plano de testes, casos CT-01 a CT-31, execuções e defeitos corrigidos: [`TestCasePlan.md`](TestCasePlan.md).

## 8. Implantação (Railway)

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

- Os dois serviços usam a raiz do monorepo, porque o `package-lock.json` fica nela.
- O deploy roda a cada push na `main`, filtrado por pasta: `apps/api/**` ou `apps/web/**`, além de `package.json` e `package-lock.json`. Mudanças só em documentação não geram deploy.
- O serviço **api** tem verificação de saúde em `/api/saude` e fica **sem modo de hibernação**: o job de lembretes (RN03) roda a cada minuto e não pode parar.

### Variáveis de ambiente (configuradas no painel do Railway, nunca no repositório)

| Serviço | Variável | Valor |
|---|---|---|
| api | `DATABASE_URL` | `${{MySQL.MYSQL_URL}}` (referência ao serviço MySQL) |
| api | `JWT_SECRET` | Segredo aleatório longo, gerado na implantação |
| api | `CORS_ORIGIN` | URL do serviço web |
| api | `PORT` | `8080` |
| api | `NODE_ENV` | `production` |
| api | `JWT_EXPIRES_IN`, `APP_UTC_OFFSET`, `PERCENTUAL_COMISSAO` | `8h`, `-03:00`, `40` |
| api | `WHATSAPP_PROVIDER` | `console`. Para envio real: `meta` mais as variáveis do WhatsApp da [seção 5](#5-configuração) |
| api | `NOTIFICACOES_CRON_ATIVO` | `true` |
| web | `VITE_API_URL` | URL do serviço api + `/api` (lida **no build**: se mudar, precisa de novo deploy) |
| web | `VITE_MOSTRAR_ACESSO_DEMO` | `false` |
| web | `RAILPACK_SPA_OUTPUT_DIR` | `apps/web/dist` |

### Dados iniciais (seed)

O seed **apaga todos os dados** antes de popular. Com `NODE_ENV=production`, ele só roda com `SEED_FORCAR=true`, por isso não faz parte do deploy. Para executá-lo uma única vez no ambiente publicado (por exemplo, ao recriar o banco de avaliação):

1. No serviço **api**, troque temporariamente o comando de pré-deploy para `npm run db:deploy -w apps/api && SEED_FORCAR=true npm run db:seed -w apps/api`.
2. Dispare um deploy novo e confira no log a mensagem `Seed concluído`.
3. **Volte** o pré-deploy para `npm run db:deploy -w apps/api`. Senão, o próximo deploy apaga o banco de novo.

### Verificação após o deploy

1. `GET /api/saude` responde `{"status":"ok"}`.
2. Teste de fumaça na URL pública, seguindo os casos críticos do [`TestCasePlan.md`](TestCasePlan.md):
   - agendar como cliente;
   - tentar o mesmo horário de novo;
   - concluir/pagar no painel;
   - conferir o balanço;
   - conferir no log a confirmação simulada.
3. Registrar o resultado no `TestCasePlan.md`.

## 9. Manutenção

**Onde executar SQL no ambiente publicado:** pela aba **Data** do serviço MySQL no painel do Railway ou por um cliente MySQL. Localmente, use o `mysql` com o usuário do projeto. Todos os comandos abaixo foram testados no banco local.

### Banco de dados e migrations

- **Mudou o `schema.prisma`?** Crie a migration localmente com `npm run db:migrate` e faça o commit da pasta `apps/api/prisma/migrations/`. O pré-deploy da api aplica a migration no próximo deploy.
- **Backup local:**
  ```bash
  mysqldump -u cgs -p --single-transaction --no-tablespaces clara_gomes_studio > backup.sql
  ```
- **Backup no Railway:** gere um backup pelo painel do serviço MySQL **antes** de rodar o seed ou uma migration destrutiva.

### Feriados (RN01)

Ainda **não há tela** para feriados. O seed cadastra os **feriados nacionais de 2026**. Para os anos seguintes e para feriados locais, insira na tabela `feriados` (data no formato `AAAA-MM-DD`). No dia cadastrado, nenhum horário fica disponível:

```sql
INSERT INTO feriados (data, descricao) VALUES ('2027-01-01', 'Confraternização Universal');
```

Para reabrir o dia: `DELETE FROM feriados WHERE data = '2027-01-01';`.

### Bloqueios de horário

O intervalo (almoço) de cada profissional é configurado na tela **Profissionais**. Para bloquear um horário avulso (treinamento, consulta etc.) ainda **não há tela**; use a API com o token de um ADMIN.

Primeiro, obtenha o token:

```bash
curl -s -X POST "$API/auth/login" -H 'content-type: application/json' \
  -d '{"email":"admin@exemplo.com","senha":"<senha>"}'
```

Depois, crie o bloqueio. `"profissionalId": null` bloqueia o salão inteiro:

```bash
curl -s -X POST "$API/bloqueios" -H "Authorization: Bearer <token>" -H 'content-type: application/json' \
  -d '{"profissionalId": null, "data": "2026-12-14", "horaInicio": "14:00", "horaFim": "16:00", "motivo": "Treinamento"}'
```

`$API` é a URL da API com `/api`. Os bloqueios aparecem na Agenda como **Horário Bloqueado**. Para listar e remover, use `GET /bloqueios?data=AAAA-MM-DD` e `DELETE /bloqueios/:id` ([docs/09](docs/09-api.md)).

### Mensagens de WhatsApp (fila e falhas)

- **Como funciona:** o job roda a cada minuto e envia o que está vencido. Em caso de falha, reagenda com espera crescente (5, 10, 15 e 20 min). Na **5ª falha**, marca a mensagem como `FALHOU`. Mensagens de atendimentos cancelados ou de lembretes cujo horário já passou viram `CANCELADA`.
- **Logs:** no Railway, serviço api → *Deployments* → *Logs*. O número aparece mascarado (`5583*****0199`), e o nome do cliente não vai para o log.
- **Ver as falhas:**
  ```sql
  SELECT id, tipo, tentativas, erro, agendar_para FROM notificacoes WHERE status = 'FALHOU';
  ```
- **Reenviar** depois de corrigir a causa (token, template, número): devolva a mensagem para a fila, e o job envia no próximo minuto.
  ```sql
  UPDATE notificacoes SET status = 'PENDENTE', tentativas = 0, erro = NULL, agendar_para = UTC_TIMESTAMP()
  WHERE id = '<id>';
  ```
- **Envio real:** configure `WHATSAPP_PROVIDER=meta` e as credenciais e templates da Meta ([seção 5](#5-configuração)). Com o número de teste da Cloud API, só recebem mensagens os números cadastrados no painel da Meta.

### Usuários e senhas

- **Trocar a própria senha:** tela **Conta** do painel. Vale para ADMIN e PROFISSIONAL.
- **Dar acesso a uma nova profissional:** o cadastro na tela **Profissionais** não cria o login. Crie o usuário manualmente.

  1. Gere o hash da senha (dentro de `apps/api`):
     ```bash
     node -e "console.log(require('bcryptjs').hashSync('<senha-inicial>', 10))"
     ```
  2. Insira o usuário, vinculado ao id da profissional:
     ```sql
     INSERT INTO usuarios (id, nome, email, senha_hash, papel, profissional_id, ativo, criado_em)
     VALUES (UUID(), 'Beatriz', 'beatriz@exemplo.com', '<hash>', 'PROFISSIONAL',
             (SELECT id FROM profissionais WHERE nome = 'Beatriz'), 1, NOW(3));
     ```
  3. Peça para ela trocar a senha na tela **Conta** no primeiro acesso.
- **Esqueceu a senha:** gere um novo hash como acima e rode `UPDATE usuarios SET senha_hash = '<hash>' WHERE email = '<email>';`.
- **Bloquear o acesso:** `UPDATE usuarios SET ativo = 0 WHERE email = '<email>';`.

### Dependências

- `npm outdated` lista as atualizações disponíveis. Atualize dentro das versões principais aprovadas na Entrega 2 (React 18, Express 4, Prisma 5); mudar de versão principal exige decisão da equipe.
- Depois de atualizar, rode `npm run test:api`, `npm run test:web` e `npm run build` antes do commit. O CI repete as suítes no PR.
- `npm audit` aponta vulnerabilidades conhecidas.

### Segurança e LGPD

- Segredos só nos `.env` e no painel do Railway; os modelos ficam em `.env.example`.
- Senhas guardadas com hash bcrypt. Área administrativa com JWT e papéis.
- Limite de tentativas no login, na troca de senha e na reserva pública.
- Consentimento obrigatório para usar o nome e o WhatsApp do cliente. Os logs não têm dados pessoais.
- Seeds, testes e evidências usam apenas dados fictícios.

## 10. Estrutura de pastas

```
apps/
  api/                 API Express (TypeScript)
    src/modules/       um módulo por recurso: controller → service → repository
    src/domain/        regras de negócio puras (RN01–RN04, horários, mensagens)
    src/config/        validação das variáveis de ambiente
    prisma/            schema, migrations e seed
    tests/             unitários e integração (Vitest + Supertest)
  web/                 SPA React (Vite + Tailwind)
    src/pages/         telas (cliente e painel admin)
    src/components/    componentes de interface
    src/services/      chamadas HTTP (axios) e sessão
    src/__tests__/     testes de componentes
docs/                  documentação das entregas, contrato da API, manual e IA
scripts/               geração de PDF e verificação de contraste
.github/workflows/     CI (testes da API com MySQL e da web)
```

## 11. Documentação

| Documento | Conteúdo |
|---|---|
| [`docs/README.md`](docs/README.md) | Índice de toda a documentação e status das entregas |
| [`Manual_do_Usuário.pdf`](Manual_do_Usuário.pdf) | Como usar o sistema, por perfil, com capturas de tela (fonte: [docs/manual](docs/manual/manual-do-usuario.md)) |
| [`TestCasePlan.md`](TestCasePlan.md) | Plano de testes, casos, execuções e defeitos |
| [`Registro_de_Utilização_da_IA.pdf`](Registro_de_Utilização_da_IA.pdf) | Registro do uso de IA da Entrega 3 |
| `Relatório_de_Utilização_de_IA.pdf` | Relatório da Entrega 4 (fonte em [docs/ia/relatorio-uso-ia.md](docs/ia/relatorio-uso-ia.md)) |
| [`Apresentação_Final.pdf`](Apresentação_Final.pdf) | Slides da apresentação final da Entrega 4 |
| [docs/09-api.md](docs/09-api.md) | Contrato da API REST |
| [docs/10-design-system.md](docs/10-design-system.md) | Cores, tipografia e componentes |

Os PDFs são gerados a partir do Markdown:

```bash
npm run docs:pdf -- <arquivo.md> "<Saida.pdf>"
```

O comando exige Chrome ou Chromium; use `CHROME_PATH` se ele não estiver no caminho padrão.

## 12. Equipe

- **Felipe Monteiro**
- **Maurickson Xavier**

Projeto Integrador — Análise e Desenvolvimento de Sistemas — Unifacisa, 2026.
