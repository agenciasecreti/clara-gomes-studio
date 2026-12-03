# Registro de Utilização da IA

- **Projeto:** Clara Gomes Studio — Agenda Online
- **Disciplina:** Projeto Integrador — ADS Unifacisa · Entrega 3
- **Equipe:** Felipe Monteiro e Maurickson Xavier
- **Período coberto:** 19/11/2026 a 03/12/2026
- **Repositório:** https://github.com/agenciasecreti/clara-gomes-studio

> Este registro reúne evidências do uso de IA no desenvolvimento: prompts, respostas, análise crítica, intervenções humanas e decisões técnicas. Os prompts entre aspas são reproduzidos literalmente. Os números de commit permitem conferir cada caso no histórico do repositório. O PDF é gerado a partir de [`docs/ia/registro-uso-ia.md`](registro-uso-ia.md) com `npm run docs:pdf -- docs/ia/registro-uso-ia.md "Registro_de_Utilização_da_IA.pdf"`.

## 1. Ferramentas utilizadas

| Ferramenta | Etapa | Uso |
|---|---|---|
| **Claude Code** (extensão do VS Code, modelo Claude Opus) | Documentação, planejamento, API, testes, CI | Agente principal: leitura dos PDFs, levantamento de lacunas, código da API, testes automatizados, correção de defeitos e commits |
| **Subagente do Claude Code** | Interface web | Agente separado, orientado por um *brief* escrito pelo agente principal e pelo contrato da API, que implementou as telas React |
| **Revisor do Claude Code** (segundo modelo) | Revisão | Revisão crítica do que o agente principal produziu, antes de chegar à equipe |
| **Playwright** (navegador controlado pela IA) | Teste ponta a ponta | Percorre o fluxo real em 360 px e gera as capturas de tela das evidências |
| **GitHub Actions** | Validação contínua | Roda a suíte de testes (com MySQL) a cada push |

Regras dadas à IA para todo o projeto ficam em [`CLAUDE.md`](../../CLAUDE.md): stack aprovada na Entrega 2, regras de negócio, convenções de código, proibição de enviar WhatsApp real em testes, dados fictícios e "se a tarefa tocar uma lacuna não decidida, pergunte antes".

## 2. Exemplos relevantes

### 2.1 [19/11/2026] Documentação de contexto a partir dos PDFs das Entregas 1 e 2

- **Ferramenta:** Claude Code.
- **Objetivo:** transformar os 10 PDFs das Entregas 1 e 2 em documentação navegável, para servir de contexto às Entregas 3 e 4 — inclusive para a própria IA.
- **Prompt:** "essa é uma pasta de um projeto para uma disciplina Projeto Integrador do Curso de ADS da Unifacisa. [...] preciso que você faça uma leitura desses arquivos para contextualizar o que precisaremos desenvolver nas entregas 3 e 4. por enquanto só quero que você gere a documentação com base nos arquivos pdfs que tem nessa pasta docs" e, em seguida, "importante, gere os arquivos em markdown". Como contexto adicional, a equipe colou os enunciados das Entregas 3 e 4.
- **Resposta (resumo):** a IA extraiu o texto dos PDFs, apresentou um plano (aprovado pela equipe) e gerou 8 documentos temáticos, um índice e o `CLAUDE.md`. No cruzamento dos artefatos, encontrou **27 lacunas** (L01–L27). Exemplos: não havia tabela de usuários para a área administrativa; não havia vínculo entre profissional e serviço (necessário para a RN04); o modelo de dados não impedia marcação dupla.
- **Análise crítica:** a revisão antes da entrega apontou quatro problemas no texto gerado:
  1. o `CLAUDE.md` apresentava **propostas da IA como regras obrigatórias**;
  2. os planos das Entregas 3 e 4 estavam rotulados como "da equipe", embora fossem sugestões da IA;
  3. o monorepo aparecia como decisão tomada antes de a equipe decidir;
  4. a numeração do enunciado tinha sido alterada.
- **Intervenção humana:** a equipe escolheu o formato. Os documentos registram fielmente o que já foi entregue, e as lacunas ficam em seção separada. A documentação foi dividida em vários arquivos, com um `CLAUDE.md`. A equipe também forneceu os enunciados reais. Os quatro problemas apontados na revisão foram corrigidos pela própria IA antes do commit `12a0851`.
- **Decisão técnica:** separar **fato** de **proposta**. Os documentos 01 a 05 contêm só o que está nos PDFs, com a fonte citada. Os documentos 06 a 08 trazem propostas marcadas como pendentes de validação.
- **Competências:** elaborar prompts com contexto; analisar e validar o que a IA produziu.

### 2.2 [03/12/2026] Decidir antes de codar: a IA perguntou em vez de assumir

- **Ferramenta:** Claude Code.
- **Objetivo:** iniciar a implementação da Entrega 3 no prazo.
- **Prompt:** "preciso aceletar para entregar ainda hoje a entrega 3 prevista no projeto".
- **Resposta (resumo):** seguindo a regra do `CLAUDE.md`, a IA **não começou a codar**. Primeiro perguntou sobre as lacunas que mudam a arquitetura e recomendou uma opção em cada uma:
  - L17: um repositório (monorepo) em vez dos dois previstos na Entrega 2, porque a Entrega 3 pede uma única URL;
  - L18: TypeScript;
  - L01–L10: modelo de dados revisado;
  - L12: WhatsApp com provedor simulado e adaptador da API oficial.

  Perguntou também sobre a visibilidade do repositório, as credenciais do banco local e o acesso do segundo integrante.
- **Análise crítica:** para caber no prazo, as lacunas menores seriam decididas pela IA (L06, L09, L11, L13–L16, L19, L24, L25). Isso é um risco: são decisões que a equipe ainda não validou.
- **Intervenção humana:** a equipe aceitou as recomendações e escolheu um repositório público na organização. Forneceu as credenciais do MySQL local e reservou para si a tarefa de adicionar o colega ao repositório.
- **Decisão técnica:** decisões registradas com data em [`docs/06`](../06-lacunas-e-decisoes.md#registro-de-decisões). As adotadas por padrão estão marcadas como **"A confirmar pela equipe"** para revisão antes da Entrega 4.
- **Competência:** orientar agentes de IA, com regras persistentes no `CLAUDE.md` e decisões humanas nos pontos de arquitetura.

### 2.3 [03/12/2026] Decomposição do agendamento sem conflitos

- **Ferramenta:** Claude Code.
- **Objetivo:** implementar o núcleo do sistema, que é o autoagendamento sem marcação dupla (RF01, RF04, RNF04, RN01, RN04).
- **Prompt / contexto:** regras do `CLAUDE.md` (RN01–RN04, `DECIMAL`, camadas Controller → Service → Repository), o schema Prisma revisado e o contrato da API ([`docs/09-api.md`](../09-api.md)). O contrato foi escrito **antes** do código, para que a interface e a API pudessem ser feitas em paralelo.
- **Resposta (resumo):** o problema foi quebrado em quatro partes:
  1. **regras puras**, sem banco ([`domain/regras.ts`](../../apps/api/src/domain/regras.ts)): horários livres, sobreposição, divisão 60/40 e ordem da RN04;
  2. **serviço**, que encadeia os passos: dia de funcionamento, horário passado, candidatos na ordem da RN04, mensagens;
  3. **repositório**, que faz a reserva numa transação com **trava por profissional** (`SELECT ... FOR UPDATE`) e checa sobreposição de intervalo;
  4. **fila de mensagens**, separada e processada por um agendador.
- **Análise crítica:** a solução prevista na Entrega 2, um índice único em (profissional, data/hora), **não impede sobreposição** entre serviços de durações diferentes. Por exemplo, um atendimento de 09:00 às 10:00 e outro de 09:30 às 10:00 têm horários de início distintos e passariam pelo índice. Dois testes comprovam que a trava funciona:
  - **CT-06** dispara 5 reservas simultâneas para o mesmo horário, e só uma é criada;
  - **CT-06b** repete a disputa chamando o repositório diretamente, sem a checagem prévia, e mostra que a proteção vem do banco.
- **Intervenção humana:** a abordagem (L11) foi adotada por padrão e está marcada para confirmação da equipe.
- **Decisão técnica:** trava pessimista por profissional mais checagem de intervalo, em transação `READ COMMITTED`.
- **Competência:** decompor problemas complexos.

### 2.4 [03/12/2026] Orquestração de um segundo agente para a interface e integração

- **Ferramenta:** Claude Code. O agente principal fez a API e, em paralelo, um subagente fez a interface. Depois, o Playwright foi usado para o teste ponta a ponta.
- **Objetivo:** construir as telas do protótipo (Telas 1 a 4) e as telas administrativas sem atrasar a API, que estava sendo escrita ao mesmo tempo.
- **Prompt / contexto:** um *brief* escrito pelo agente principal. Ele apontava:
  - o contrato da API ([`docs/09-api.md`](../09-api.md));
  - a identidade visual descrita a partir do protótipo ([`docs/05`](../05-prototipos-interface.md));
  - as regras do `CLAUDE.md`.

  E impunha limites explícitos:
  - mexer **só** em `apps/web`;
  - **não** rodar `git` nem `npm install`, porque as dependências já tinham sido instaladas antes, para evitar duas instalações simultâneas;
  - testar em 360 px;
  - usar apenas dados fictícios;
  - relatar toda divergência que encontrasse no contrato.
- **Resposta (resumo):** o subagente entregou as telas com 42 testes de componentes e o build funcionando. Relatou 8 ambiguidades no contrato, entre elas:
  - um bloqueio do salão inteiro chega sem profissional;
  - o WhatsApp do cliente só vem para ADMIN;
  - o caixa aparecia para a profissional.

  Relatou também 5 erros que corrigiu sozinho, como uma rolagem horizontal de 1194 px em 360 px. Ele avisou que **não conseguiu testar contra a API real**, que estava fora do ar naquele momento.
- **Análise crítica:** os 42 testes do subagente usavam uma API simulada e, por isso, não podiam pegar problemas de integração. O agente principal rodou o fluxo completo contra a API real, num navegador de 360 px. Nessa passada encontrou dois defeitos que **passavam em todos os 42 testes**:
  - **DEF-03:** a tela de login mostrava sempre as senhas de demonstração. Publicada na Entrega 4, exporia a senha do ADMIN.
  - **DEF-04:** a cor da profissional mudava entre a agenda e o financeiro.

  A integração revelou ainda que o contrato dizia "só ADMIN" para listar profissionais, enquanto a API permitia os dois papéis. O contrato foi corrigido.
- **Intervenção humana:** nesta etapa não houve intervenção direta da equipe. A validação foi feita pelo agente principal. O subagente apontou que as telas de login, cadastros e relatórios tocam lacunas ainda sem decisão: L20 (telas não prototipadas) e L21 (RF07 × PB-08). **A equipe precisa revisá-las.**
- **Decisão técnica:**
  - correções em commits próprios (`67628df`, `5efafcf`), com testes de regressão que reprovam o código antigo e aprovam o novo, totalizando 45 de 45;
  - capturas de tela em 360 px guardadas como evidência do CT-09 e do CT-17;
  - as credenciais de demonstração só aparecem com `VITE_MOSTRAR_ACESSO_DEMO=true`.
- **Competências:** orientar agentes de IA; integrar componentes produzidos por agentes diferentes; analisar e validar.

### 2.5 [03/12/2026] Os testes reprovaram o código gerado pela IA

- **Ferramenta:** Claude Code e Vitest/Supertest.
- **Objetivo:** validar o código gerado contra os critérios de aceitação.
- **Prompt / contexto:** os casos CT-01 a CT-17 de [`docs/07 §6.3`](../07-plano-entrega-3.md#6-testes), derivados das histórias de usuário, mais casos de segurança e LGPD.
- **Resposta (resumo):** 80 testes, entre unitários e de integração. Os de integração rodam contra um banco MySQL real e isolado.
- **Análise crítica:** na primeira execução, **78 de 80 passaram**. Os testes encontraram dois defeitos no código gerado:
  - **DEF-01:** qualquer URL inexistente respondia "401 não autenticado" em vez de "404". Os routers montados em `/` aplicavam a autenticação a todas as requisições.
  - **DEF-02:** o número americano `+1 202 555 0100` era aceito como brasileiro, com DDD 12. A IA validava só a quantidade de dígitos. **Na prática, o lembrete, com nome do cliente, serviço e horário, iria para outra pessoa — um vazamento de dados pessoais (LGPD).**
- **Intervenção humana:** nesta etapa não houve intervenção direta da equipe. Os testes, a análise e as correções foram feitos pela IA. **A equipe deve revisar as duas correções.**
- **Decisão técnica:**
  - validar o formato brasileiro de celular e fixo, e não apenas contar dígitos;
  - declarar a autenticação em cada rota;
  - acrescentar testes de regressão para o DEF-02, como DDD com zero e DDD 55 (RS) sem confusão com o código do país.

  A falha (78 de 80) é real e foi salva no momento da execução ([evidência](../testes/evidencias/2026-12-03-api-execucao-1-com-falhas.txt)).

  **Transparência sobre o histórico:** a sequência de commits foi organizada depois que as correções já existiam. O código com defeito foi reconstruído e commitado antes dos testes (`57eac65`), e as correções vieram em commits próprios (`dc20171`, `62003c7`), seguidos da execução com **81 de 81** aprovados (`83b6d06`). A IA conferiu que o código reconstruído reproduz exatamente as mesmas 2 falhas.
- **Competências:** analisar e validar o código; identificar erros.

### 2.6 [03/12/2026] Vulnerabilidades e riscos identificados

- **Ferramenta:** Claude Code.
- **Objetivo:** área administrativa segura (Documento de Visão e US05) e conformidade com a LGPD.
- **Resposta e análise crítica:** riscos identificados durante a implementação e como cada um foi tratado:

| Risco | Onde apareceu | Tratamento | Evidência |
|---|---|---|---|
| Dinheiro em ponto flutuante (erros de centavos) | Diagrama de classes da Entrega 2 (`Float`) | `DECIMAL(10,2)` em todo o fluxo; comissão arredondada meio-para-cima; parte do salão por subtração, então as partes sempre somam o total | CT-28 |
| Apagar o banco errado | O usuário MySQL local tem acesso a bancos de outros projetos | A IA usou só bancos dedicados ao projeto; a suíte **se recusa a rodar** se o nome do banco não terminar em `_test`, porque ela recria o banco | `tests/banco-de-teste.ts` |
| Segredos no repositório | Conexão do banco, JWT, token do WhatsApp | Só no `.env`, fora do Git; `.env.example` sem valores reais; CI com credenciais descartáveis do container | `.gitignore` |
| Descobrir e-mails cadastrados pelo login | Tela de login | Mesma mensagem para e-mail inexistente e para senha errada; limite de tentativas | CT-20 |
| Dados pessoais em log | Envio de mensagens | Número mascarado (`5583*****0001`), sem nome nem texto | CT-26 |
| Vazamento do token da Meta | Erros da API do WhatsApp | Mensagem de erro sem o token | CT-27 |
| Profissional vendo dados de outro | Agenda e financeiro | Consulta forçada para o próprio profissional; WhatsApp do cliente oculto | CT-14 |
| Agendamento usando dados de terceiros | Rota pública | Consentimento obrigatório; limite de reservas por IP | CT-18 |

- **Intervenção humana:** as decisões de LGPD (L19) e de limite de requisições (L22) estão marcadas para confirmação da equipe.
- **Competência:** identificar erros e vulnerabilidades.

### 2.7 [03/12/2026] Refatorações durante a revisão

- **Ferramenta:** Claude Code.
- **Objetivo:** deixar o código gerado mais simples e seguro em tipos antes do commit.
- **Resposta e análise crítica:** a revisão do próprio código antes do commit encontrou três pontos:
  1. **Conversão forçada de tipo** (`as never`) para gravar as notificações. Ela escondia possíveis erros do compilador. Foi substituída pela tipagem correta da lista de notificações.
  2. **Validação redundante** no cadastro de serviços: uma regra repetia o que o esquema já garantia. Foi simplificada.
  3. **Divergência entre o modelo e o contrato da API:** o contrato previa o nome do usuário no login, mas a tabela não tinha esse campo. O campo foi incluído e a migration inicial recriada. Para isso, só o banco de desenvolvimento do projeto foi apagado, com conferência do nome antes.
- **Intervenção humana:** nesta etapa não houve intervenção direta da equipe. A revisão e a verificação de tipos (`tsc --noEmit`, sem erros antes de cada commit) foram feitas pela IA.
- **Competência:** refatorar e aprimorar.

### 2.8 Limites da ferramenta observados

- **Mecanismo de segurança:** para validar os diagramas Mermaid da documentação, a IA tentou executar uma ferramenta de renderização com a opção `--no-sandbox`. O mecanismo de segurança do Claude Code **bloqueou** o comando. A IA não tentou contornar o bloqueio e registrou os diagramas como "não validados".
- **WhatsApp real:** o adaptador da API oficial da Meta foi testado só com respostas simuladas. Nunca enviou mensagem real, porque faltam o número comercial e os templates aprovados. A validação real fica para a Entrega 4.
- **Testes com API simulada:** os testes de componentes da interface passaram integralmente e, mesmo assim, havia dois defeitos (DEF-03 e DEF-04). Só o teste contra a API real, no navegador, os revelou. Testes gerados pela IA não substituem a validação ponta a ponta.
- **Ritmo de commits:** com a ajuda da IA, todos os commits de código desta entrega ficaram concentrados em um único dia (03/12/2026). O enunciado pede commits diários. Na Entrega 4, a equipe deve manter commits diários dos dois integrantes.
- **Competência:** analisar criticamente o uso da IA.

### 2.9 [03/12/2026, após a entrega da E3] Design system a partir da logo do studio

- **Ferramenta:** Claude Code, com uma skill de UI/UX (base de paletas e pares tipográficos) e o ImageMagick.
- **Objetivo:** substituir a identidade azul-marinho do protótipo da Entrega 2 por uma derivada da logo oficial do studio.
- **Prompt:** Felipe enviou a imagem da logo e escreveu: "Essa é a logo do studio, então utilize como referência para o montar o design system".
- **Resposta (resumo):** a IA fez as etapas abaixo e apresentou um plano. Felipe aprovou o plano antes de qualquer alteração.
  1. Amostrou as cores da própria imagem: creme `#EEE8E5`, rosés `#E49EA0`/`#C2797C`/`#AA686A`, cinza `#5C5C5D` e grafite `#2A2D30`.
  2. Mediu o contraste WCAG de cada par candidato.
  3. Propôs tokens (`marca`, `grafite`, `creme` e neutros `stone`), uma fonte serifada só para títulos, o recorte circular da logo e a troca das classes em 16 arquivos.

  Depois implementou o plano e verificou em 360 px as sete telas (oito capturas), com dados fictícios. Os 45 testes da interface continuaram passando. A medição dos pares finais ainda achou um hover abaixo de AA (Cancelar na Agenda, 4,41:1), corrigido para `red-700`.
- **Análise crítica:**
  1. A sugestão automática da skill de UI foi **descartada**. Ela ignorou a logo e recomendou azul de calendário com uma fonte script de convite de casamento.
  2. O rosé mais escuro da logo (`#AA686A`) **reprova** como fundo de botão com texto branco (4,29:1; o mínimo AA é 4,5:1). Por isso o botão usa um tom derivado (`#9B5560`, 5,44:1), e o documento indica o que é cor da logo e o que é derivado.
  3. A medição revelou um problema herdado da Entrega 3: valores em dinheiro em `green-600` (3,3:1).
  4. Na revisão do próprio diff, a IA notou que a troca em lote tinha mudado também a 1ª cor dos profissionais para rosé, que se confundiria com a marca, e reverteu essa troca.
- **Intervenção humana:**
  - Felipe forneceu a logo e definiu que ela seria a referência.
  - Aprovou o plano, inclusive os padrões propostos pela IA: o app inteiro, cabeçalho grafite com a logo, serifa só em títulos e logo recortada do JPG enviado.
  - Pedir ao studio o arquivo original da logo (SVG ou PNG em alta) é uma **recomendação da IA** para a Entrega 4. Ainda não foi feita.
- **Decisão técnica:**
  - Registrada no [Registro de decisões](../06-lacunas-e-decisoes.md#registro-de-decisões) e documentada no [doc 10](../10-design-system.md).
  - O contraste passou a ser verificável com `node scripts/verificar-contraste.mjs`.
  - O [doc 05](../05-prototipos-interface.md) foi mantido intacto, como registro da Entrega 2.
- **Limite observado:** o modo automático do Claude Code **bloqueou** a instalação do pacote da fonte (`npm i @fontsource/cormorant-garamond`), por ser uma dependência nova não pedida explicitamente. A IA não contornou o bloqueio: concluiu o restante com a serifa do sistema como reserva e relatou a pendência. A instalação só foi feita depois que Felipe pediu explicitamente ("instale a fonte e faça o commit do design system"). Em seguida, as capturas foram refeitas com a fonte real.
- **Competências:** elaborar prompts com contexto (imagem); analisar e validar a sugestão da ferramenta; identificar problema de acessibilidade.

## 3. Erros, inconsistências e vulnerabilidades encontrados

| # | Origem | Problema | Como foi detectado | Correção |
|---|---|---|---|---|
| 1 | Documentação gerada | Propostas da IA apresentadas como regras | Revisão antes da entrega | Seção "Propostas pendentes" no `CLAUDE.md` |
| 2 | Documentação gerada | Planos atribuídos à equipe | Revisão | Rótulo de sugestão da IA, pendente de validação |
| 3 | Entrega 2 | Índice único não evita sobreposição | Análise do modelo (L11) | Trava por profissional + checagem de intervalo (CT-06) |
| 4 | Entrega 2 | `Float` para dinheiro | Análise do modelo (L07) | `DECIMAL(10,2)` |
| 5 | Código gerado | DEF-01: 401 em rota inexistente | Teste automatizado | Autenticação por rota (`dc20171`) |
| 6 | Código gerado | DEF-02: WhatsApp estrangeiro aceito | Teste automatizado | Validação do formato brasileiro (`62003c7`) |
| 7 | Código gerado | Conversão `as never` | Revisão | Tipagem correta |
| 8 | Código gerado | Modelo sem `nome` do usuário | Conferência com o contrato | Campo incluído |
| 9 | Interface gerada pelo subagente | DEF-03: senhas de demonstração sempre visíveis no login | Teste ponta a ponta contra a API real | Exibição condicionada ao ambiente (`67628df`) |
| 10 | Interface gerada pelo subagente | DEF-04: cor da profissional diferente entre telas | Teste ponta a ponta | Hook único de cores (`5efafcf`) |
| 11 | Contrato da API | Permissão de leitura de profissionais divergente da API | Integração | Contrato corrigido |
| 12 | Interface da E3 | Valores em dinheiro em `green-600` (3,3:1), abaixo do contraste AA | Medição de contraste no design system | `green-700` (5,02:1) |
| 13 | Retematização gerada pela IA | A troca em lote mudou a 1ª cor dos profissionais para rosé, que se confunde com a marca | Revisão do diff pela própria IA | Cor restaurada; regra documentada em `utils/cores.ts` |

## 4. Decisões técnicas adotadas

As decisões estão no [Registro de decisões](../06-lacunas-e-decisoes.md#registro-de-decisões), cada uma com data, lacuna de origem e quem decidiu. Resumo:

- **Decididas pela equipe:**
  - monorepo público (L17);
  - TypeScript (L18);
  - modelo de dados revisado (L01–L05, L07, L08, L10);
  - interface de mensagens com provedor simulado e adaptador da Meta (L12);
  - design system derivado da logo do studio, no lugar da identidade do protótipo (após a E3).
- **Adotadas por padrão, a confirmar pela equipe:**
  - balanço por agregação (L06);
  - fila de mensagens (L09);
  - trava de concorrência (L11);
  - valor líquido igual ao preço congelado (L13);
  - desempate pela ordem de cadastro (L14);
  - grade de 30 minutos em UTC−3 (L15);
  - consentimento LGPD (L19);
  - telas não prototipadas e relatórios junto do balanço (L20, L21);
  - PDFs gerados a partir do Markdown por script (L27);
  - limite de requisições na rota pública e no login (L22);
  - dependências complementares (L24, L25).
