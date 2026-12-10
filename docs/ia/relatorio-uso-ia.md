# Relatório de Utilização de IA

- **Projeto:** Clara Gomes Studio — Agenda Online
- **Disciplina:** Projeto Integrador — ADS Unifacisa · Entrega 4
- **Equipe:** Felipe Monteiro e Maurickson Xavier
- **Período coberto:** todo o ciclo do projeto (Entregas 1 a 4)
- **Repositório:** https://github.com/agenciasecreti/clara-gomes-studio

> **Natureza deste documento:** foi escrito com apoio de IA (Claude Code) e completado com as informações e a avaliação da equipe, enviadas por Felipe em 10/12/2026 (issues [#14](https://github.com/agenciasecreti/clara-gomes-studio/issues/14), [#29](https://github.com/agenciasecreti/clara-gomes-studio/issues/29) e [#34](https://github.com/agenciasecreti/clara-gomes-studio/issues/34)). Segue a estrutura sugerida no [docs/08 §5](../08-plano-entrega-4.md#5-relatório_de_utilização_de_iapdf--estrutura-sugerida).
>
> A matéria-prima é o [Registro de Utilização da IA](registro-uso-ia.md) da Entrega 3, já entregue e mantido sem alterações, mais as entradas da [seção 9](#9-registro-complementar-após-a-entrega-3), que cobrem o trabalho posterior à E3. Os prompts entre aspas são reproduzidos literalmente.
>
> PDF: `npm run docs:pdf -- docs/ia/relatorio-uso-ia.md "Relatório_de_Utilização_de_IA.pdf"`.

## 1. Introdução

**Objetivo:** analisar como a IA foi usada no projeto, o que ela acelerou, onde errou e onde a equipe precisou intervir.

**Metodologia:** a revisão humana é obrigatória, conforme o [Plano de Utilização de IA](https://github.com/agenciasecreti/clara-gomes-studio/blob/main/docs/entregas/Entrega%201/Plano_de_Utiliza%C3%A7%C3%A3o_de_IA.pdf) da Entrega 1. O plano previa o Google Gemini para análise, elicitação e refinamento dos documentos e o Claude Code para a codificação nas fases seguintes, sempre neste fluxo:
1. **Entrada de dados reais:** os prompts levam o que foi coletado na entrevista com Clara Gomes em 06/11/2026, para a IA não inventar requisitos genéricos.
2. **Geração base:** a IA propõe estruturas, como a divisão 60/40 e a integração com o WhatsApp.
3. **Validação da equipe:** revisão crítica de todo artefato e de todo código gerado, quanto a consistência, segurança, viabilidade técnica e escopo da disciplina.

**Como as regras foram impostas à IA:**
- O [`CLAUDE.md`](../../CLAUDE.md) é lido pelo agente no início de cada sessão. Ele define a stack, as regras de negócio, as convenções e a regra "se tocar uma lacuna não decidida, pergunte antes".
- A partir de 10/12/2026, também o **fluxo obrigatório issue → branch → PR** ([seção 9.5](#95-10122026-fluxo-issue--branch--pr-registrado-no-claudemd)).

## 2. Ferramentas por fase

| Fase | Ferramenta | Uso |
|---|---|---|
| E1 | Google Gemini | Processar a transcrição da entrevista, organizar as dores do negócio, estruturar o Documento de Visão, formatar as Histórias de Usuário e priorizar o Product Backlog |
| E2 | ChatGPT (usado por Maurickson) | Diagramas de modelagem, modelo de dados e protótipos de interface |
| E3 | Claude Code (extensão do VS Code), subagente de interface, revisor, Playwright e GitHub Actions | Detalhado no [Registro da E3, seção 1](registro-uso-ia.md#1-ferramentas-utilizadas) |
| E4 | **Claude Code em sessão na nuvem** (claude.ai/code, contêiner temporário) | Implantação, correções, novas funcionalidades e documentação |
| E4 | **Conector do Railway** (MCP) | O agente criou e configurou o projeto, os serviços e as variáveis, e leu logs de build e de execução |
| E4 | **GitHub CLI** (`gh api`) | Abertura de issues e PRs |
| E4 | **Playwright** e **MySQL local** no contêiner | Conferência visual em 360 px e suíte de integração da API |
| E4 | **Playwright** com o seed fictício | 15 capturas em 360 px para o Manual do Usuário ([9.11](#911-10122026-manual-do-usuário-e-readme-issues-16-e-17)) |
| E4 | **Navegador embutido do app Claude** no computador de Felipe | Smoke test na URL pública, que o contêiner não alcança ([9.12](#912-10122026-smoke-test-na-url-pública-issue-30)) |
| E4 | **Claude (tipo Slides dos Artifacts) e pptxgenjs** | Slides da apresentação final, gerados pela IA a partir do roteiro do docs/08 §6 e exportados em PowerPoint. Felipe apontou um erro no título do slide de regras ("quatro regras" numa tabela com cinco) e a IA corrigiu |

## 3. Principais contribuições

- **Implantação de ponta a ponta:** a IA analisou o repositório e configurou no Railway três serviços (MySQL, API e web). Ela também diagnosticou sozinha três falhas de build ou deploy, lendo os logs ([9.1](#91-10122026-implantação-no-railway)).
- **Diagnóstico de defeito visual sem acesso ao navegador do usuário:** a partir de uma captura de tela, a IA localizou a causa na ordem das classes no CSS gerado, e não no HTML ([9.2](#92-10122026-botão-sim-confirmar-sem-texto-issue-2)).
- **Teste antes da correção** em todas as issues da E4: cada teste novo reprovou o código antigo antes da mudança.
- **Segurança proativa:** a IA apontou que as senhas de demonstração continuavam válidas na URL pública e propôs opções. Daí nasceu a tela de troca de senha ([9.6](#96-10122026-troca-da-própria-senha-issue-12)).
- **Concorrência verificada por teste de mutação:** no caixa por profissional, a IA removeu de propósito a trava `FOR UPDATE` e mostrou que o teste de duas retiradas simultâneas reprovava; com a trava, passava ([9.9](#99-10122026-caixa-por-profissional-issue-24)).
- **Documentação que revela defeitos:** ao escrever o Manual do Usuário conferindo cada frase no código, a IA encontrou cinco problemas reais, como feriados cadastrados só para 2026 ([9.11](#911-10122026-manual-do-usuário-e-readme-issues-16-e-17)).
- **Tempo:** na estimativa da equipe, fazer todo o trabalho sem IA levaria **no mínimo 45 dias**. Com IA, foi feito em **menos de uma semana**.

## 4. Dificuldades

- **Comandos plausíveis, mas errados para a plataforma:** o primeiro comando de build no Railway repetia uma instalação que a plataforma já fazia, e o build quebrou ([9.1](#91-10122026-implantação-no-railway)).
- **Comportamentos implícitos da plataforma:**
  - deploys ignorados por causa dos *watch patterns*;
  - um *redeploy* que reaproveita a configuração antiga.

  Nenhum desses dois comportamentos aparece no erro; só a leitura dos logs e da documentação revelou a causa.
- **Ambiente do agente com restrições de rede:**
  - a API GraphQL do GitHub e o acesso direto às URLs publicadas foram bloqueados pelo proxy da sessão;
  - a IA contornou com a API REST do GitHub e com os logs e o health check do Railway;
  - o teste de fumaça na URL pública só foi possível depois, pelo navegador embutido do app Claude no computador de Felipe, e mesmo assim só a parte que não grava dados ([9.12](#912-10122026-smoke-test-na-url-pública-issue-30)).
- **Trabalho em paralelo:** com várias conversas do agente abertas ao mesmo tempo (manual, README, caixa), dois PRs passaram a editar o mesmo checklist do `docs/08`. A IA teve de empilhar um PR sobre o outro e evitar arquivos compartilhados nos seguintes.
- **Levantamento de requisitos (E1):** a maior dificuldade foi obter na entrevista as informações necessárias para os requisitos. A IA organiza e estrutura o que recebe, mas não substitui a conversa com a cliente. Lacunas da entrevista só apareceram depois, como as 27 lacunas do [docs/06](../06-lacunas-e-decisoes.md).
- **WhatsApp em produção:** o adaptador da WhatsApp Cloud API está pronto e testado, mas o envio real ainda não foi ativado. Ele depende de uma conta business da Meta, que precisa ser contratada pela cliente. Até lá, a aplicação publicada usa o provedor simulado (*console*). A IA ajudou a isolar a dependência com a interface `ProvedorMensagens`, mas não resolve uma pendência comercial.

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
| Caixa por profissional | Felipe aprovou o desenho (saldo acumulado, retiradas, nunca negativo) antes da implementação | A IA não decidiu sozinha uma regra financeira nova |
| Detalhe do balanço | Felipe pediu o detalhe e o link do extrato; a IA escolheu guardar os filtros na URL | Escolha de interface aberta para revisão |
| Smoke test | A IA não gravou dados nem digitou senhas em produção | Os fluxos com gravação ficaram para a equipe ([9.12](#912-10122026-smoke-test-na-url-pública-issue-30)) |
| Revisão e merge | Todos os PRs da E4 passam por revisão e merge da equipe | Os PRs já mergeados (#23, #25, #27) entraram **sem alteração no código** gerado pela IA. A equipe decidiu o que fazer, aprovou os desenhos e conferiu os testes; a escrita do código ficou toda com a IA |

Casos da E3: [Registro, seções 2 e 3](registro-uso-ia.md#2-exemplos-relevantes).

## 7. Análise crítica e lições aprendidas

**Avaliação da equipe:** é totalmente possível usar a IA para desenvolver o projeto de forma mais ágil, e a equipe não encontrou nenhuma limitação que justificasse deixar de usá-la. Os números confirmam: a estimativa sem IA era de no mínimo 45 dias, e o trabalho foi feito em menos de uma semana ([seção 3](#3-principais-contribuições)).

**O que tornou isso possível, segundo o próprio registro do projeto:**
- A IA acerta mais quando a regra está **escrita** (`CLAUDE.md`, issues com critérios de aceite) do que quando está só na conversa.
- Testes escritos antes da correção funcionam como juiz independente do código gerado, como já mostrado na E3 com o DEF-01 e o DEF-02.
- Travas de segurança no código (como `SEED_FORCAR`) protegem também contra a própria IA.
- Em infraestrutura, a IA precisa **ler o log real**: a primeira hipótese costuma ser plausível e errada.

**Ressalvas:** a ausência de limites vale para o desenvolvimento. As dificuldades que restaram não eram de IA: o levantamento de requisitos dependeu da entrevista com a cliente, e o envio real pelo WhatsApp depende da conta business que só a cliente pode contratar ([seção 4](#4-dificuldades)). Os erros da IA registrados na [seção 9.13](#913-erros-e-riscos-encontrados-após-a-e3) foram todos pegos por testes, logs ou conferência, o que mostra que a agilidade veio acompanhada de verificação, e não no lugar dela.

## 8. Conclusão

A IA foi usada em todo o ciclo do projeto: Gemini na elicitação e nos documentos da E1, ChatGPT na modelagem e nos protótipos da E2 e Claude Code na implementação, nos testes, na implantação e na documentação das E3 e E4. Com ela, a equipe entregou e publicou o MVP do backlog (PB-01 a PB-06), com 38 casos de teste e todas as regras de negócio cobertas, em menos de uma semana de desenvolvimento.

A conclusão da equipe é que a IA torna o desenvolvimento muito mais ágil, e não foi encontrada nenhuma limitação que impedisse seu uso neste projeto. O registro mostra que isso funcionou apoiado em três práticas: regras escritas que a IA lê a cada sessão, testes que julgam o código independentemente de quem o escreveu e decisões de negócio tomadas pela equipe. Foi assim que os erros da IA apareceram antes de chegar à cliente.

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

### 9.7 [10/12/2026] Mostrar/ocultar senha na tela Minha conta (issue #20)

- **Ferramenta:** Claude Code, Vitest e Playwright.
- **Objetivo:** reutilizar o botão de mostrar senha do login nos três campos da tela Minha conta.
- **Resposta (resumo):** o componente `CampoSenha` ganhou a prop `nomeDoCampo`, e os botões passaram a se chamar "Mostrar senha atual", "Mostrar nova senha" e "Mostrar confirmação da senha". O teste novo falhou antes da mudança; suíte web 57/57.
- **Análise crítica:** a IA preferiu nomes distintos a um rótulo genérico repetido, porque um leitor de tela listaria três botões "Mostrar senha" iguais.
- **Intervenção humana:** Felipe revisou e fez o merge.
- **Decisão técnica:** PR #23.

### 9.8 [10/12/2026] Rascunho deste relatório (issue #14)

- **Ferramenta:** Claude Code.
- **Objetivo:** montar a estrutura do docs/08 §5 a partir do Registro da E3 e do histórico do repositório.
- **Análise crítica:** a IA marcou como **[a completar pela equipe]** tudo o que não estava no repositório (fases E1 e E2, opinião dos integrantes), em vez de inventar.
- **Decisão técnica:** PR #15.

### 9.9 [10/12/2026] Caixa por profissional (issue #24)

- **Ferramenta:** Claude Code, Vitest/Supertest com MySQL local e Playwright.
- **Objetivo:** mostrar quanto cada profissional tem a receber no total e registrar os pagamentos (retiradas).
- **Prompt / contexto:** Felipe pediu o caixa individual; a IA propôs o desenho e Felipe aprovou antes da implementação.
- **Resposta (resumo):**
  - tabela `retiradas`; saldo = comissões dos atendimentos concluídos − retiradas, calculado por agregação (como na L06);
  - saldo **nunca negativo**: barrado na tela e recusado pela API (409);
  - trava `SELECT ... FOR UPDATE` por profissional, o mesmo padrão da L11;
  - abas "Caixa dos profissionais" (ADMIN) e "Meu caixa" (PROFISSIONAL);
  - CT-32 a CT-36; API 92/92 e web 66/66.
- **Análise crítica:** para provar que a trava era necessária, a IA rodou o CT-35 **sem** ela: duas retiradas simultâneas de R$ 15 com saldo de R$ 22 passaram as duas, e o teste reprovou 3 de 3 vezes.
- **Intervenção humana:** desenho aprovado por Felipe; revisão e merge pela equipe.
- **Decisão técnica:** ampliação da L06 no Registro de decisões; PR #25.

### 9.10 [10/12/2026] Detalhe do Balanço do Dia (issue #26)

- **Ferramenta:** Claude Code, Vitest e Playwright.
- **Objetivo:** ver quais atendimentos compõem o repasse de cada profissional no dia, e chegar a eles a partir do extrato do caixa.
- **Resposta (resumo):** a resposta de `GET /financeiro/balanco` ganhou os itens do dia; na tela, tocar no profissional abre a lista, e o extrato tem um link para o dia filtrado. CT-37 e CT-38; API 93/93 e web 69/69.
- **Análise crítica:** a IA manteve a regra de LGPD da agenda: aparece só o nome do cliente, nunca o WhatsApp, e o teste confere isso. Guardar os filtros na URL foi decisão da IA, aberta para revisão.
- **Decisão técnica:** PR #27.

### 9.11 [10/12/2026] Manual do Usuário e README (issues #16 e #17)

- **Ferramenta:** Claude Code e Playwright.
- **Objetivo:** produzir dois artefatos obrigatórios da E4: o `Manual_do_Usuário.pdf` e o `README.md` como Documentação Técnica.
- **Resposta (resumo):**
  - Manual por perfil (cliente, proprietária, profissional) com 15 capturas em 360 px e perguntas frequentes;
  - README nas 12 seções do docs/08 §3, com cada variável de ambiente conferida no código.
- **Análise crítica:**
  - O script de PDF transformava as imagens em links do GitHub, e elas saíam quebradas. A IA percebeu ao conferir o PDF e corrigiu o script.
  - Ao conferir cada frase no código, a IA encontrou cinco problemas que **não** corrigiu, por estarem fora do escopo: feriados só de 2026 no seed, falta de tela para bloqueios avulsos, profissional nova sem login, redirecionamento para a tela Conta no login seguinte e um checkbox fora do design system.
- **Intervenção humana:** revisão e merge pela equipe; decidir quais achados viram issues.
- **Decisão técnica:** PRs #18 e #19.

### 9.12 [10/12/2026] Smoke test na URL pública (issue #30)

- **Ferramenta:** Claude Code com o navegador embutido do app Claude no computador de Felipe.
- **Prompt:** "vamos finalizar a entrega do projeto para a aula com base no que diz o documento de entrega da fase 4".
- **Resposta (resumo):** a IA comparou o enunciado com o repositório e identificou o smoke test como pendência. Executou 10 verificações sem gravar dados (saúde, CORS, 360 px, RN01, RN04, consentimento, 401 e 404), todas aprovadas, e registrou em `docs/testes/smoke-test-entrega-4.md`.
- **Análise crítica:** a IA **não** fez agendamentos nem login em produção. Gravar dados no ambiente de avaliação e digitar senhas de produção são passos que cabem à equipe, e ficaram listados como roteiro de ensaio da demonstração.
- **Decisão técnica:** PR #31.

### 9.13 Erros e riscos encontrados após a E3

Continuação da [tabela 3 do Registro](registro-uso-ia.md#3-erros-inconsistências-e-vulnerabilidades-encontrados).

| # | Origem | Problema | Como foi detectado | Correção |
|---|---|---|---|---|
| 14 | Configuração gerada pela IA | `npm ci` duplicado quebrava o build no Railway | Log de build | Comando removido |
| 15 | Interface da E3 | Botão "Sim, confirmar" com texto branco sobre fundo branco | Relato de Felipe com captura | Uma classe de fundo por botão (#2) |
| 16 | Implantação | Senhas de demonstração válidas na URL pública | Análise da IA após o deploy | Tela de troca de senha (#12); troca em produção pendente |
| 17 | Operação do agente | Commit em branch temporário errado | Conferência do próprio agente | Trabalho movido para o branch certo |
| 18 | Script de PDF (E3) | Imagens do manual saíam quebradas no PDF | Conferência do PDF pela IA | Imagens relativas passam a usar o arquivo local (PR #18) |
| 19 | Seed (E3) | Feriados cadastrados só para 2026 | Revisão do código ao escrever o manual | Pendente: decidir com a equipe |
| 20 | Tela Conta (#12) | Depois de Sair pela tela Conta, o login seguinte abre a tela Conta, mesmo com outro usuário | Revisão do código ao escrever o manual | Pendente: decidir com a equipe |
| 21 | Caixa (#24) | Sem a trava `FOR UPDATE`, duas retiradas simultâneas deixariam o saldo negativo | Teste de mutação do CT-35 | Trava mantida e coberta por teste |
