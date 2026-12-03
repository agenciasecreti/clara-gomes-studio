# 10 — Design System

> **Natureza deste documento:** decisão posterior à Entrega 3, tomada por Felipe em 2026-12-03 e registrada no [Registro de decisões](06-lacunas-e-decisoes.md#registro-de-decisões). O documento foi produzido com apoio de IA (Claude Code).
>
> Ele substitui, **na implementação**, a identidade visual do protótipo da Entrega 2. O [doc 05](05-prototipos-interface.md#identidade-visual-observada) continua sendo o registro fiel do que foi entregue: azul-marinho e botões azuis.

## Origem: a logo do studio

A referência é a logo oficial do Clara Gomes Studio, um selo circular com estes elementos:

- fundo creme;
- "CLARA GOMES" em serifa rosé, acompanhando a curva do selo;
- um "G" grande em degradê rosé;
- "STUDIO" em cinza, com letras espaçadas;
- tudo sobre um fundo grafite.

As cores foram **amostradas da própria imagem**, com o ImageMagick. Uma parte delas reprova em contraste quando usada com texto. Nesses casos foram criados tons **derivados**, mais escuros, e cada token indica sua origem.

| Arquivo | Uso |
|---|---|
| [`apps/web/src/assets/logo-clara-gomes.png`](../apps/web/src/assets/logo-clara-gomes.png) | Logo no cabeçalho: 96 px, exibida com 48 px |
| [`apps/web/public/favicon.png`](../apps/web/public/favicon.png) | Ícone da aba (64 px) |
| [`apps/web/public/apple-touch-icon.png`](../apps/web/public/apple-touch-icon.png) | Ícone na tela inicial do celular (180 px, sobre grafite) |

A logo é um recorte circular do JPG enviado, com máscara de transparência. Ela não foi redesenhada nem recolorida.

> ⚠️ O JPG original tem 909 px e artefatos de compressão. Para materiais maiores da Entrega 4, como slides, manual e relatório, peça ao studio o arquivo original em SVG ou PNG de alta resolução. Basta substituir os arquivos acima mantendo os mesmos nomes.

## Tokens de cor

Os tokens ficam em [`apps/web/tailwind.config.js`](../apps/web/tailwind.config.js). O conjunto é pequeno de propósito:

- **Marca:** escala própria, `marca-50` a `marca-900`.
- **Neutros:** escala `stone` do Tailwind, um cinza quente que combina com o creme. Ela substituiu o `slate`.
- **Status:** cores do Tailwind (verde, âmbar, vermelho), com significado universal.

| Token | Hex | Origem | Uso |
|---|---|---|---|
| `marca-50` | `#FBF4F4` | Derivado | Hover do botão secundário, aviso informativo |
| `marca-100` | `#F6E6E6` | Derivado | Chip ou horário selecionado, selo "Confirmado" |
| `marca-200` | `#EDCFD0` | Derivado | Borda do aviso informativo |
| `marca-300` | `#E49EA0` | **Logo** (rosa claro) | Texto do item ativo da barra inferior, **só sobre grafite** |
| `marca-400` | `#C2797C` | **Logo** (rosé médio) | Decorativo: borda dos cartões de serviço, hover de chips. **Não usar em texto.** |
| `marca-500` | `#AA686A` | **Logo** (rosé escuro) | Decorativo. Texto branco sobre ele dá 4,29:1, abaixo do mínimo. |
| `marca-600` | `#9B5560` | **Derivado para AA** | Botão primário, anel de foco, marcação do checkbox |
| `marca-700` | `#8A4A52` | Derivado | Hover do botão primário, botão secundário, links |
| `marca-800` | `#6E3A41` | Derivado | Títulos, texto sobre `marca-100` |
| `marca-900` | `#4F2A2F` | Derivado | Texto sobre `marca-50` |
| `grafite` | `#2A2D30` | **Logo** (fundo) | Cabeçalho e barra de navegação inferior |
| `grafite-700` | `#3C3D42` | **Logo** (variação do fundo) | Item ativo e hover da barra inferior |
| `creme` | `#EEE8E5` | **Logo** (selo) | Título do cabeçalho, anel de foco sobre grafite |
| `creme-50` | `#F8F5F3` | Derivado | Fundo das páginas |

**Por que `marca-600` não é uma cor da logo?** O rosé mais escuro da logo, `#AA686A`, tem só 4,29:1 de contraste com texto branco. O WCAG AA exige 4,5:1. Por isso o botão primário usa um tom um pouco mais escuro da mesma família, com 5,44:1.

**Neutros:**

| Classe | Uso |
|---|---|
| `stone-800` | Texto principal |
| `stone-700` | Rótulos de formulário |
| `stone-600` | Texto secundário |
| `stone-500` | Borda de campos |
| `stone-300` / `stone-200` | Divisórias |

**Cores dos profissionais** ([`utils/cores.ts`](../apps/web/src/utils/cores.ts)): servem a outro propósito, distinguir quem atende cada horário. São **categóricas**, com matizes bem distintos e sem rosa, para não se confundirem com a marca. O rosa (`pink-500`) do conjunto anterior foi trocado por ciano (`cyan-600`).

## Contraste medido (WCAG 2.1)

Para reproduzir as medições, rode `node scripts/verificar-contraste.mjs` na raiz. O script cobre os 30 pares listados nele e sai com código 1 se algum reprovar. Os mínimos são 4,5:1 para texto e 3:1 para elementos não textuais. Um par novo só está verificado depois de entrar no script.

A medição pegou um caso que a revisão visual não pegou: o botão "Cancelar" da Agenda em hover (`red-600` sobre `red-50`) dava 4,41:1. Ele passou a usar `red-700`, com 5,91:1.

| Par em uso | Contraste | Resultado |
|---|---|---|
| Botão primário (branco / `marca-600`) | 5,44:1 | ✅ |
| Botão primário em hover (branco / `marca-700`) | 6,60:1 | ✅ |
| Botão secundário e links (`marca-700` / branco) | 6,60:1 | ✅ |
| Links sobre a página (`marca-700` / `creme-50`) | 6,08:1 | ✅ |
| Títulos (`marca-800` / `creme-50`) | 8,25:1 | ✅ |
| Chip selecionado e selo Confirmado (`marca-800` / `marca-100`) | 7,41:1 | ✅ |
| Aviso informativo (`marca-900` / `marca-50`) | 11,35:1 | ✅ |
| Título do cabeçalho (`creme` / `grafite`) | 11,41:1 | ✅ |
| Item inativo da barra (`stone-300` / `grafite`) | 9,30:1 | ✅ |
| Item ativo da barra (`marca-300` / `grafite-700`) | 5,00:1 | ✅ |
| Texto principal (`stone-800` / `creme-50`) | 13,97:1 | ✅ |
| Texto secundário (`stone-600` / `creme-50`) | 7,03:1 | ✅ |
| Valores em dinheiro (`green-700` / branco; sobre `creme-50`) | 5,02:1; 4,62:1 | ✅ |
| Selos: Pendente, Concluído, Faltou, Cancelado | 6,37:1 a 8,18:1 | ✅ |
| Botão Inativar (`red-600` / branco) | 4,83:1 | ✅ |
| Botões de ação da Agenda em hover (Concluir `green-700`, Faltou `amber-700`, Cancelar `red-700` sobre o fundo `-50`) | 4,79:1 a 5,91:1 | ✅ |
| Borda de campo (`stone-500` / branco), não textual | 4,80:1 | ✅ |
| Anel de foco (`marca-600` / branco; sobre `creme-50`), não textual | 5,44:1; 5,01:1 | ✅ |

**Regras que saem das medições:**

1. **Hover sempre escurece** (`marca-600` → `marca-700`). Clarear o rosé, como o protótipo fazia com o azul, reprovaria em AA.
2. **Texto secundário em `stone-600`, nunca `stone-500`.** O `stone-500` sobre o creme dá 4,42:1 e reprova.
3. **Status no tom `-800` sobre fundos `-50`/`-100`.** Dinheiro em `green-700`, nunca `green-600`, que dá 3,3:1.
4. **Rosé da logo (`marca-400`/`500`) só como decoração.** Nunca em texto nem atrás de texto.
5. **Campos com borda `stone-500`.** O critério WCAG 1.4.11 pede 3:1 para identificar o componente; o `slate-300` anterior tinha 1,49:1.

## Tipografia

| Papel | Fonte | Regra |
|---|---|---|
| Títulos (`font-titulo`) | **Cormorant Garamond**, peso 600 (serifa clássica, próxima à da logo) | Só em títulos com 20 px ou mais: `text-2xl` em títulos de página, `text-xl` no cabeçalho. Abaixo disso a serifa fina perde legibilidade. |
| Corpo, rótulos e botões | `system-ui` (fonte nativa do aparelho) | Mínimo de 16 px em campos, para o iOS não dar zoom ao focar |

A família está definida em um único ponto, `fontFamily.titulo` no `tailwind.config.js`, com pilha de reserva `ui-serif, Georgia, Cambria, "Times New Roman", serif`.

A fonte vem do pacote `@fontsource/cormorant-garamond` (licença OFL-1.1, sem dependências). Só o peso 600 é importado, em `src/main.tsx`. Ela é **hospedada pelo próprio app**, sem Google Fonts, para não enviar o IP dos clientes a terceiros (LGPD).

O navegador baixa apenas o subconjunto de caracteres que a página usa; para o português, é o latino, com cerca de 23 KB em woff2. Enquanto a fonte carrega, o texto aparece na serifa de reserva (`font-display: swap`), sem ficar invisível.

## Componentes

As classes compartilhadas ficam em [`components/estilos.ts`](../apps/web/src/components/estilos.ts). As transições de cor duram 200 ms e são desligadas com `prefers-reduced-motion`.

| Componente | Aparência |
|---|---|
| **Cabeçalho** ([`Cabecalho.tsx`](../apps/web/src/components/Cabecalho.tsx)) | Faixa `grafite` com a logo (48 px, `alt=""` porque o nome já está no título) e título em `font-titulo` creme. Subtítulo em `stone-300`. |
| **Barra inferior do painel** ([`LayoutAdmin.tsx`](../apps/web/src/components/LayoutAdmin.tsx)) | Fundo `grafite`, itens com 56 px de altura. O item ativo usa `grafite-700` com texto `marca-300` e um filete rosé no topo, para não depender só da cor. Foco em anel `creme`. |
| **Botão primário** | `marca-600` com texto branco e hover `marca-700`. Altura de 44 px ou mais. Desabilitado em `stone-200`/`stone-600`. **Um por tela.** |
| **Botão secundário** | Fundo branco, borda de 2 px e texto em `marca-700`, hover `marca-50`. |
| **Botão destrutivo** | Contorno `red-400` com texto `red-600`. A confirmação usa fundo `red-600`. Quando há hover com fundo `red-50` (Cancelar, na Agenda), o texto é `red-700`. |
| **Campos** | Borda `stone-500`, foco com borda e anel `marca-600`, altura de 44 a 48 px. |
| **Chips (data, horário, serviço)** | Normal: borda `stone-400`. Selecionado: borda `marca-600`, fundo `marca-100` e texto `marca-800`. |
| **Cartões** | Fundo branco com sombra suave sobre a página `creme-50`. Borda lateral de 4 px: cor do profissional na agenda e no financeiro, `marca-400` nos serviços. |
| **Selos de status** ([`SeloStatus.tsx`](../apps/web/src/components/SeloStatus.tsx)) | Pendente em âmbar, Confirmado em `marca`, Concluído em verde, Cancelado em `stone`, Faltou em vermelho. Sempre com o texto do status, nunca só a cor. |
| **Avisos** ([`Aviso.tsx`](../apps/web/src/components/Aviso.tsx)) | Erro em vermelho, sucesso em verde, informação em `marca`. Região `aria-live`. |

## Como usar e o que evitar

**Fazer:**
- Usar os tokens (`marca-*`, `grafite`, `creme`, `stone-*`).
- Testar sempre em 360 px.
- Rodar `node scripts/verificar-contraste.mjs` ao introduzir um par novo, e acrescentar o par ao script.

**Evitar:**
- Hex solto em componente.
- Classes `blue-*` ou `slate-*`. A busca `grep -rE "(blue|slate)-[0-9]" apps/web/src` só deve encontrar `border-l-blue-500`, que é cor categórica de profissional.
- Rosé claro (`marca-300`/`400`/`500`) em texto sobre fundo claro.
- A fonte serifada em texto corrido ou abaixo de 20 px.
- Recolorir ou deformar a logo.

## Evidências

Capturas a 360 px de largura, com dados fictícios, em [`docs/testes/evidencias/design-system/`](testes/evidencias/design-system/):

| Arquivo | Tela |
|---|---|
| `ds-01-agendar.png` | Agendar, estado inicial |
| `ds-02-agendar-preenchido.png` | Agendar preenchido, com horário selecionado |
| `ds-03-confirmacao.png` | Confirmação |
| `ds-04-login.png` | Login |
| `ds-05-agenda.png` | Agenda |
| `ds-06-financeiro.png` | Financeiro |
| `ds-07-servicos.png` | Serviços |
| `ds-08-profissionais.png` | Profissionais |

As capturas foram feitas **com a Cormorant Garamond carregada**: `document.fonts.check` confirmou a fonte na tela Agendar e no painel.

O que foi medido no navegador:

- Nas 7 telas (Agendar, Confirmação, Login, Agenda, Financeiro, Serviços e Profissionais), a largura do documento ficou igual à da tela, ou seja, sem rolagem horizontal.
- Os itens da barra inferior medem 56 px de altura, e o botão "Confirmar Reserva" mede 48 px. A medição foi feita antes da troca da fonte, que só afeta os títulos.
- O anel de foco foi conferido no botão "Confirmar Reserva", navegando com Tab: anel `marca-600` com afastamento branco.

Os 45 testes automatizados da interface continuam passando sem alteração. As telas não mudaram de fluxo nem de texto, mas a aparência mudou além das cores:
- o cabeçalho ganhou a logo e passou de centralizado para alinhado à esquerda;
- os títulos de página ficaram maiores (`text-2xl` e `text-3xl`) e serifados.

---

Anterior: [09 — API](09-api.md) · Índice: [README](README.md)
