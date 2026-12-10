# Plano e Casos de Teste — Clara Gomes Studio

> Projeto Integrador · ADS Unifacisa · Entrega 3
> Equipe: Felipe Monteiro e Maurickson Xavier
> Origem dos casos: critérios de aceitação das histórias de usuário e regras de negócio ([docs/02-requisitos.md](docs/02-requisitos.md)), lista inicial em [docs/07-plano-entrega-3.md §6](docs/07-plano-entrega-3.md#6-testes).

## 1. Objetivo e escopo

Verificar se a agenda online atende às regras de negócio e às histórias de usuário do MVP:

| Área | Requisitos cobertos |
|---|---|
| Autoagendamento público | RF01, RF02, RF04, US01, RN01, RN04 |
| Conflitos e concorrência | RF04, RNF04 |
| Confirmação e lembrete por WhatsApp | RF05, RN03, US03, RNF03 |
| Agenda do dia (proprietária e profissional) | RF06, US02 |
| Financeiro 60/40 e relatórios | RN02, US04, RF07 |
| Catálogo e permissões | RF03, US05, segurança da área administrativa |
| Interface mobile first | RNF01, US01 |

Fora do escopo desta entrega: envio real pela API do WhatsApp (o adaptador da Meta existe, mas os testes usam um provedor simulado — nenhum teste envia mensagem real), testes de carga e implantação (Entrega 4).

## 2. Estratégia e níveis de teste

| Nível | O que cobre | Ferramenta | Onde está |
|---|---|---|---|
| Unitário (API) | Regras puras: RN01, grade de horários, RN02 (60/40), RN04, status, WhatsApp, fuso | Vitest | `apps/api/tests/unit/` |
| Integração (API) | Endpoints HTTP + banco MySQL de teste: agendamento, conflito, concorrência, permissões, financeiro, fila de mensagens | Vitest + Supertest | `apps/api/tests/integracao/` |
| Componentes (web) | Telas de agendamento, confirmação, agenda e financeiro | Vitest + Testing Library | `apps/web/src/__tests__/` |
| Manual (ponta a ponta) | Fluxo completo no navegador em 360 px | Roteiro da seção 5.3 + capturas de tela | `docs/testes/evidencias/` |

Os testes de integração rodam contra um banco **separado**, recriado a cada execução. Por segurança, a suíte só roda se o nome do banco terminar em `_test` (`apps/api/tests/banco-de-teste.ts`).

## 3. Ambiente

| Item | Valor |
|---|---|
| Node.js | 22 (CI) e 24 (máquina local) |
| Banco | MySQL 8.4 (CI) e 9.2 (local), com Prisma 5.22 |
| Fuso do estúdio | UTC−3 fixo (`APP_UTC_OFFSET=-03:00`) |
| WhatsApp | Provedor simulado (`WHATSAPP_PROVIDER=console`) |
| Dados | Somente fictícios: clientes "Cliente Teste N", números `(83) 90000-NNNN` |
| CI | GitHub Actions — `.github/workflows/ci.yml` (MySQL em container) |

### Como executar

```bash
npm install
cp apps/api/.env.example apps/api/.env   # ajustar TEST_DATABASE_URL (nome terminando em _test)
npm run test:api                          # unitários + integração da API
npm run test -w apps/api -- --coverage    # com cobertura
npm run test:web                          # componentes da interface
```

## 4. Critérios de entrada e saída

**Entrada:** código compilando (`typecheck` sem erros), migrations aplicáveis em banco vazio, seed e banco de teste configurados.

**Saída (para considerar a entrega aprovada):**

1. 100% dos casos de teste das regras de negócio (RN01–RN04, conflito, 60/40) aprovados;
2. nenhum defeito crítico ou alto em aberto;
3. CI verde no GitHub Actions na branch principal;
4. defeitos encontrados registrados com a respectiva correção (seção 7).

## 5. Casos de teste

Legenda de status: ✅ aprovado · ❌ reprovado · ⏳ não executado.

### 5.1 Casos planejados (CT-01 a CT-17)

| ID | Requisito | Cenário | Pré-condição | Passos | Resultado esperado | Critério de validação | Resultado obtido | Status | Evidência |
|---|---|---|---|---|---|---|---|---|---|
| CT-01 | RN01 | Agendar em um domingo | Cenário de teste com serviços e profissionais | 1. Consultar disponibilidade de um domingo. 2. Tentar reservar 09:00. | Nenhum horário oferecido; reserva recusada | Lista vazia e HTTP 422 | Lista vazia; 422 | ✅ | `agendamento-publico.test.ts` › CT-01; `regras.test.ts` › CT-01 |
| CT-02 | RN01 | Serviço que terminaria após 19:00 | Serviço de 60 min | 1. Consultar disponibilidade. 2. Reservar às 18:30. 3. Reservar às 08:00. | Último horário oferecido é 18:00; 18:30 e 08:00 recusados | Último item = 18:00; HTTP 422 nos dois | Conforme esperado | ✅ | `agendamento-publico.test.ts` › CT-02, CT-02b |
| CT-03 | RN01 / L04 | Agendar em feriado cadastrado | Feriado cadastrado numa terça | 1. Consultar disponibilidade. 2. Reservar 09:00. | Dia bloqueado | Lista vazia e HTTP 422 | Lista vazia; 422 | ✅ | `agendamento-publico.test.ts` › CT-03 |
| CT-04 | US01 | Horário de almoço da profissional | Ana com almoço 12:00–13:00 | 1. Consultar disponibilidade da Ana (serviço de 60 min). 2. Reservar 12:00 com a Ana. | 11:30, 12:00 e 12:30 não aparecem; 11:00 e 13:00 aparecem; reserva recusada | Lista sem os horários do almoço; HTTP 409 | Conforme esperado | ✅ | `agendamento-publico.test.ts` › CT-04 |
| CT-05 | RF04 | Agendamento sobreposto para a mesma profissional | Ana com reserva 09:00–10:00 | 1. Reservar 09:30 (30 min) com a Ana. 2. Reservar 10:00 com a Ana. | Sobreposição recusada; horário encostado aceito | HTTP 409 e depois 201 | 409; 201 | ✅ | `agendamento-publico.test.ts` › CT-05 |
| CT-06 | RNF04 | Reservas **simultâneas** para o mesmo horário | Ana livre às 15:00 | 1. Disparar 5 reservas em paralelo para Ana às 15:00. 2. Repetir direto no repositório, sem a checagem prévia. | Só uma reserva é criada | Status `[201, 409, 409, 409, 409]`; 1 linha no banco; repositório devolve 1 sucesso em 4 | Conforme esperado | ✅ | `agendamento-publico.test.ts` › CT-06, CT-06b |
| CT-07 | RN04 | Cliente sem preferência | Ana (ordem 1) e Beatriz (ordem 2) fazem Pé e Mão; Juliana não | 1. Três reservas "qualquer profissional" às 10:00. 2. Mudar a ordem da Ana para 9 e reservar de novo. | 1ª → Ana; 2ª → Beatriz; 3ª recusada; com nova ordem → Beatriz | Nome da profissional na resposta; HTTP 409 na 3ª | Conforme esperado | ✅ | `agendamento-publico.test.ts` › CT-07, CT-07b; `regras.test.ts` › CT-07 |
| CT-08 | RN04 | Cliente escolhe a profissional | Beatriz com reserva às 09:00; almoço 12:30–13:30 | 1. Consultar disponibilidade da Beatriz. 2. Consultar sem preferência. | Só a grade da Beatriz é considerada | 09:00 ausente para Beatriz e presente sem preferência; 13:00 ausente e 13:30 presente para Beatriz | Conforme esperado | ✅ | `agendamento-publico.test.ts` › CT-08 |
| CT-09 | US01 | Finalizar agendamento | Horário livre | 1. Preencher nome, WhatsApp e consentimento. 2. Confirmar. | Tela de confirmação com serviço, profissional, data, horário e valor | API: HTTP 201 com os dados da confirmação. Web: tela exibe os dados | Conforme esperado: tela "Tudo Certo!" com Pé e Mão (R$ 55,00), Ana, sexta-feira 04/12, 09:00 às 10:00 e a mensagem enviada | ✅ | `agendamento-publico.test.ts` › CT-09; `Confirmacao.test.tsx`; [captura](docs/testes/evidencias/ct-09-360px-02-confirmacao.png) |
| CT-10 | RN02 / US04 | Concluir serviço de R$ 55,00 | Agendamento de Pé e Mão | 1. Marcar como CONCLUIDO. 2. Consultar o balanço do dia. | Profissional R$ 22,00; salão R$ 33,00 | `comissaoProf = 22.00`; `caixaSalao = 33.00` | Conforme esperado | ✅ | `administracao.test.ts` › CT-10; `regras.test.ts` › CT-10 |
| CT-11 | US04 | Balanço com os dados do protótipo | Ana 3 × R$ 55 e Juliana 1 × R$ 65 concluídos; 1 pendente da Beatriz | 1. Concluir os 4 atendimentos. 2. Consultar balanço como ADMIN. 3. Consultar como Ana. | Caixa R$ 138,00; Ana R$ 66,00; Juliana R$ 26,00; pendente fora | Valores exatos; profissional vê só o próprio repasse | Conforme esperado | ✅ | `administracao.test.ts` › CT-11 |
| CT-12 | US05 | Reajuste de R$ 35 para R$ 40 | Esmaltação a R$ 35 com 1 agendamento | 1. Reajustar para R$ 40. 2. Fazer novo agendamento. | Antigo mantém R$ 35 (comissão R$ 14); novo usa R$ 40 (comissão R$ 16) | `valor_final` de cada agendamento | Conforme esperado | ✅ | `administracao.test.ts` › CT-12 |
| CT-13 | US05 / L01 | PROFISSIONAL tenta editar serviço | Usuário da Ana logado | 1. `PUT /servicos/:id` com o token da Ana. | Recusado | HTTP 403 e preço inalterado | 403; preço R$ 55,00 | ✅ | `administracao.test.ts` › CT-13 |
| CT-14 | US02 | Filtrar agenda por profissional | Ana e Beatriz com atendimentos | 1. ADMIN filtra pela Ana. 2. Ana tenta ver a agenda da Beatriz. | Só atendimentos da Ana nos dois casos; profissional não vê o WhatsApp do cliente | Itens só da Ana; campo `whatsapp` ausente para a profissional | Conforme esperado | ✅ | `administracao.test.ts` › CT-14 e "PROFISSIONAL só vê a própria agenda" |
| CT-15 | RN03 / US03 | Agendamento com mais de 24h de antecedência | Reserva para daqui a 7+ dias | 1. Reservar. 2. Ler as notificações criadas. | Confirmação imediata e lembrete exatamente 24h antes, com nome, serviço, data, horário e profissional | `agendar_para = início − 24h`; texto contém os 5 dados | Conforme esperado | ✅ | `notificacoes.test.ts` › CT-15; `regras.test.ts` › RN03 |
| CT-16 | L09 | Provedor de WhatsApp falha no envio | Provedor simulado que sempre falha | 1. Processar a fila 5 vezes, avançando o relógio. | Reagenda com espera crescente (5, 10, 15, 20 min) e marca FALHOU na 5ª tentativa; não tenta antes da hora nem depois de FALHOU | `tentativas` e `agendar_para` a cada rodada; status final FALHOU | Conforme esperado | ✅ | `notificacoes.test.ts` › CT-16 |
| CT-17 | RNF01 | Telas em 360 px de largura | API e web rodando com o seed | Roteiro da seção 5.3 | Sem rolagem horizontal; ações acessíveis | Inspeção visual + `scrollWidth ≤ 360` | 6 telas medidas com `scrollWidth = 360` (Agendar, Login, Agenda, Financeiro, Serviços, Profissionais); Confirmação conferida pela captura; barra inferior com itens de 56 px de altura (medição do agente da interface) | ✅ | Seção 5.3 e capturas em `docs/testes/evidencias/` |

### 5.2 Casos complementares (segurança, LGPD e robustez)

Encontrados durante a implementação e mantidos como teste de regressão.

| ID | Cenário | Resultado esperado | Status | Teste |
|---|---|---|---|---|
| CT-18 | Reserva sem consentimento LGPD | HTTP 400 com mensagem sobre LGPD | ✅ | `agendamento-publico.test.ts` › L19 |
| CT-19 | WhatsApp inválido ou estrangeiro | HTTP 400; número estrangeiro não vira DDD brasileiro | ✅ | `regras.test.ts` › WhatsApp (DEF-02) |
| CT-20 | Login com senha errada e com e-mail inexistente | HTTP 401 com a **mesma** mensagem (não revela se o e-mail existe) | ✅ | `administracao.test.ts` › login |
| CT-21 | Área administrativa sem token ou com token adulterado | HTTP 401 | ✅ | `administracao.test.ts` |
| CT-22 | Rota inexistente | HTTP 404 (não 401) | ✅ | `administracao.test.ts` (DEF-01) |
| CT-23 | Transição de status inválida (CONCLUIDO → CANCELADO) | HTTP 422 | ✅ | `administracao.test.ts` |
| CT-24 | Cancelamento | Libera o horário e cancela mensagens pendentes | ✅ | `administracao.test.ts` |
| CT-25 | Mensagem de agendamento cancelado ou lembrete de horário já passado | Não envia; notificação CANCELADA | ✅ | `notificacoes.test.ts` |
| CT-26 | Log do provedor simulado | Não contém o número completo nem o nome do cliente | ✅ | `provedores.test.ts` |
| CT-27 | Erro da API da Meta | Mensagem de erro não contém o token | ✅ | `provedores.test.ts` |
| CT-28 | Arredondamento da comissão | As duas partes sempre somam o valor total; meio-para-cima | ✅ | `regras.test.ts` › RN02 |
| CT-29 | Valor de serviço com 3 casas ou negativo | HTTP 400 | ✅ | `administracao.test.ts` |
| CT-30 | Fuso horário (UTC−3) e virada de dia | 21:30 local continua no mesmo dia local | ✅ | `tempo.test.ts` |
| CT-32 | Caixa do profissional acumula comissões de vários dias (issue #24) | Saldo = soma das comissões dos concluídos (R$ 22 + R$ 22 + R$ 14 = R$ 58); pendente fora; extrato agrupado por dia | ✅ | `caixa.test.ts` › CT-32 |
| CT-33 | Retirada parcial do caixa | R$ 44 − R$ 30 = R$ 14 disponível; retirar o restante zera o caixa; extrato mostra a retirada com observação e quem registrou | ✅ | `caixa.test.ts` › CT-33; `Caixa.test.tsx` |
| CT-34 | Retirada maior que o saldo | HTTP 409 "Saldo insuficiente…"; saldo não fica negativo. Na tela, valor acima do saldo, zero ou com 3 casas não chega à API | ✅ | `caixa.test.ts` › CT-34; `Caixa.test.tsx` |
| CT-35 | Duas retiradas simultâneas de R$ 15 com saldo de R$ 22 | Uma aprovada (201) e outra recusada (409); saldo final R$ 7. Sem a trava `FOR UPDATE`, o teste reprova (verificado) | ✅ | `caixa.test.ts` › CT-35 |
| CT-36 | Permissões do caixa | PROFISSIONAL vê só o próprio caixa e extrato (outro → 403) e não registra nem exclui retiradas (403); sem token → 401 | ✅ | `caixa.test.ts` › CT-36; `Caixa.test.tsx` |
| CT-37 | Detalhe do Balanço do Dia (issue #26) | Cada repasse traz os atendimentos do dia em ordem de horário (hora, cliente, serviço, valor e comissão); pendentes ficam fora; nenhum WhatsApp na resposta. Na tela, tocar no nome do profissional abre e fecha a lista | ✅ | `administracao.test.ts` › CT-37; `DetalheBalanco.test.tsx` |
| CT-38 | Do extrato do caixa ao detalhe do dia (issue #26) | O link "N atendimentos" abre a aba Balanço do dia na data do lançamento, só com aquele profissional e já detalhado; "Ver todos os profissionais" tira o filtro; o filtro sobrevive ao recarregar (URL) | ✅ | `DetalheBalanco.test.tsx` |
| CT-31 | Troca da própria senha (issue #12) | Nova senha passa a valer e a antiga dá 401; senha atual errada dá 400 sem derrubar a sessão; nova senha curta ou igual à atual dá 400; sem token dá 401. Na tela **Conta**: confirmação diferente e senha curta não chegam à API, sucesso limpa o formulário, Sair volta ao login | ✅ | `administracao.test.ts` › Troca de senha; `Conta.test.tsx` |

### 5.3 Roteiro manual em 360 px (CT-09 e CT-17)

**Ambiente:** API e web rodando localmente com o seed de demonstração (dados fictícios). Navegador Chromium com janela de **360 × 780 px**, controlado por automação (Playwright). Executado em 03/12/2026 sobre o commit `842f29c`.

| Passo | Tela | Ação | Resultado obtido | `scrollWidth` | Status | Evidência |
|---|---|---|---|---|---|---|
| 1 | Agendar (Tela 1) | Escolher Pé e Mão, sexta 04/12, "Qualquer profissional" | Horários 08:30–18:00 vindos da API; 12:00 e 12:30 ausentes (almoços de Ana e Beatriz) | 360 | ✅ | [01-agendar](docs/testes/evidencias/ct-17-360px-01-agendar.png) |
| 2 | Agendar | Escolher 09:00, preencher nome e WhatsApp fictícios, marcar consentimento, confirmar | Reserva criada e atribuída a Ana, primeira na ordem (RN04) | 360 | ✅ | — |
| 3 | Confirmação (Tela 2) | — | "Tudo Certo!" com serviço, profissional, data, horário e mensagem de confirmação; log da API mostra o envio simulado com número mascarado (`5583*****0101`) | não medido (inspeção da captura) | ✅ | [02-confirmacao](docs/testes/evidencias/ct-09-360px-02-confirmacao.png) |
| 4 | Login | Abrir sem sessão | Formulário sem as senhas de demonstração (após DEF-03) | 360 | ✅ | — |
| 5 | Agenda (Tela 3) | Entrar como ADMIN, dia 03/12 | Cartões por horário com status, almoços como "Horário Bloqueado" e horários ociosos por profissional | 360 | ✅ | [03-agenda](docs/testes/evidencias/ct-17-360px-03-agenda.png) |
| 6 | Financeiro (Tela 4) | Abrir o balanço de 03/12 | Caixa (60%) R$ 138,00; Ana R$ 66,00; Juliana R$ 26,00, os mesmos números do protótipo; cores iguais às da agenda (após DEF-04) | 360 | ✅ | [04-financeiro](docs/testes/evidencias/ct-11-360px-04-financeiro.png) |
| 7 | Serviços | Abrir o catálogo | Lista e formulário sem rolagem horizontal | 360 | ✅ | [05-servicos](docs/testes/evidencias/ct-17-360px-05-servicos.png) |
| 8 | Profissionais | Abrir o cadastro | Lista e formulário sem rolagem horizontal | 360 | ✅ | — |

### 5.4 Caixa individual do profissional (L28, issue #28)

| ID | Requisito | Cenário | Resultado esperado | Status | Teste |
|---|---|---|---|---|---|
| CT-31 | L28 / RN02 | Ana com 2 Pé e Mão concluídos, 1 pendente e 1 cancelado; Beatriz com 1 concluído | Saldo da Ana R$ 44,00 (só concluídos); Beatriz R$ 22,00; Juliana R$ 0,00; extrato com os 2 créditos | ⏳ CI | `caixa.test.ts` › CT-31 |
| CT-32 | L28 | Saldo R$ 44,00; pedido de R$ 30,00 e depois de R$ 14,01 | 1º aceito (disponível cai para R$ 14,00); 2º recusado com HTTP 422; pedido de R$ 14,00 aceito | ⏳ CI | `caixa.test.ts` › CT-32 |
| CT-33 | L28 / L11 | 4 pedidos **simultâneos** de R$ 30,00 com saldo de R$ 44,00 | Status `[201, 422, 422, 422]` e 1 saque no banco (lock por profissional) | ⏳ CI | `caixa.test.ts` › CT-33 |
| CT-34 | L28 | Pagar, recusar e cancelar pedidos | Pago baixa o saldo; recusado e cancelado devolvem ao disponível; decidir de novo responde 409 | ⏳ CI | `caixa.test.ts` › CT-34 |
| CT-35 | L28 | "Repassar saldo" com R$ 4,00 em análise | Saque PAGO de R$ 40,00 (todo o disponível); repetir sem saldo responde 422 | ⏳ CI | `caixa.test.ts` › CT-35 |
| CT-36 | L28 / L01 | Ana tenta ver o caixa da Beatriz, a visão geral e pagar/recusar/repassar; ADMIN tenta pedir saque | HTTP 403 em todos; sem token 401 | ⏳ CI | `caixa.test.ts` › CT-36 |
| CT-37 | L28 / RNF01 | Aba Caixa em 360 px (profissional e ADMIN com o pagamento aberto) | Sem rolagem horizontal; ações com 44 px | ✅ `scrollWidth = 360` nas 4 telas, com a API simulada | [profissional](docs/testes/evidencias/ct-37-360px-caixa-profissional.png), [admin](docs/testes/evidencias/ct-37-360px-caixa-admin.png); `Caixa.test.tsx` (7 testes de componente) |

Validações complementares (valor zero, negativo ou com 3 casas; forma de pagamento inválida; recusa sem motivo; ids inexistentes) estão no último teste de `caixa.test.ts`.

## 6. Registro de execução

| # | Data | Versão (commit) | Executado por | Escopo | Resultado | Evidência |
|---|---|---|---|---|---|---|
| 1 | 03/12/2026 | `57eac65` | Claude Code (execução automatizada; a revisar pela equipe) | API — unitários + integração | 78 de 80 aprovados; **2 defeitos** (DEF-01, DEF-02) | [execução 1](docs/testes/evidencias/2026-12-03-api-execucao-1-com-falhas.txt) |
| 2 | 03/12/2026 | `83b6d06` | Claude Code (execução automatizada; a revisar pela equipe) | API — após correções, com cobertura | **81 de 81 aprovados**; cobertura de linhas 83,6% (regras de negócio 100%) | [execução 2](docs/testes/evidencias/2026-12-03-api-execucao-2-aprovada.txt) |

| 3 | 03/12/2026 | `0c8db40` | Claude Code (execução automatizada; a revisar pela equipe) | Web — componentes (entrega do agente da interface) | 42 de 42 aprovados, com API simulada | — |
| 4 | 03/12/2026 | `842f29c` | Claude Code (execução automatizada; a revisar pela equipe) | Ponta a ponta em 360 px contra a API real (seção 5.3) | 8 passos aprovados; **2 defeitos** (DEF-03, DEF-04) encontrados na primeira passada e corrigidos | Capturas em `docs/testes/evidencias/` |
| 5 | 03/12/2026 | `842f29c` | Claude Code (execução automatizada; a revisar pela equipe) | Web — após correções | **45 de 45 aprovados**; os testes de regressão reprovam o código anterior às correções | [execução web](docs/testes/evidencias/2026-12-03-web-execucao-aprovada.txt) |
| 6 | 10/12/2026 | branch `feat/28-caixa-profissional` | Claude Code (execução automatizada; a revisar pela equipe) | Web — componentes, incluindo a aba Caixa | **52 de 52 aprovados** | — |

A cada push, o GitHub Actions roda a suíte da API (com MySQL) e a da web — histórico na aba **Actions** do repositório.

## 7. Defeitos encontrados e correções

| ID | Severidade | Encontrado por | Descrição | Causa | Correção | Commit da correção | Status |
|---|---|---|---|---|---|---|---|
| DEF-01 | Baixa | Teste automatizado (CT-22) | Qualquer URL inexistente da API respondia **401 Não autenticado** em vez de **404**. | Os routers da agenda e do financeiro são montados em `/` e aplicavam `router.use(autenticar)`, interceptando todas as requisições que chegavam até eles. | Autenticação declarada em cada rota desses routers. | `dc20171` | Corrigido |
| DEF-02 | Alta | Teste automatizado (CT-19) | O número americano `+1 202 555 0100` era aceito como brasileiro e virava `55 12 02555-0100`. O lembrete seria enviado a **outra pessoa** — risco de LGPD. | A normalização só olhava a quantidade de dígitos (10 ou 11), sem validar o formato nacional. | Validação do formato brasileiro: celular DDD + 9 + 8 dígitos ou fixo DDD + [2–8] + 7 dígitos, DDD sem zero. Testes de regressão para DDD com zero e DDD 55. | `62003c7` | Corrigido |

| DEF-03 | Média (segurança) | Teste ponta a ponta (passo 4 da seção 5.3) | A tela de login exibia **sempre** os e-mails e senhas de demonstração. Na aplicação publicada (Entrega 4), qualquer visitante veria a senha do ADMIN do seed. | O bloco de ajuda da demonstração não dependia do ambiente. | O bloco só aparece com `VITE_MOSTRAR_ACESSO_DEMO=true`, usado apenas no ambiente local. Teste de regressão nos dois sentidos. | `67628df` | Corrigido |
| DEF-04 | Baixa (interface) | Teste ponta a ponta (passos 5 e 6) | A cor de cada profissional mudava entre as telas: Ana azul na agenda e roxa no financeiro. | A agenda usava a posição na lista de profissionais; o financeiro, um deslocamento fixo (`i + 2`). | Hook único `useProfissionaisComCor`, com cor pela ordem de cadastro em todas as telas. Teste de regressão. | `5efafcf` | Corrigido |

Os commits mostram o ciclo completo: o código com o defeito, o teste que falhou (`57eac65`), a correção e a nova execução aprovada (`83b6d06`). **Transparência:** a sequência de commits foi organizada depois que as correções já existiam. O código com defeito foi reconstruído e reproduz exatamente as mesmas falhas, e a primeira execução está salva na [evidência 1](docs/testes/evidencias/2026-12-03-api-execucao-1-com-falhas.txt).

### 7.1 Defeitos corrigidos pelo agente da interface antes do primeiro commit

Encontrados pelo próprio agente durante o desenvolvimento das telas e, por isso, sem commit separado. Ficam registrados por transparência.

| Descrição | Como foi detectado | Correção |
|---|---|---|
| Rolagem horizontal em 360 px: a faixa de datas (`fieldset`) esticava a página até 1194 px | Conferência no navegador (o ambiente de teste jsdom não calcula layout) | `min-w-0` nos `fieldset` |
| Uma falha nos relatórios escondia o balanço inteiro (Tela 4) | Revisão do fluxo de carregamento | Balanço e relatórios carregados separadamente, com teste |
| Importação de um tipo que o React Router 6 não exporta | `tsc` do build (o Vitest não checa tipos) | Tipo removido |
| Mensagem de sucesso da agenda mostrava o rótulo do botão ("Cancelar.") em vez do status ("Cancelado.") | Teste de componente | Mensagem pelo status resultante |

