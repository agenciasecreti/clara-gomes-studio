# Relatório de Utilização de IA

- **Projeto:** Clara Gomes Studio — Agenda Online
- **Disciplina:** Projeto Integrador — ADS Unifacisa · Entrega 4
- **Equipe:** Felipe Monteiro e Maurickson Xavier
- **Período coberto:** todo o ciclo do projeto (Entregas 1 a 4)
- **Repositório:** https://github.com/agenciasecreti/clara-gomes-studio

> **Natureza deste documento:** é um **rascunho gerado com apoio de IA (Claude Code), pendente de revisão da equipe** ([issue #14](https://github.com/agenciasecreti/clara-gomes-studio/issues/14)). Segue a estrutura sugerida no [docs/08 §5](../08-plano-entrega-4.md#5-relatório_de_utilização_de_iapdf--estrutura-sugerida). Os trechos marcados com **[a completar pela equipe]** dependem de informação que só a equipe tem, como as fases anteriores ao repositório e a opinião dos integrantes.
>
> A matéria-prima é o [Registro de Utilização da IA](registro-uso-ia.md) da Entrega 3, já entregue e mantido sem alterações, mais as entradas da [seção 9](#9-registro-complementar-após-a-entrega-3), que cobrem o trabalho posterior à E3. Os prompts entre aspas são reproduzidos literalmente.
>
> PDF: `npm run docs:pdf -- docs/ia/relatorio-uso-ia.md "Relatório_de_Utilização_de_IA.pdf"`.

## 1. Introdução

**Objetivo:** analisar como a IA foi usada no projeto, o que ela acelerou, onde errou e onde a equipe precisou intervir.

**Metodologia:** a revisão humana é obrigatória, conforme o Plano de IA da Entrega 1. **[a completar pela equipe: resumo do plano da E1]**

**Como as regras foram impostas à IA:**
- O [`CLAUDE.md`](../../CLAUDE.md) é lido pelo agente no início de cada sessão. Ele define a stack, as regras de negócio, as convenções e a regra "se tocar uma lacuna não decidida, pergunte antes".
- A partir de 10/12/2026, também o **fluxo obrigatório issue → branch → PR** ([seção 9.5](#95-10122026-fluxo-issue--branch--pr-registrado-no-claudemd)).

## 2. Ferramentas por fase

| Fase | Ferramenta | Uso |
|---|---|---|
| E1 | Gemini | Elicitação e documentos **[a completar pela equipe]** |
| E2 | **[a completar pela equipe]** | Modelagem e protótipos |
| E3 | Claude Code (extensão do VS Code), subagente de interface, revisor, Playwright e GitHub Actions | Detalhado no [Registro da E3, seção 1](registro-uso-ia.md#1-ferramentas-utilizadas) |
| E4 | **Claude Code em sessão na nuvem** (claude.ai/code, contêiner temporário) | Implantação, correções, novas funcionalidades e documentação |
| E4 | **Conector do Railway** (MCP) | O agente criou e configurou o projeto, os serviços e as variáveis, e leu logs de build e de execução |
| E4 | **GitHub CLI** (`gh api`) | Abertura de issues e PRs |
| E4 | **Playwright** e **MySQL local** no contêiner | Conferência visual em 360 px e suíte de integração da API |
| E4 | **[a completar pela equipe]** | Slides e manual do usuário |

## 3. Principais contribuições

- **Implantação de ponta a ponta:** a IA analisou o repositório e configurou no Railway três serviços (MySQL, API e web). Ela também diagnosticou sozinha três falhas de build ou deploy, lendo os logs ([9.1](#91-10122026-implantação-no-railway)).
- **Diagnóstico de defeito visual sem acesso ao navegador do usuário:** a partir de uma captura de tela, a IA localizou a causa na ordem das classes no CSS gerado, e não no HTML ([9.2](#92-10122026-botão-sim-confirmar-sem-texto-issue-2)).
- **Teste antes da correção** em todas as issues da E4: cada teste novo reprovou o código antigo antes da mudança.
- **Segurança proativa:** a IA apontou que as senhas de demonstração continuavam válidas na URL pública e propôs opções. Daí nasceu a tela de troca de senha ([9.6](#96-10122026-troca-da-própria-senha-issue-12)).
- **[a completar pela equipe: estimativa de tempo economizado, se houver]**

## 4. Dificuldades

- **Comandos plausíveis, mas errados para a plataforma:** o primeiro comando de build no Railway repetia uma instalação que a plataforma já fazia, e o build quebrou ([9.1](#91-10122026-implantação-no-railway)).
- **Comportamentos implícitos da plataforma:**
  - deploys ignorados por causa dos *watch patterns*;
  - um *redeploy* que reaproveita a configuração antiga.

  Nenhum desses dois comportamentos aparece no erro; só a leitura dos logs e da documentação revelou a causa.
- **Ambiente do agente com restrições de rede:**
  - a API GraphQL do GitHub e o acesso direto às URLs publicadas foram bloqueados pelo proxy da sessão;
  - a IA contornou com a API REST do GitHub e com os logs e o health check do Railway;
  - o **teste de fumaça na URL pública não pôde ser feito pela IA** e fica com a equipe.
- **[a completar pela equipe: dificuldades das E1–E3 na visão dos integrantes]**

## 5. Limitações

- **Sessão efêmera:** o contêiner da sessão é descartado. Um PDF gerado no início da conversa se perdeu com a troca de contêiner, e regras combinadas na conversa só persistem se forem escritas no repositório (motivo da [9.5](#95-10122026-fluxo-issue--branch--pr-registrado-no-claudemd)).
- **Erro operacional do próprio agente:** durante uma conferência visual, a IA fez um commit no branch errado (temporário) e precisou mover o trabalho para o branch certo ([9.3](#93-10122026-ícones-na-barra-de-navegação-issue-4)).
- **Escopo controlado:** a IA não revogou tokens já emitidos na troca de senha, por exigir estado no servidor, e deixou o caso registrado como limite ([9.6](#96-10122026-troca-da-própria-senha-issue-12)).
- Limites da E3: [Registro, seção 2.8](registro-uso-ia.md#28-limites-da-ferramenta-observados).

## 6. Intervenções humanas necessárias

| Caso | Intervenção | Impacto |
|---|---|---|
| Implantação | Felipe escolheu: front como serviço separado, WhatsApp no modo simulado (*console*) e seed uma única vez | Evitou envio real de mensagens e dados de demonstração duplicados |
| Trava do seed em produção | A trava escrita pela equipe na E3 (`SEED_FORCAR`) **barrou** o seed da IA | A IA não removeu a trava: liberou só naquela execução e reverteu a configuração |
| Fluxo de trabalho | Felipe instituiu "issue antes de alterar" | Rastreabilidade de cada mudança (issue → PR → teste) |
| Senhas de demonstração | Felipe escolheu a tela de troca de senha entre as opções da IA | Funcionalidade nova (#12) |
| Revisão e merge | Todos os PRs da E4 aguardam revisão e merge da equipe | **[a completar pela equipe: o que foi alterado na revisão]** |

Casos da E3: [Registro, seções 2 e 3](registro-uso-ia.md#2-exemplos-relevantes).

## 7. Análise crítica e lições aprendidas

**[a completar pela equipe]**. Pontos sugeridos pela IA para discussão:
- A IA acerta mais quando a regra está **escrita** (`CLAUDE.md`, issues com critérios de aceite) do que quando está só na conversa.
- Testes escritos antes da correção funcionam como juiz independente do código gerado, como já mostrado na E3 com o DEF-01 e o DEF-02.
- Travas de segurança no código (como `SEED_FORCAR`) protegem também contra a própria IA.
- Em infraestrutura, a IA precisa **ler o log real**: a primeira hipótese costuma ser plausível e errada.

## 8. Conclusão

**[a completar pela equipe]**

## 9. Registro complementar (após a Entrega 3)

Entradas no modelo do [docs/07 §7](../07-plano-entrega-3.md#7-registro-de-utilização-da-ia). Os commits indicados são os dos branches dos PRs e podem mudar de hash no merge.

### 9.1 [10/12/2026] Implantação no Railway

- **Ferramenta:** Claude Code (sessão na nuvem) com o conector do Railway.
- **Objetivo:** publicar a aplicação com URL pública para a avaliação (item 2 do [docs/08](../08-plano-entrega-4.md)).
- **Prompt:** "analise o projeto e me dê um resumo. quero fazer o deploy dele no railway".
- **Resposta (resumo):**
  - A IA resumiu o monorepo e perguntou três decisões: onde hospedar o front, qual provedor de WhatsApp usar e se devia rodar o seed.
  - Depois criou o projeto com MySQL, API e web e configurou:
    - build, *pre-deploy* com as migrations, health check em `/api/saude` e *watch patterns* por app;
    - as variáveis, com `DATABASE_URL` referenciando o MySQL e um `JWT_SECRET` aleatório gerado na hora;
    - os domínios públicos.
- **Análise crítica:** três problemas surgiram e foram diagnosticados pelos logs:
  1. **Build quebrado (`EBUSY`):** a IA tinha colocado `npm ci --include=dev` no comando de build, mas o Railpack já instala as dependências de desenvolvimento. A reinstalação colidiu com o cache do Vite. Correção: remover o comando duplicado.
  2. **Deploy ignorado (`SKIPPED`):** os *watch patterns* impediam o primeiro deploy do serviço novo. Correção: limpar temporariamente os padrões, disparar o build e restaurá-los.
  3. **Seed que não rodava:** o *redeploy* reaproveitava a configuração anterior, e reverter o *pre-deploy* cedo demais também pulava o seed. Correção: configurar o seed, disparar um deploy novo, esperar o sucesso e só então reverter para "somente migrations".
- **Intervenção humana:**
  - Felipe decidiu: front em serviço separado, WhatsApp em modo *console* e seed uma única vez.
  - A trava escrita pela equipe na E3 recusou o seed em produção ("Seed bloqueado em produção. Defina SEED_FORCAR=true"). A IA **não alterou a trava**: passou `SEED_FORCAR=true` só naquele comando e conferiu depois que a configuração final ficou limpa.
- **Decisão técnica:** registrada como L26 no [Registro de decisões](../06-lacunas-e-decisoes.md#registro-de-decisões) e documentada no README ([issue #8](https://github.com/agenciasecreti/clara-gomes-studio/issues/8), PR #9, `3a48e05`).
- **Pendências:**
  - a IA não conseguiu abrir as URLs públicas (bloqueio de rede da sessão), então o **teste de fumaça fica com a equipe**;
  - as senhas de demonstração continuam ativas em produção, o que levou à [9.6](#96-10122026-troca-da-própria-senha-issue-12).
- **Competências:** orientar agentes de IA; analisar e validar (leitura de logs); identificar riscos.

### 9.2 [10/12/2026] Botão "Sim, confirmar" sem texto (issue #2)

- **Ferramenta:** Claude Code e Vitest.
- **Objetivo:** corrigir o botão de confirmação da Agenda, que só mostrava o texto no hover ([issue #2](https://github.com/agenciasecreti/clara-gomes-studio/issues/2)).
- **Prompt:** "a primeira é esse botão no admin de confirmação. ele só aparece o texto depois que passa o mouse em cima", com uma captura de tela.
- **Resposta (resumo):**
  - A classe base dos botões de ação tinha `bg-white`, e o botão de confirmação acrescentava `bg-marca-600`.
  - Com duas classes de fundo no mesmo elemento, o Tailwind não segue a ordem do atributo `class`, e sim a ordem no CSS gerado. Ali `.bg-white` vem depois, então o fundo ficava branco sob o texto branco.
  - A IA conferiu isso no CSS do build antes de corrigir.
  - Correção: cada botão passou a ter uma única cor de fundo.
- **Análise crítica:**
  - O teste novo verifica que cada botão tem **uma** classe `bg-*`. Ele reprovou o código antigo e aprovou o corrigido.
  - A causa não aparece no HTML nem no jsdom; só o CSS gerado a revela.
- **Intervenção humana:**
  - Felipe identificou o defeito e enviou a captura.
  - Antes da correção, instituiu o fluxo "issue antes de alterar".
- **Decisão técnica:** uma única classe de fundo por elemento (PR #3, `1aaec37`).
- **Competências:** identificar erros; analisar e validar o código.

### 9.3 [10/12/2026] Ícones na barra de navegação (issue #4)

- **Ferramenta:** Claude Code, Vitest e Playwright.
- **Objetivo:** ícones nos itens da barra inferior do painel ([issue #4](https://github.com/agenciasecreti/clara-gomes-studio/issues/4)).
- **Prompt:** "utilize icones nas barras de menu.", com uma captura da barra.
- **Resposta (resumo):**
  - Novo componente `Icone` com SVGs inline no traço do Lucide (licença ISC), marcados como decorativos (`aria-hidden`). O nome acessível continua sendo o texto.
  - Um teste verifica o ícone em cada item.
  - Conferência visual em 360 px.
- **Análise crítica:**
  - A IA **não adicionou** a biblioteca `lucide-react`. Seriam cinco ícones, e o `CLAUDE.md` restringe a stack e as dependências (L24).
  - Durante a conferência visual, a IA fez um commit no branch temporário errado e depois moveu o trabalho para o branch certo. Erro operacional, sem efeito no resultado final.
- **Intervenção humana:** Felipe pediu a mudança; a revisão e o merge ficam com a equipe.
- **Decisão técnica:** SVG inline, sem dependência nova (PR #5, `85b9462`).
- **Competências:** orientar agentes; decisão técnica com critério (custo de dependência).

### 9.4 [10/12/2026] Documentação da implantação (issue #8)

- **Ferramenta:** Claude Code.
- **Objetivo:** documentar a implantação e registrar a decisão de hospedagem (L26) ([issue #8](https://github.com/agenciasecreti/clara-gomes-studio/issues/8)).
- **Resposta (resumo):**
  - Nova seção "Implantação (Railway)" no README: URLs, serviços, variáveis, procedimento do seed e manutenção.
  - L26 registrada no docs/06 e no `CLAUDE.md`.
  - Status atualizado no docs/README e no docs/08.
- **Análise crítica:**
  - O README avisa que as senhas de demonstração existem em produção.
  - Nenhum segredo foi escrito: o `JWT_SECRET` aparece só pelo nome.
- **Intervenção humana:** revisão pendente.
- **Decisão técnica:** PR #9, `3a48e05`.

### 9.5 [10/12/2026] Fluxo issue → branch → PR registrado no `CLAUDE.md`

- **Ferramenta:** Claude Code.
- **Objetivo:** tornar permanente uma regra combinada na conversa ([issue #10](https://github.com/agenciasecreti/clara-gomes-studio/issues/10)).
- **Prompt:** "vamos a algumas issues, no github antes de fazer a alteração registre a issue e depois parta para a solução para ela. sempre faça assim a partir de agora."
- **Resposta (resumo):** a IA escreveu o fluxo no `CLAUDE.md`, em quatro passos:
  1. abrir a issue;
  2. criar o branch `<tipo>/<nº>-<assunto>`;
  3. escrever primeiro o teste que reproduz o problema e conferir em 360 px;
  4. fazer o commit com `Closes #N` e abrir o PR, deixando o merge para a equipe.
- **Análise crítica:**
  - A nova regra conflitava com outra já existente: "só faça commit ou push quando for pedido".
  - A IA explicitou a exceção no próprio texto, em vez de ignorar uma das duas regras.
  - Motivo do registro: a sessão do agente é efêmera, e uma regra que fica só na conversa se perde.
- **Intervenção humana:** a regra é de Felipe; a revisão do texto fica com a equipe.
- **Decisão técnica:** PR #11, `ade458c`.
- **Competências:** orientar agentes de IA (instruções persistentes).

### 9.6 [10/12/2026] Troca da própria senha (issue #12)

- **Ferramenta:** Claude Code, Vitest/Supertest com MySQL local e Playwright.
- **Objetivo:** permitir trocar as senhas de demonstração publicadas sem depender do seed ([issue #12](https://github.com/agenciasecreti/clara-gomes-studio/issues/12)).
- **Prompt / contexto:**
  - A IA apontou o risco das senhas `admin123` e `prof123` na URL pública e ofereceu opções.
  - Felipe escolheu "Tela de troca de senha".
- **Resposta (resumo):**
  - Na API, `PATCH /auth/senha`, com estas regras:
    - confere a senha atual com bcrypt;
    - exige nova senha com 8 a 72 caracteres, diferente da atual;
    - aplica limite de tentativas.
  - Na web, a tela **Minha conta**. Na barra, "Sair" virou "Conta" para não passar de 5 itens em 360 px.
  - Testes: 4 de integração e 6 de componente, todos reprovando antes da implementação.
  - Suítes finais: 85/85 na API e 52/52 na web.
- **Análise crítica:**
  - **Senha atual errada responde 400, e não 401.** O interceptor do front encerra a sessão em qualquer 401, então quem só errou a digitação seria deslogado. A IA chegou a isso lendo o interceptor existente, e o teste garante o comportamento.
  - O máximo de 72 caracteres vem do limite do bcrypt.
  - **Limite assumido:** tokens já emitidos continuam válidos até expirar (8h).
  - O componente de mostrar/ocultar senha do PR #7, aberto em outra thread, **não** foi reutilizado, para não criar dependência de um PR não mergeado. O PR registra essa troca como próximo passo.
- **Intervenção humana:** Felipe escolheu a solução; a revisão e o merge ficam com a equipe. **Depois do deploy, a equipe deve trocar as senhas de demonstração em produção.**
- **Decisão técnica:** PR #13, `e7aafa7`, empilhado sobre o PR #5.
- **Competências:** identificar vulnerabilidade; analisar e validar; decompor (API → tela → navegação).

### 9.7 Erros e riscos encontrados após a E3

Continuação da [tabela 3 do Registro](registro-uso-ia.md#3-erros-inconsistências-e-vulnerabilidades-encontrados).

| # | Origem | Problema | Como foi detectado | Correção |
|---|---|---|---|---|
| 14 | Configuração gerada pela IA | `npm ci` duplicado quebrava o build no Railway | Log de build | Comando removido |
| 15 | Interface da E3 | Botão "Sim, confirmar" com texto branco sobre fundo branco | Relato de Felipe com captura | Uma classe de fundo por botão (#2) |
| 16 | Implantação | Senhas de demonstração válidas na URL pública | Análise da IA após o deploy | Tela de troca de senha (#12); troca em produção pendente |
| 17 | Operação do agente | Commit em branch temporário errado | Conferência do próprio agente | Trabalho movido para o branch certo |
