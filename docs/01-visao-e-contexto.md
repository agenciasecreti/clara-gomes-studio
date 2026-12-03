# 01 — Visão e Contexto do Projeto

> **Natureza deste documento:** consolidação fiel da Entrega 1. Não contém propostas novas — divergências e sugestões estão em [06-lacunas-e-decisoes.md](06-lacunas-e-decisoes.md).
>
> Fonte: [Documento de Visão do Projeto](<entregas/Entrega 1/Documento_de_Visão_do_Projeto.pdf>) · [Plano de Utilização de IA](<entregas/Entrega 1/Plano_de_Utilização_de_IA.pdf>)

## Identificação

| Item | Valor |
|---|---|
| Disciplina | Projeto Integrador |
| Curso | Análise e Desenvolvimento de Sistemas (ADS) — Unifacisa |
| Equipe | Felipe Monteiro e Maurickson Xavier |
| Estabelecimento (cliente) | Clara Gomes Studio |
| Levantamento de requisitos | Entrevista com Clara Gomes em 06/11/2026 |

## 1. Problema

O Clara Gomes Studio atua **há 5 anos** no setor de beleza e conta com **4 profissionais**.

Situação atual:

- Todos os agendamentos são feitos **manualmente via WhatsApp** e registrados em **agenda de papel**.
- O processo consome, em média, **1h30 do tempo diário** da equipe.
- A gestão manual e centralizada causa demora nas respostas, dificuldade de confirmação de horários e **perda de clientes** insatisfeitos com a lentidão.
- Faltas e cancelamentos em cima da hora — agravados pela ausência de lembretes automáticos — geraram **perdas financeiras superiores a R$ 400,00 em um único mês**.

## 2. Justificativa

Uma solução de software otimiza a dinâmica de agendamentos e descentraliza a operação. Automatizar marcação e lembretes:

- reduz o tempo dedicado a responder mensagens;
- diminui o absenteísmo (no-show) dos clientes;
- evita conflitos de horários na agenda;
- proporciona gestão financeira mais clara, incluindo o rateio de comissões.

## 3. Objetivos do projeto

1. **Autoagendamento online:** clientes agendam serviços de forma autônoma.
2. **Confirmações e lembretes automáticos** via integração direta com o WhatsApp.
3. **Bloqueio automático da agenda** para evitar marcações duplas e conflitos entre profissionais.
4. **Painel de gestão básico** com faturamento, comissões (divisão **60/40**) e mapeamento de horários ociosos.

## 4. Público-alvo e perfis de usuário

| Perfil | Como usa o sistema |
|---|---|
| **Proprietária / Gestão** (Clara Gomes) | Principalmente pelo **celular**: acompanha o panorama diário, aprova ou reorganiza agendas, confere comissões e visualiza o balanço financeiro. |
| **Profissionais** (manicures, cabeleireiras, esteticistas) | Consultam suas agendas, controlam horários ocupados e o faturamento diário. |
| **Clientes finais** | Acessam um **link direto pelo navegador do celular** para ver horários disponíveis, escolher profissional e agendar sem intervenção humana. |

## 5. Solução proposta

Sistema **web responsivo, Mobile First**, que centraliza a agenda do estúdio, com:

- **Área pública** para autoagendamento online de clientes;
- **Área administrativa segura** para gestão;
- **Integração com a API do WhatsApp** (diferencial) para notificações automáticas, reduzindo faltas e aumentando a produtividade da equipe.

## 6. Uso de Inteligência Artificial (Plano da Entrega 1)

| Ferramenta | Foco | Aplicação |
|---|---|---|
| **Google Gemini** | Análise, elicitação e refinamento | Processou a transcrição da entrevista, organizou as dores do negócio, estruturou o Documento de Visão, formatou as Histórias de Usuário e priorizou o Product Backlog. |
| **Claude Code** | Codificação e apoio ao desenvolvimento | Previsto para as fases seguintes, via CLI: lógica do painel administrativo, queries de banco, rotas da API RESTful e componentes visuais do frontend. |

**Metodologia — revisão humana obrigatória:**

1. **Entrada de dados (contexto real):** prompts com dados reais da entrevista de 06/11/2026, evitando requisitos genéricos inventados pela IA.
2. **Geração base:** a IA propõe estruturas lógicas (ex.: divisão 60/40, integração com WhatsApp).
3. **Validação da equipe:** revisão crítica de todos os artefatos e do código para garantir consistência, segurança, viabilidade técnica e alinhamento com o escopo da disciplina.

---

Próximo: [02 — Requisitos](02-requisitos.md)
