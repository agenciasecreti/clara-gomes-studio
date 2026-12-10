# Clara Gomes Studio — Documentação do Projeto

Sistema web **Mobile First** de agendamento para o Clara Gomes Studio: autoagendamento online pelo cliente, lembretes automáticos via WhatsApp, agenda sem conflitos e painel financeiro com comissões **60/40**.

| | |
|---|---|
| **Disciplina** | Projeto Integrador — ADS — Unifacisa |
| **Equipe** | Felipe Monteiro e Maurickson Xavier |
| **Stack (Entrega 2)** | React + Tailwind · Node.js + Express · MySQL + Prisma · API do WhatsApp |

> Esta pasta é a **documentação interna** do projeto. O `README.md` da **raiz do repositório** é um artefato da Entrega 4 (instalação, configuração, execução e manutenção) — ver [08](08-plano-entrega-4.md#3-readmemd-raiz--estrutura-sugerida).

## Resumo em uma página

- **Problema:** agendamentos manuais por WhatsApp e agenda de papel consomem **1h30/dia** da equipe (4 profissionais); faltas e cancelamentos sem lembrete geraram perdas **acima de R$ 400 em um único mês**.
- **Solução:** área pública de autoagendamento + área administrativa segura + integração com WhatsApp.
- **Regras centrais:** funcionamento **seg–sáb, 08:30–19:00** (domingos e feriados bloqueados) · comissão **60% salão / 40% profissional** · lembrete **24h antes** · cliente sem preferência vai para o **primeiro profissional livre**.
- **MVP (backlog essencial):** PB-01 a PB-06.

## Status das entregas

| Entrega | Tema | Situação | Referência |
|---|---|---|---|
| **1** | Concepção: Visão, Requisitos, Histórias, Backlog, Plano de IA | ✅ Entregue | [PDFs](<entregas/Entrega 1/>) · [01](01-visao-e-contexto.md) · [02](02-requisitos.md) |
| **2** | Projeto: Arquitetura, UML, Modelo de Dados, Estrutura Técnica, Protótipos | ✅ Entregue | [PDFs](<entregas/Entrega 2/>) · [03](03-arquitetura-e-stack.md) · [04](04-modelagem-e-dados.md) · [05](05-prototipos-interface.md) |
| **3** | Implementação assistida por IA, versionamento e testes | ✅ Entregue em 03/12/2026 (ver ressalvas no [plano](07-plano-entrega-3.md#1-checklist-de-entrega)) | [Enunciado](<entregas/Entrega 3/enunciado-entrega-3.md>) · [Plano](07-plano-entrega-3.md) |
| **4** | Implantação, documentação e apresentação final | 🔄 Em andamento: aplicação publicada no Railway em 10/12/2026 | [Enunciado](<entregas/Entrega 4/enunciado-entrega-4.md>) · [Plano](08-plano-entrega-4.md) |

## Índice

| Documento | Conteúdo | Natureza |
|---|---|---|
| [01 — Visão e Contexto](01-visao-e-contexto.md) | Problema, objetivos, perfis, solução, uso de IA | Fato (E1) |
| [02 — Requisitos](02-requisitos.md) | RF, RNF, RN, US, Backlog e matriz de rastreabilidade | Fato (E1) |
| [03 — Arquitetura e Stack](03-arquitetura-e-stack.md) | Padrão, componentes, tecnologias, riscos, dependências | Fato (E2) |
| [04 — Modelagem e Dados](04-modelagem-e-dados.md) | Casos de uso, classes UML, tabelas e ER **como entregue** | Fato (E2) |
| [05 — Protótipos de Interface](05-prototipos-interface.md) | 4 telas, identidade visual observada, conferência de valores | Fato (E2) |
| [06 — Lacunas e Decisões](06-lacunas-e-decisoes.md) | 27 lacunas com proposta e prioridade, modelo revisado, registro de decisões | **Análise / proposta** (gerada com IA, a validar) |
| [07 — Plano da Entrega 3](07-plano-entrega-3.md) | Checklist, escopo, ordem de implementação, Git, testes, registro de IA | **Plano / proposta** (gerado com IA, a validar) |
| [08 — Plano da Entrega 4](08-plano-entrega-4.md) | Checklist, implantação, README, manual, relatório de IA, slides | **Plano / proposta** (gerado com IA, a validar) |
| [10 — Design System](10-design-system.md) | Identidade derivada da logo: tokens de cor com contraste WCAG medido, tipografia, componentes, regras de uso | **Decisão** (Felipe, 2026-12-03; produzido com IA) — substitui na implementação a identidade do doc 05 |

**Regra da documentação:** os documentos 01–05 só contêm o que está nos PDFs entregues (com a fonte indicada). Toda proposta, correção ou inferência fica em 06–08 — produzida com apoio de IA (Claude Code) e válida somente depois de registrada no [Registro de decisões](06-lacunas-e-decisoes.md#registro-de-decisões).

## Mapa de artefatos das próximas entregas

Nomes de arquivo como pedidos nos enunciados (o da Entrega 4 é escrito `Readme.md`; aqui padronizado como `README.md`). **Os caminhos são proposta** — dependem das lacunas [L17](06-lacunas-e-decisoes.md#l17--dois-repositórios--entrega-com-uma-url) (estrutura do repositório) e [L27](06-lacunas-e-decisoes.md#l27--geração-dos-pdfs-exigidos) (fontes dos PDFs).

| Artefato | Entrega | Formato | Caminho no repositório | Situação |
|---|---|---|---|---|
| Código-fonte (front + API) | 3 | Código | `apps/web`, `apps/api` | ✅ |
| Histórico de desenvolvimento | 3 | Commits diários, branches, PRs, issues | GitHub | ⚠️ Branches e merges; commits concentrados em 03/12, sem PRs/issues e sem commits do 2º integrante |
| Plano e Casos de Teste | 3 | Markdown | `TestCasePlan.md` | ✅ |
| Evidências de testes | 3 | Execuções, CI, issues de defeitos | `TestCasePlan.md` + GitHub | ✅ (defeitos registrados no `TestCasePlan.md`, não em issues) |
| Registro de Utilização da IA | 3 | PDF | `Registro_de_Utilização_da_IA.pdf` (fonte em `docs/ia/`) | ✅ (revisão da equipe pendente) |
| Aplicação implantada | 4 | URL pública | https://web-production-a0239988.up.railway.app ([README](../README.md#implantação-railway)) | 🔄 Publicada; falta o smoke test e a troca das senhas de demonstração |
| Documentação técnica | 4 | Markdown | `README.md` (raiz) | ⏳ |
| Manual do Usuário | 4 | PDF | [`Manual_do_Usuário.pdf`](../Manual_do_Usuário.pdf) (fonte: [`docs/manual/manual-do-usuario.md`](manual/manual-do-usuario.md)) | ✅ (revisão da equipe pendente) |
| Relatório de Utilização de IA | 4 | PDF | `Relatório_de_Utilização_de_IA.pdf` (fonte: [`docs/ia/relatorio-uso-ia.md`](ia/relatorio-uso-ia.md)) | ⏳ rascunho da IA; seções da equipe pendentes |
| Apresentação final | 4 | Slides | — | ⏳ |

> **Registro** de IA (E3) ≠ **Relatório** de IA (E4): o primeiro é o log de evidências (prompts, respostas, intervenções, decisões); o segundo é a análise crítica de todo o ciclo, construída a partir do primeiro.

## Glossário

| Termo | Significado |
|---|---|
| **Autoagendamento** | Cliente marca o horário sozinho pelo link público, sem atendimento humano |
| **No-show** | Cliente agendado que não comparece |
| **Encaixe** | Atendimento inserido em horário livre da agenda, fora do planejado |
| **Repasse** | Valor devido ao profissional (40% do valor do serviço — RN02) |
| **Caixa** | Parte do estabelecimento (60% do valor do serviço — RN02) |
| **Grade** | Conjunto de horários disponíveis de um profissional |
| **Valor congelado** | Preço gravado no agendamento no momento da reserva, imune a reajustes posteriores |

## Fontes

PDFs originais (não editar): [`entregas/Entrega 1/`](<entregas/Entrega 1/>) e [`entregas/Entrega 2/`](<entregas/Entrega 2/>). Enunciados: [Entrega 3](<entregas/Entrega 3/enunciado-entrega-3.md>) e [Entrega 4](<entregas/Entrega 4/enunciado-entrega-4.md>).
