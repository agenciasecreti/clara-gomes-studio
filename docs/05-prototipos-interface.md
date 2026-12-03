# 05 — Protótipos de Interface (Mobile First)

> **Natureza deste documento:** descrição fiel do protótipo da Entrega 2 (4 telas em formato de smartphone). Os PDFs **não trazem especificação formal** de paleta, tipografia ou componentes; a identidade visual abaixo é a **descrição do que aparece no protótipo**, sem códigos de cor definidos.
>
> Fonte: [Protótipos de Interface](<entregas/Entrega 2/Protótipos_de-Interface.pdf>)

## Visão geral das telas

| # | Tela | Área | Perfil | Requisitos relacionados |
|---|---|---|---|---|
| 1 | Agendamento | Pública | Cliente | RF01, US01, RN04, PB-01 |
| 2 | Confirmação | Pública | Cliente | RF01, RF05, US01, US03 |
| 3 | Agenda Diária | Administrativa | Proprietária | RF04, US02, PB-02 |
| 4 | Painel Financeiro | Administrativa | Proprietária | RF06, US04, RN02, PB-06 |

## Tela 1 — Agendamento (Cliente)

- **Cabeçalho:** "Clara Gomes Studio"
- **Título:** "Agendar Horário"
- **Campos (na ordem):**
  1. Serviço — exemplo: *Pé e Mão (R$ 55)*
  2. Profissional — exemplo: *Qualquer* (opção sem preferência, ver RN04)
  3. Data — exemplo: *15 de Novembro*
  4. Horários disponíveis em botões: **09:00** (selecionado/destacado), 10:00, 14:30
  5. "Seu WhatsApp..." (campo de texto)
- **Ação principal:** botão "Confirmar Reserva" (largura total, rodapé)

## Tela 2 — Confirmação (Cliente)

- **Cabeçalho:** "Reserva Concluída"
- Ícone de sucesso (check) em verde
- **Título:** "Tudo Certo!"
- **Texto:** "Você receberá um lembrete via WhatsApp em breve."
- **Caixa "Lembrete Automático"** (prévia da mensagem):
  > Olá! Seu agendamento de **Pé e Mão** está confirmado para o dia **15/11 às 09:00**.
  > Clara Gomes Studio
- **Ação:** botão secundário (contorno) "Voltar ao Início"

## Tela 3 — Agenda Diária (Admin)

- **Cabeçalho:** "Gestão - Agenda"
- **Data:** "Hoje, 15 Nov"
- **Lista de cartões por horário:**

| Horário | Linha principal | Detalhe | Destaque lateral |
|---|---|---|---|
| 09:00 | Maria Silva | Pé e Mão (R$ 55) • Prof: Ana | azul |
| 10:00 | Luiza Dias | Corte (R$ 60) • Prof: Clara | verde |
| 12:00 | Almoço | Horário Bloqueado | avermelhado, texto esmaecido |

## Tela 4 — Painel Financeiro (Admin)

- **Cabeçalho:** "Balanço do Dia"
- **Cartão de destaque:** "CAIXA (60%)" — **R$ 138,00** (valor em verde)
- **Seção "Repasse / Comissões (40%)":**

| Profissional (função) | Atendimentos | Repasse | Destaque lateral |
|---|---|---|---|
| Ana (Manicure) | 3 | R$ 66,00 | roxo |
| Juliana (Estética) | 1 | R$ 26,00 | laranja |

### Conferência dos valores do protótipo

| Conta | Resultado | Situação |
|---|---|---|
| Ana: 3 × R$ 55,00 = R$ 165,00 × 40% | R$ 66,00 | ✅ confere |
| Juliana: R$ 26,00 ÷ 40% | R$ 65,00 por atendimento | ⚠️ valor do serviço **inferido** — não aparece no PDF |
| Caixa: (R$ 165,00 + R$ 65,00) × 60% = R$ 230,00 × 60% | R$ 138,00 | ✅ confere |

O atendimento das 10:00 (Corte, R$ 60, Prof: Clara) da Tela 3 **não aparece** no Painel Financeiro da Tela 4; o PDF não esclarece o motivo.

## Identidade visual observada

| Elemento | Como aparece no protótipo |
|---|---|
| Cabeçalho das telas | Faixa **azul-marinho** com título em branco, centralizado |
| Botão primário | **Azul**, largura total, texto branco |
| Botão secundário | Fundo branco com **contorno azul** |
| Horário selecionado | Botão com fundo azul-claro e borda/texto azul |
| Sucesso e valores monetários | **Verde** (ícone de check, valor do caixa, caixa da mensagem em verde-claro) |
| Cartões de agenda/repasse | Fundo branco, cantos arredondados, **borda lateral esquerda colorida** (cor por item) |
| Horário bloqueado | Borda lateral **avermelhada** e texto esmaecido |
| Fundo das telas | Cinza muito claro |
| Formato | Moldura de smartphone — reforça o **Mobile First** (RNF01) |

## Constatações sobre o protótipo

Registradas aqui como fato; o tratamento está em [06-lacunas-e-decisoes.md](06-lacunas-e-decisoes.md).

- A Tela 1 **não tem campo de nome** do cliente — só WhatsApp —, embora `clientes.nome` seja NOT NULL e a US03 exija o nome do cliente na mensagem.
- A Tela 1 **não mostra seleção de categoria** (exigida pela US01) nem um **calendário** (a data aparece como campo único).
- A mensagem da Tela 2 **não contém o nome do cliente nem o profissional**, itens exigidos pela US03 para o lembrete.
- Não há telas para: login, CRUD de serviços (US05), cadastro de profissionais (RF03), visão do profissional e relatórios (RF07).

---

Anterior: [04 — Modelagem e Dados](04-modelagem-e-dados.md) · Próximo: [06 — Lacunas e Decisões](06-lacunas-e-decisoes.md)
