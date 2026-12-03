# Entrega 3 — Implementação Assistida por Inteligência Artificial

- **Estabelecimento:** Clara Gomes Studio
- **Equipe:** Felipe Monteiro e Maurickson Xavier
- **Disciplina:** Projeto Integrador — Análise e Desenvolvimento de Sistemas (Unifacisa)
- **Repositório:** https://github.com/agenciasecreti/clara-gomes-studio

> Documento gerado em Markdown ([`docs/relatorio-entrega-3.md`](relatorio-entrega-3.md)) e exportado para PDF ([`Relatorio_Entrega_3.pdf`](../Relatorio_Entrega_3.pdf)) a partir dos artefatos e evidências do repositório.

---

## Objetivo

Implementar a solução de software utilizando ferramentas de desenvolvimento assistidas por Inteligência Artificial, aplicando boas práticas de programação, integração, versionamento e testes.

---

## Atividades previstas

| # | Atividade prevista | Como foi executada no projeto |
|---|---|---|
| 1 | **Configuração do ambiente de desenvolvimento** | Monorepo npm workspaces ([`package.json`](../package.json)) com `apps/api` e `apps/web`, Node.js `>=20`, TypeScript, Vite, Tailwind CSS, variáveis de ambiente isoladas em `.env` (modelos `.env.example`), bancos MySQL locais (`clara_gomes_studio`, `_shadow` e `_test`) e CI no GitHub Actions. |
| 2 | **Implementação das funcionalidades priorizadas** | Autoagendamento público sem login (RN01, RN04), agenda administrativa com filtro por profissional e bloqueios, fechamento financeiro com divisão 60/40 (RN02), fila de notificações WhatsApp (RN03, provedor `console` em dev e adaptador Meta) e cadastro de serviços e profissionais (incluindo *Clara Gomes*, *Gisele Gomes* e os serviços separados *Pé* e *Mão*). |
| 3 | **Utilização de ferramentas de IA para geração, complementação e refatoração de código** | Desenvolvimento guiado pelas regras de [`CLAUDE.md`](../CLAUDE.md) e pelo contrato [`docs/09-api.md`](09-api.md), utilizando agentes de IA para geração da API, interface React, testes, design system e ajustes no seed/ambiente local. |
| 4 | **Integração entre os componentes da solução** | Comunicação entre front-end React ([`apps/web/src/services/api.ts`](../apps/web/src/services/api.ts) via Axios) e API Express ([`apps/api/src/routes.ts`](../apps/api/src/routes.ts)), validada contra a API real e MySQL local e em fluxo ponta a ponta em largura mobile (`360 px`). |
| 5 | **Implementação de mecanismos de persistência de dados** | Modelagem relacional no MySQL com Prisma ORM ([`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma)), valores monetários em `DECIMAL(10,2)`, migrations versionadas (`20261203190619_modelo_inicial`), trava transacional `SELECT ... FOR UPDATE` contra reservas simultâneas e seed de demonstração ([`apps/api/prisma/seed.ts`](../apps/api/prisma/seed.ts)). |
| 6 | **Gerenciamento de dependências** | Dependências organizadas por workspace ([`apps/api/package.json`](../apps/api/package.json) e [`apps/web/package.json`](../apps/web/package.json)) e travadas pelo [`package-lock.json`](../package-lock.json) (`Express`, `Prisma`, `Zod`, `bcryptjs`, `jsonwebtoken`, `node-cron`, `React`, `Vite`, `Tailwind`, `Axios`, `Vitest`, `Supertest`). |
| 7 | **Utilização de sistemas de controle de versão** | Repositório Git no GitHub com branches por funcionalidade (`feat/web`, `feat/design-system`, `docs/entrega-3`), commits no padrão Conventional Commits em português (incluindo `fb3697e` e `3303885`) e [`.gitignore`](../.gitignore) protegendo arquivos `.env` e `node_modules`. |
| 8 | **Aplicação de boas práticas de programação** | Arquitetura em camadas (`Controller → Service → Repository` e regras puras em [`apps/api/src/domain/regras.ts`](../apps/api/src/domain/regras.ts); `pages`, `components` e `services` no front), validação com `Zod`, hash `bcrypt`, autenticação JWT por papel (`ADMIN`/`PROFISSIONAL`), consentimento LGPD e tokens de cor com contraste WCAG verificado ([`docs/10-design-system.md`](10-design-system.md)). |
| 9 | **Elaboração e execução de testes** | Plano e 30 casos de teste (`CT-01` a `CT-30`) em [`TestCasePlan.md`](../TestCasePlan.md), com `81 de 81` testes aprovados na API (`83,6%` de cobertura de linhas em [`2026-12-03-api-execucao-2-aprovada.txt`](testes/evidencias/2026-12-03-api-execucao-2-aprovada.txt)), `45 de 45` testes aprovados na web ([`2026-12-03-web-execucao-aprovada.txt`](testes/evidencias/2026-12-03-web-execucao-aprovada.txt)) e verificação visual em `360 px`. |
| 10 | **Identificação, registro e correção de defeitos** | Defeitos `DEF-01` a `DEF-04` documentados em [`TestCasePlan.md`](../TestCasePlan.md#7-defeitos-encontrados-e-correções) com severidade, causa raiz, correção aplicada, commits (`dc20171`, `62003c7`, `67628df`, `5efafcf`) e testes de regressão. |
| 11 | **Revisão e validação do código gerado por IA** | Revisão crítica das saídas de IA registrada em [`docs/ia/registro-uso-ia.md`](ia/registro-uso-ia.md), com correções de tipagem, segurança (remoção de senhas demo em produção e validação de telefone brasileiro), contraste WCAG e testes locais em execução. |

---

## Artefatos obrigatórios

| Artefato obrigatório | Descrição | Localização / Evidência no repositório |
|---|---|---|
| **Código-Fonte do Projeto** | Repositório versionado contendo a implementação das funcionalidades da API, interface web, schema Prisma, migrations e seed. | [`apps/api`](../apps/api) · [`apps/web`](../apps/web) · [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma) |
| **Histórico de Desenvolvimento** | Evidências da evolução do projeto por meio de commits, branches, merges e registros das atividades. | [Histórico no GitHub](https://github.com/agenciasecreti/clara-gomes-studio/commits/main) · [`docs/06-lacunas-e-decisoes.md`](06-lacunas-e-decisoes.md) |
| **Plano e Casos de Teste** | Definição dos cenários de teste (`CT-01` a `CT-30`), pré-condições, resultados esperados e critérios de validação. | [`TestCasePlan.md`](../TestCasePlan.md) |
| **Evidências de Testes** | Registros da execução dos testes automatizados e manuais em `360 px`, defeitos identificados (`DEF-01` a `DEF-04`) e respectivas correções. | [`TestCasePlan.md`](../TestCasePlan.md#6-registro-de-execução) · [`docs/testes/evidencias/`](testes/evidencias/) |
| **Registro de Utilização da IA** | Documentação de exemplos relevantes de prompts, respostas geradas, análise crítica, intervenções humanas e decisões técnicas adotadas. | [`Registro_de_Utilização_da_IA.pdf`](../Registro_de_Utilização_da_IA.pdf) · [`docs/ia/registro-uso-ia.md`](ia/registro-uso-ia.md) |
