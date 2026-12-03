# 07 — Plano da Entrega 3 (Implementação assistida por IA)

> **Natureza deste documento:** **plano de trabalho gerado com apoio de IA (Claude Code), pendente de validação pela equipe**, derivado do [enunciado da Entrega 3](<entregas/Entrega 3/enunciado-entrega-3.md>) e do [Product Backlog](02-requisitos.md#5-product-backlog-priorizado). Itens marcados como *sugestão* devem ser validados pela equipe.

## 1. Checklist de entrega

**Forma de entrega:** URL do repositório no GitHub.

| # | Item exigido | Onde fica no repositório | Pronto? |
|---|---|---|---|
| 1 | Código no GitHub | `apps/web` e `apps/api` (ver [L17](06-lacunas-e-decisoes.md#l17--dois-repositórios--entrega-com-uma-url)) | ✅ |
| 2 | Histórico de commits comprovando a evolução — **commits diários** | Histórico do Git, branches e pull requests | ⚠️ branches e merges, mas commits concentrados em 03/12 |
| 3 | Plano e Casos de Testes em **`TestCasePlan.md`** | Raiz do repositório | ✅ |
| 4 | **`Registro_de_Utilização_da_IA.pdf`** | Raiz do repositório (fonte em `docs/ia/`) | ✅ (revisão da equipe pendente) |

### Artefatos obrigatórios × evidência

| Artefato (enunciado) | Evidência no repositório | Pronto? |
|---|---|---|
| Código-Fonte do Projeto | Monorepo com front, API, schema Prisma e migrations | ✅ |
| Histórico de Desenvolvimento | Commits diários dos **dois integrantes**, branches por funcionalidade, PRs revisados, issues | ⚠️ sem commits do 2º integrante, sem PRs e sem issues |
| Plano e Casos de Teste | `TestCasePlan.md` | ✅ |
| Evidências de Testes | Seção de execução no `TestCasePlan.md` + saída dos testes/CI + issues de defeitos com PR de correção | ✅ (defeitos e correções no `TestCasePlan.md` §7 e nos commits) |
| Registro de Utilização da IA | `Registro_de_Utilização_da_IA.pdf` | ✅ |

## 2. Escopo funcional da Entrega 3

MVP do backlog (todos classificados como **Essencial**), com RF07 em versão simples ([L21](06-lacunas-e-decisoes.md#l21--rf07-requisito--pb-08-desejável)).

| Backlog | Funcionalidade | RF | US | Regras |
|---|---|---|---|---|
| PB-01 | Agendamento online público | RF01 | US01 | RN01, RN04 |
| PB-02 | Agenda administrativa sem conflitos | RF04 | US02 | RN01, RNF04 |
| PB-03 | Profissionais e horários de trabalho | RF03 | — | RN04 |
| PB-04 | Catálogo de serviços | RF02 | US05 | — |
| PB-05 | Lembretes via WhatsApp (24h) | RF05 | US03 | RN03, RNF03 |
| PB-06 | Fechamento de caixa e comissões 60/40 | RF06 | US04 | RN02 |
| PB-08 (parcial) | Relatórios básicos (listas) | RF07 | — | — |

Fora do escopo da E3: PB-09, PB-10, PB-11 (Futuro); dashboard com gráficos (PB-08 completo) apenas se sobrar tempo.

## 3. Decisões a tomar antes de codar

Registrar cada uma no [Registro de decisões](06-lacunas-e-decisoes.md#registro-de-decisões):

- [ ] **L17** — monorepo único (estrutura de pastas)
- [ ] **L18** — TypeScript ou JavaScript
- [ ] **L24 / L25** — dependências complementares (inclui framework de testes)
- [ ] **L01** — usuários, papéis e autenticação
- [ ] **L02, L03, L04, L05, L07, L10** — modelo de dados revisado ([proposta consolidada](06-lacunas-e-decisoes.md#proposta-consolidada-de-modelo-de-dados-revisado))
- [ ] **L11** — estratégia de concorrência
- [ ] **L12** — provedor de WhatsApp (iniciar o cadastro na Meta **no primeiro dia**, pois depende de aprovação externa)
- [ ] **L15** — granularidade da grade e fuso

## 4. Ordem de implementação (sugestão)

Cada etapa termina com testes passando e merge na `main`.

| Etapa | Entregável | IDs | Foco de teste |
|---|---|---|---|
| 0. Setup | Repositório GitHub, monorepo, `.gitignore`, `.env.example`, lint/format, CI no GitHub Actions rodando testes | L17, L19, L24 | CI verde |
| 1. Banco | `schema.prisma` revisado, migrations, seed com **dados fictícios** (4 profissionais, serviços, feriados) | L02–L10 | migrations aplicam do zero |
| 2. Acesso e cadastros | Login (ADMIN/PROFISSIONAL), CRUD de serviços, profissionais, vínculos e horários | RF02, RF03, US05, PB-03, PB-04, L01 | permissões por papel |
| 3. Motor de agenda | Cálculo de horários livres + criação de agendamento com controle de concorrência | RF04, RN01, RN04, RNF04, L11, L14, L15 | **núcleo — maior cobertura** |
| 4. Área pública | Telas 1 e 2 (agendamento e confirmação), consentimento LGPD | RF01, US01, L16, L19 | fluxo completo no celular |
| 5. Agenda administrativa | Agenda do dia, filtro por profissional, visão do profissional | US02, RF04 | filtros e ociosidade |
| 6. Financeiro | Concluir/pagar, divisão 60/40, balanço do dia, relatórios simples | RF06, RF07, US04, RN02, L06, L13 | valores monetários |
| 7. WhatsApp | `ProvedorMensagens` (Meta + Console), confirmação imediata, lembrete 24h via cron, reenvio | RF05, US03, RN03, L09, L12 | provedor simulado nos testes |
| 8. Estabilização | Testes manuais ponta a ponta, correção de defeitos, revisão de segurança, **deploy de teste** | L26 | regressão completa |

*Sugestão de divisão:* fatiar por funcionalidade (front + back da mesma etapa), para que **os dois integrantes** tenham commits em todas as camadas.

## 5. Versionamento (evidência de "Histórico de Desenvolvimento")

- **Branch principal:** `main`, sempre estável; nada é commitado direto nela.
- **Branches:** `feat/<assunto>`, `fix/<assunto>`, `test/<assunto>`, `docs/<assunto>`.
- **Commits:** diários, pequenos, em **português**, no padrão Conventional Commits — ex.: `feat(agenda): bloqueia sobreposição de horários por profissional`.
- **Pull requests:** descrição do que mudou + como foi testado + se houve uso de IA; revisão do colega antes do merge.
- **Defeitos:** cada bug vira **issue** (label `bug`) com passos, resultado esperado, resultado obtido e evidência; o PR de correção fecha a issue (`Closes #N`). Isso gera, automaticamente, o rastro de "defeitos identificados e respectivas correções".
- **Nunca commitar** `.env`, credenciais ou dados reais de clientes ([L19](06-lacunas-e-decisoes.md#l19--lgpd-consentimento-e-segredos)).

## 6. Testes

### 6.1 Estratégia (sugestão)

| Nível | O que cobre | Ferramenta |
|---|---|---|
| Unitário | Regras puras: RN01, RN02 (60/40), RN04, cálculo de horários livres | Vitest |
| Integração (API) | Endpoints + banco de teste: agendamento, conflito, permissões, financeiro | Vitest + Supertest |
| Componentes (web) | Formulário de agendamento, agenda, painel financeiro | Vitest + Testing Library |
| Manual / ponta a ponta | Fluxos completos no navegador do celular (360 px) | Roteiro no `TestCasePlan.md` + capturas de tela |

Evidências: saída dos testes (inclusive relatório de cobertura), execuções do CI no GitHub Actions, capturas de tela dos testes manuais e issues de defeitos.

### 6.2 Estrutura do `TestCasePlan.md`

1. Objetivo e escopo (funcionalidades da seção 2)
2. Estratégia e níveis de teste (6.1)
3. Ambiente (versões, banco de teste, provedor de WhatsApp simulado)
4. Critérios de entrada e saída (ex.: 100% dos casos críticos passando, nenhum defeito crítico aberto)
5. **Casos de teste** — colunas: `ID`, `Requisito`, `Cenário`, `Pré-condição`, `Passos`, `Resultado esperado`, `Critério de validação`, `Resultado obtido`, `Status`, `Evidência`
6. Registro de execução (data, versão/commit, quem executou, resultado)
7. Defeitos encontrados (link para a issue e para o PR de correção)

### 6.3 Casos de teste iniciais (sugestão derivada dos critérios de aceitação)

| ID | Requisito | Cenário | Resultado esperado |
|---|---|---|---|
| CT-01 | RN01 | Agendar em um domingo | Recusado; horário não é oferecido |
| CT-02 | RN01 | Serviço que terminaria após 19:00 | Horário não é oferecido |
| CT-03 | RN01 / L04 | Agendar em feriado cadastrado | Recusado |
| CT-04 | US01 | Horário de almoço do profissional | Não aparece como disponível |
| CT-05 | RF04 | Segundo agendamento sobreposto para o mesmo profissional | Recusado com `409 Conflict` |
| CT-06 | RNF04 | Duas reservas **simultâneas** para o mesmo horário | Apenas uma é criada |
| CT-07 | RN04 | Cliente sem preferência | Atribuído ao primeiro profissional livre **que presta o serviço** |
| CT-08 | RN04 | Cliente escolhe profissional | Só aparecem horários daquele profissional |
| CT-09 | US01 | Finalizar agendamento | Tela de confirmação exibida |
| CT-10 | RN02 / US04 | Concluir serviço de R$ 55,00 | Profissional R$ 22,00; salão R$ 33,00 |
| CT-11 | US04 | Balanço com os dados do protótipo (Ana 3 × R$ 55; Juliana 1 × R$ 65) | Caixa R$ 138,00; Ana R$ 66,00; Juliana R$ 26,00 |
| CT-12 | US05 | Reajustar serviço de R$ 35 para R$ 40 | Novos agendamentos usam R$ 40; antigos mantêm `valor_final` |
| CT-13 | US05 / L01 | Usuário PROFISSIONAL tenta editar serviço | Recusado com `403 Forbidden` |
| CT-14 | US02 | Filtrar agenda por profissional | Só os atendimentos dele aparecem |
| CT-15 | RN03 / US03 | Agendamento criado com mais de 24h de antecedência | Lembrete programado para 24h antes, com nome, serviço, data, horário e profissional |
| CT-16 | L09 | Provedor de WhatsApp falha no envio | Notificação reprocessada até o limite de tentativas |
| CT-17 | RNF01 | Telas em largura de 360 px | Sem rolagem horizontal; ações acessíveis |

## 7. Registro de Utilização da IA

### 7.1 Como coletar (durante todo o desenvolvimento)

- Manter um log contínuo em `docs/ia/registro-uso-ia.md` (fonte do PDF — ver [L27](06-lacunas-e-decisoes.md#l27--geração-dos-pdfs-exigidos)).
- **Registrar no mesmo dia** — reconstruir depois perde prompts e contexto.
- Guardar prompts reais, trechos de resposta, *diffs* "antes/depois" da correção humana e capturas de tela.
- **Primeira entrada sugerida:** esta própria documentação, gerada com Claude Code a partir dos PDFs das Entregas 1 e 2. Decisões humanas tomadas até aqui: formato Markdown; documentar fielmente o que foi entregue com as lacunas em seção separada; vários arquivos por tema + `CLAUDE.md`; fornecer os enunciados reais das Entregas 3 e 4 como contexto. As propostas do [06](06-lacunas-e-decisoes.md) ainda **não** foram decididas.

Modelo de entrada:

```markdown
### [AAAA-MM-DD] Título curto
- **Ferramenta:** (ex.: Claude Code CLI, IDE com IA, Gemini, plataforma de geração de interfaces)
- **Objetivo:** o que se queria resolver (link para issue/PR)
- **Prompt:** texto usado (ou trecho relevante), com o contexto fornecido
- **Resposta (resumo):** o que a IA produziu
- **Análise crítica:** o que estava certo, errado, inseguro ou inconsistente
- **Intervenção humana:** o que a equipe alterou, rejeitou ou complementou
- **Decisão técnica:** o que foi adotado e por quê
- **Competência demonstrada:** (ver tabela 7.2)
```

### 7.2 Competências exigidas × evidência a buscar

| Competência (enunciado) | Exemplo de evidência neste projeto |
|---|---|
| Elaborar prompts com contexto | Prompt que inclui RN01–RN04 e o schema para gerar o motor de horários |
| Decompor problemas complexos | Agendamento quebrado em: horários livres → reserva com lock → notificação |
| Orientar agentes de IA | Uso do `CLAUDE.md` e de tarefas pequenas por PR |
| Analisar e validar o código | Testes escritos pela equipe que reprovaram código gerado |
| Identificar erros e vulnerabilidades | Ex.: IA sugeriu índice único (L11), uso de `Float` para dinheiro (L07), segredo no código ou rota sem autorização |
| Refatorar e aprimorar | *Diff* antes/depois de refatoração orientada pela equipe |
| Integrar componentes de ferramentas diferentes | Ex.: componente de interface gerado em uma plataforma de geração e integrado à SPA; API gerada via CLI |

### 7.3 Estrutura do `Registro_de_Utilização_da_IA.pdf`

1. Ferramentas utilizadas e em que etapa
2. Exemplos relevantes (sugestão: 6 a 10), um por competência, no formato do modelo acima
3. Erros, inconsistências e vulnerabilidades encontrados no código gerado e como foram corrigidos
4. Decisões técnicas adotadas (referência ao [Registro de decisões](06-lacunas-e-decisoes.md#registro-de-decisões))

> O **Registro** (E3) é a coleção de evidências. O **Relatório de Utilização de IA** (E4) é a análise crítica construída a partir dele — ver [08](08-plano-entrega-4.md).

## 8. Riscos da Entrega 3

| Risco | Mitigação |
|---|---|
| Aprovação/configuração do WhatsApp demora | Começar o cadastro na Meta no primeiro dia; desenvolver com o `ConsoleProvider` |
| Concorrência na agenda mal resolvida | Etapa 3 com testes de concorrência antes de seguir (CT-05, CT-06) |
| Commits concentrados em uma pessoa ou em poucos dias | Divisão vertical por funcionalidade e meta de commit diário de cada integrante |
| Código de IA aceito sem revisão | PR obrigatório com revisão do colega; checklist de segurança no PR |
| Escopo cresce além do MVP | Seção 2 é o limite; o resto vai para o backlog |

---

Anterior: [06 — Lacunas e Decisões](06-lacunas-e-decisoes.md) · Próximo: [08 — Plano da Entrega 4](08-plano-entrega-4.md)
