# 08 — Plano da Entrega 4 (Implantação, documentação e apresentação)

> **Natureza deste documento:** **plano de trabalho gerado com apoio de IA (Claude Code), pendente de validação pela equipe**, derivado do [enunciado da Entrega 4](<entregas/Entrega 4/enunciado-entrega-4.md>). Depende do que for construído na [Entrega 3](07-plano-entrega-3.md). Itens marcados como *sugestão* devem ser validados pela equipe.

## 1. Checklist de entrega

| # | Item exigido | Onde fica | Pronto? |
|---|---|---|---|
| 1 | Apresentação em sala de aula (**slides**) | Arquivo de slides (fora ou dentro do repositório) | [ ] |
| 2 | Aplicação implantada | URL pública com acesso para avaliação: https://web-production-a0239988.up.railway.app (publicada em 10/12/2026; falta o smoke test) | [ ] |
| 3 | **`README.md`** com instalação, configuração, execução e manutenção | Raiz do repositório (GitHub) | [x] estrutura da seção 3 completa em 10/12/2026 (revisão da equipe pendente) |
| 4 | **`Manual_do_Usuário.pdf`** | Raiz do repositório (fonte em `docs/manual/manual-do-usuario.md`) | [x] gerado em 10/12/2026 (revisão da equipe pendente) |
| 5 | **`Relatório_de_Utilização_de_IA.pdf`** | Raiz do repositório (fonte em `docs/ia/`) | [ ] |

### Artefatos obrigatórios × evidência

| Artefato (enunciado) | Evidência | Pronto? |
|---|---|---|
| Aplicação Implantada | URL funcionando + credenciais de demonstração + smoke test registrado | [ ] |
| Documentação Técnica | `README.md` (raiz) | [x] (revisão da equipe pendente) |
| Manual do Usuário | `Manual_do_Usuário.pdf` | [x] (revisão da equipe pendente) |
| Relatório de Utilização de IA | `Relatório_de_Utilização_de_IA.pdf` | [ ] |
| Apresentação Final | Slides + demonstração ao vivo (problema, requisitos, arquitetura, funcionalidades, testes e resultados) | [ ] |

> `docs/README.md` é o índice desta documentação interna; o **`README.md` da raiz** é o artefato da Entrega 4. O enunciado escreve `Readme.md`; o GitHub exibe o arquivo em qualquer capitalização — *sugestão:* adotar o padrão `README.md`.

## 2. Implantação

### 2.1 Ambiente (ver [L26](06-lacunas-e-decisoes.md#l26--hospedagem-da-entrega-4))

*Sugestão:* **API + MySQL no Railway** e **SPA na Vercel**. Requisitos que a hospedagem precisa atender:

- API **sempre ativa** (o cron de lembretes da RN03 não pode "dormir");
- MySQL gerenciado com backup;
- HTTPS nos dois domínios e CORS liberado apenas para o domínio da SPA;
- variáveis de ambiente configuradas no painel do provedor (nunca no repositório).

### 2.2 Variáveis de ambiente (sugestão para o `.env.example`)

| Variável | App | Uso |
|---|---|---|
| `DATABASE_URL` | api | Conexão MySQL usada pelo Prisma |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | api | Autenticação ([L01](06-lacunas-e-decisoes.md#l01--sem-usuários-e-autenticação)) |
| `CORS_ORIGIN` | api | Domínio autorizado da SPA |
| `APP_TIMEZONE` | api | Fuso do estabelecimento ([L15](06-lacunas-e-decisoes.md#l15--grade-de-horários-e-fuso-indefinidos)) |
| `WHATSAPP_PROVIDER` | api | `meta` ou `console` ([L12](06-lacunas-e-decisoes.md#l12--provedor-de-whatsapp-indefinido)) |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_LEMBRETE` | api | Credenciais e template da Cloud API |
| `PORT` | api | Porta HTTP |
| `VITE_API_URL` | web | URL pública da API |

### 2.3 Roteiro

1. Criar os serviços (banco, API, SPA) no provedor escolhido.
2. Configurar as variáveis de ambiente (2.2).
3. Aplicar o schema com `prisma migrate deploy`.
4. Rodar o seed de produção: usuário ADMIN inicial, profissionais, serviços e feriados — **com dados fictícios** no ambiente de avaliação.
5. Publicar a SPA apontando para a API.
6. **Smoke test** na URL pública: executar os casos críticos do `TestCasePlan.md` (agendar, conflito, concluir/pagar, balanço, lembrete) e registrar o resultado.
7. Preparar o **acesso para avaliação:** URL + credenciais de demonstração (ADMIN e PROFISSIONAL) somente para o ambiente com dados fictícios; trocar as senhas após a avaliação.

> **WhatsApp na demonstração:** com o número de teste da Cloud API, só recebem mensagens os números previamente cadastrados — cadastrar o celular de quem fará a demonstração (e, se for o caso, o do professor). Manter o `ConsoleProvider` como plano B.

## 3. `README.md` (raiz) — estrutura sugerida

1. **Sobre o projeto** — problema, solução, link para a aplicação implantada
2. **Stack e arquitetura** — resumo + link para [docs/03](03-arquitetura-e-stack.md)
3. **Pré-requisitos** — Node.js (versão LTS), npm, MySQL
4. **Instalação** — clonar, `npm install` (workspaces)
5. **Configuração** — copiar `.env.example`, descrição de cada variável (2.2)
6. **Execução** — banco local, migrations, seed, `dev` da API e da web
7. **Testes** — como rodar, cobertura, link para o `TestCasePlan.md`
8. **Implantação** — roteiro da seção 2.3
9. **Manutenção** — novas migrations, cadastro de feriados, monitoramento do envio de lembretes e reprocessamento de falhas, atualização de dependências, backup do banco
10. **Estrutura de pastas**
11. **Documentação** — links para `docs/`, `Manual_do_Usuário.pdf`, `Registro_de_Utilização_da_IA.pdf` e `Relatório_de_Utilização_de_IA.pdf`
12. **Equipe**

## 4. `Manual_do_Usuário.pdf` — estrutura sugerida

Com capturas de tela da **aplicação implantada**, organizado por perfil ([perfis](01-visao-e-contexto.md#4-público-alvo-e-perfis-de-usuário)):

| Perfil | Fluxos |
|---|---|
| **Cliente** | Acessar o link → escolher serviço e profissional (ou "Qualquer") → escolher data e horário → informar nome e WhatsApp → aceitar o consentimento → confirmação → receber lembrete |
| **Proprietária (Admin)** | Login → cadastrar serviços e preços → cadastrar profissionais, serviços que prestam e horários → bloquear horários/feriados → acompanhar a agenda do dia (filtro por profissional) → marcar atendimento como concluído/pago → balanço do dia e repasses → relatórios |
| **Profissional** | Login → consultar a própria agenda → consultar comissões do dia |

Fechar com perguntas frequentes (ex.: "o cliente não recebeu o lembrete", "como remarcar", "como cancelar").

## 5. `Relatório_de_Utilização_de_IA.pdf` — estrutura sugerida

O enunciado pede **análise das ferramentas utilizadas, principais contribuições, dificuldades, limitações e intervenções humanas**, cobrindo **todo o ciclo** do projeto. A matéria-prima é o `Registro_de_Utilização_da_IA.pdf` da E3 ([07 §7](07-plano-entrega-3.md#7-registro-de-utilização-da-ia)).

1. **Introdução** — objetivo do relatório e metodologia (revisão humana obrigatória, definida no Plano de IA da Entrega 1)
2. **Ferramentas por fase** — E1 (Gemini: elicitação e documentos), E2 (modelagem), E3 (agente de código, IDE com IA, plataformas de geração), E4 (scripts de implantação, documentação, slides)
3. **Principais contribuições** — onde a IA acelerou e o quanto (exemplos concretos)
4. **Dificuldades** — ex.: contexto insuficiente, respostas genéricas, código que não seguia as regras de negócio
5. **Limitações** — ex.: erros de concorrência, uso de `Float` em dinheiro, suposições sobre APIs externas, vulnerabilidades
6. **Intervenções humanas necessárias** — casos do Registro com análise do impacto
7. **Análise crítica e lições aprendidas** — quando vale e quando não vale usar IA neste tipo de projeto
8. **Conclusão**

## 6. Apresentação final

### 6.1 Roteiro de slides (sugestão)

| # | Slide | Conteúdo |
|---|---|---|
| 1 | Capa | Projeto, equipe, disciplina |
| 2 | Problema | 1h30/dia em agendamento manual, perdas acima de R$ 400 em um mês por faltas ([01](01-visao-e-contexto.md)) |
| 3 | Solução e objetivos | Autoagendamento, lembretes, agenda sem conflitos, painel 60/40 |
| 4 | Requisitos e regras | RF/RNF principais e RN01–RN04 ([02](02-requisitos.md)) |
| 5 | Arquitetura | Diagrama SPA + API + MySQL + WhatsApp ([03](03-arquitetura-e-stack.md)) |
| 6 | Modelo de dados | Modelo revisado e o porquê das mudanças ([06](06-lacunas-e-decisoes.md)) |
| 7 | **Demonstração ao vivo** | Cliente agenda → admin vê na agenda → conclui/paga → balanço → lembrete |
| 8 | Testes | Estratégia, nº de casos, resultados, defeitos encontrados e corrigidos |
| 9 | Uso de IA | Exemplos do Registro + análise crítica do Relatório |
| 10 | Dificuldades e limitações | Técnicas e de processo |
| 11 | Resultados e próximos passos | O que foi entregue × backlog futuro (PB-09 a PB-11) |
| 12 | Perguntas | — |

**Plano B:** vídeo curto gravado da demonstração, caso a rede ou a hospedagem falhe na hora.

### 6.2 Preparação para a arguição

O enunciado exige "domínio sobre o funcionamento da solução implantada". Os dois integrantes devem saber responder:

- Por que **um repositório** se a Entrega 2 previa dois? ([L17](06-lacunas-e-decisoes.md#l17--dois-repositórios--entrega-com-uma-url))
- Como o sistema **impede agendamentos sobrepostos**, inclusive simultâneos? ([L11](06-lacunas-e-decisoes.md#l11--concorrência-índice-único-não-impede-sobreposição))
- Por que **`DECIMAL`** e por que o preço e a comissão são **congelados** no agendamento? ([L07](06-lacunas-e-decisoes.md#l07--divergências-entre-uml-e-modelo-de-dados), [L10](06-lacunas-e-decisoes.md#l10--agendamento-sem-horário-de-término))
- Como funciona o **lembrete de 24h** e o que acontece se o WhatsApp falhar? ([L09](06-lacunas-e-decisoes.md#l09--fila-de-notificações-sem-persistência), [L12](06-lacunas-e-decisoes.md#l12--provedor-de-whatsapp-indefinido))
- Como os **dados pessoais** são protegidos (LGPD) e onde ficam os segredos? ([L19](06-lacunas-e-decisoes.md#l19--lgpd-consentimento-e-segredos))
- Por que React, Express e MySQL? ([03](03-arquitetura-e-stack.md#3-tecnologias-e-justificativas))
- Onde a IA **errou** e como a equipe percebeu?

## 7. Riscos da Entrega 4

| Risco | Mitigação |
|---|---|
| Deploy feito em cima da hora | Deploy de teste já na etapa 8 da E3 |
| Hospedagem "dorme" e o lembrete não dispara | Plano com serviço sempre ativo (2.1) |
| Custo/limite de créditos do provedor | Verificar o plano antes; manter o ambiente de avaliação pequeno |
| Credenciais expostas no repositório público | `.env` fora do Git; revisão do histórico antes de entregar |
| Falha ao vivo na apresentação | Vídeo de backup + dados de demonstração já populados |

---

Anterior: [07 — Plano da Entrega 3](07-plano-entrega-3.md) · Voltar ao [índice](README.md)
