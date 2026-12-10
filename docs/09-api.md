# 09 — Contrato da API REST

> Contrato entre `apps/web` e `apps/api`. Base: `http://localhost:3333/api` em desenvolvimento (`VITE_API_URL` no front).
> Convenções: JSON; datas locais no formato `YYYY-MM-DD`; horas `HH:mm` no fuso do estúdio (UTC−3); instantes em ISO 8601 (UTC); **valores monetários como string com 2 casas** (`"55.00"`) para não perder precisão.
> Erros: `{ "erro": "mensagem legível", "detalhes"?: ... }` — `400` validação · `401` sem login · `403` sem permissão · `404` não encontrado · `409` conflito de horário · `422` regra de negócio (ex.: fora do expediente).

## Área pública (sem login)

### `GET /publico/servicos`
Serviços ativos, para o cliente escolher (US01 — agrupar por `categoria`).
```json
[{ "id": "uuid", "nome": "Pé e Mão", "categoria": "Unhas", "valor": "55.00", "duracaoMinutos": 60 }]
```

### `GET /publico/profissionais?servicoId=<uuid>`
Profissionais ativos que prestam o serviço (L02).
```json
[{ "id": "uuid", "nome": "Ana", "funcao": "Manicure" }]
```

### `GET /publico/disponibilidade?servicoId=<uuid>&data=YYYY-MM-DD[&profissionalId=<uuid>]`
Horários livres no dia (RN01, RN04, L15). Sem `profissionalId` = "Qualquer profissional".
```json
{ "data": "2026-12-05", "horarios": ["08:30", "09:00", "14:30"] }
```
Domingo, feriado ou dia passado → `horarios: []`.

### `POST /publico/agendamentos`
```json
{ "servicoId": "uuid", "profissionalId": null, "data": "2026-12-05", "hora": "09:00",
  "nome": "Maria Silva", "whatsapp": "83999990000", "consentimento": true }
```
`201`:
```json
{ "id": "uuid", "inicio": "2026-12-05T12:00:00.000Z", "data": "2026-12-05", "hora": "09:00", "horaFim": "10:00",
  "servico": { "nome": "Pé e Mão", "valor": "55.00" }, "profissional": { "nome": "Ana" },
  "cliente": { "nome": "Maria Silva" },
  "mensagemConfirmacao": "Olá, Maria Silva! Seu agendamento de Pé e Mão com Ana está confirmado para 05/12 às 09:00. Clara Gomes Studio" }
```
`409` se o horário foi ocupado; `422` se fora do expediente; `400` se `consentimento` não for `true` (L19).

## Autenticação

### `POST /auth/login`
`{ "email": "...", "senha": "..." }` → `200 { "token": "jwt", "usuario": { "id", "email", "nome", "papel": "ADMIN" | "PROFISSIONAL", "profissionalId": "uuid" | null } }` · `401` credenciais inválidas.

### `GET /auth/me`
Header `Authorization: Bearer <token>` → `{ "usuario": { ... } }`.

### `PATCH /auth/senha`
Troca a senha do **próprio** usuário logado (ADMIN ou PROFISSIONAL). Issue #12.
Header `Authorization: Bearer <token>` · `{ "senhaAtual": "...", "novaSenha": "..." }` → `204` sem corpo.
- `400` senha atual incorreta (`"Senha atual incorreta"`), nova senha com menos de 8 ou mais de 72 caracteres, ou igual à atual. A senha atual errada devolve **400, não 401**, para o front não encerrar a sessão de quem só errou a digitação.
- `401` sem token ou usuário inativo.
- `429` mais de 10 tentativas em 15 minutos pelo mesmo IP.
- O token em uso continua válido até expirar (`JWT_EXPIRES_IN`).

## Área administrativa (header `Authorization: Bearer <token>`)

| Rota | Papel | Descrição |
|---|---|---|
| `GET /agenda?data=&profissionalId=` | ADMIN (todos, filtro opcional) · PROFISSIONAL (só a própria) | Agenda do dia (US02) |
| `PATCH /agendamentos/:id/status` | ADMIN | `{ "status": "CONFIRMADO" \| "CONCLUIDO" \| "CANCELADO" \| "NAO_COMPARECEU" }` |
| `GET /financeiro/balanco?data=` | ADMIN (todos) · PROFISSIONAL (só o próprio repasse) | Balanço do dia (US04, RN02) |
| `GET /relatorios/resumo?data=` | ADMIN | Relatórios básicos (RF07) |
| `GET /financeiro/caixas` | ADMIN (todos) · PROFISSIONAL (só o próprio) | Saldo do caixa de cada profissional (issue #24) |
| `GET /financeiro/caixas/:profissionalId/extrato` | ADMIN · PROFISSIONAL (só o próprio; outro → 403) | Comissões por dia e retiradas |
| `POST /financeiro/caixas/:profissionalId/retiradas` | ADMIN | Registra retirada (pagamento ao profissional); `{ "valor": 50, "observacao": "Pix" }` |
| `DELETE /financeiro/retiradas/:id` | ADMIN | Exclui retirada lançada por engano (o valor volta ao saldo); retirada de pedido pago → 409 |
| `GET /financeiro/pedidos-saque` | ADMIN (pendentes de todos) · PROFISSIONAL (resumo e histórico próprios) | Pedidos de saque (L28) |
| `POST /financeiro/pedidos-saque` | profissional (do próprio caixa) | Pede saque; `{ "valor": 30, "observacao": "Pix" }` |
| `POST /financeiro/pedidos-saque/:id/cancelar` | o próprio profissional | Cancela pedido pendente |
| `POST /financeiro/pedidos-saque/:id/pagar` | ADMIN | Paga; gera retirada; `{ "observacao"?: "Pix" }` |
| `POST /financeiro/pedidos-saque/:id/recusar` | ADMIN | Recusa; `{ "motivo": "..." }` |
| `GET/POST /servicos`, `PUT/DELETE /servicos/:id` | ADMIN | Catálogo (US05); `DELETE` inativa |
| `GET /profissionais` | ADMIN e PROFISSIONAL (leitura) | Lista com serviços que prestam e horários (RF03, PB-03) |
| `POST /profissionais`, `PUT/DELETE /profissionais/:id` | ADMIN | Cadastro; `DELETE` inativa |
| `GET /bloqueios?data=`, `POST /bloqueios`, `DELETE /bloqueios/:id` | ADMIN | Bloqueios pontuais (L04) |

### `GET /agenda` — resposta
```json
{
  "data": "2026-12-05",
  "itens": [
    { "tipo": "AGENDAMENTO", "id": "uuid", "hora": "09:00", "horaFim": "10:00", "status": "PENDENTE",
      "cliente": { "nome": "Maria Silva", "whatsapp": "5583999990000" },
      "servico": { "nome": "Pé e Mão", "valor": "55.00" },
      "profissional": { "id": "uuid", "nome": "Ana" } },
    { "tipo": "BLOQUEIO", "id": "intervalo-uuid", "hora": "12:00", "horaFim": "13:00", "motivo": "Almoço",
      "profissional": { "id": "uuid", "nome": "Ana" } }
  ],
  "ociosos": [{ "profissional": { "id": "uuid", "nome": "Ana" }, "minutosLivres": 360,
                "intervalos": [{ "inicio": "08:30", "fim": "09:00" }] }]
}
```
Itens ordenados por `hora`. Status: `PENDENTE`, `CONFIRMADO`, `CONCLUIDO`, `CANCELADO`, `NAO_COMPARECEU`.

### `GET /financeiro/balanco` — resposta
```json
{ "data": "2026-12-05", "percentualComissao": "40.00",
  "totalRecebido": "230.00", "caixaSalao": "138.00", "totalRepasses": "92.00",
  "repasses": [{ "profissional": { "id": "uuid", "nome": "Ana", "funcao": "Manicure" }, "atendimentos": 3, "valor": "66.00",
                 "itens": [{ "id": "uuid", "hora": "08:30", "cliente": { "nome": "Maria Silva" },
                             "servico": { "nome": "Pé e Mão" }, "valor": "55.00", "comissao": "22.00" }] }] }
```
Só entram agendamentos `CONCLUIDO` do dia. `itens` (issue #26) lista os atendimentos de cada profissional em ordem de horário. O cliente aparece só com o **nome**, sem WhatsApp (LGPD), e a soma de `comissao` é o `valor` do repasse.

Na tela, os filtros ficam na URL: `/admin/financeiro?data=YYYY-MM-DD&profissional=<id>` abre o Balanço do dia naquela data, só com aquele profissional e já detalhado. `?aba=caixa` abre o caixa. É assim que o extrato do caixa leva ao detalhe do dia.

### `GET /relatorios/resumo` — resposta
```json
{ "data": "2026-12-05", "faturamentoDia": "230.00",
  "servicosMaisVendidos": [{ "servico": { "id": "uuid", "nome": "Pé e Mão" }, "quantidade": 12, "total": "660.00" }],
  "horariosOciosos": [{ "profissional": { "id": "uuid", "nome": "Ana" }, "minutosLivres": 300, "intervalos": [{ "inicio": "14:00", "fim": "19:00" }] }] }
```
`servicosMaisVendidos` considera os agendamentos concluídos nos 30 dias até `data`.

### Caixa por profissional (issue #24)

**Saldo = Σ `comissao_prof` dos agendamentos `CONCLUIDO` − Σ retiradas.** É calculado por agregação (L06), sem tabela de fechamento. Como `CONCLUIDO` é estado final, as entradas só crescem, e a única saída é a retirada. Por isso o saldo **nunca fica negativo**.

`GET /financeiro/caixas` — resposta. Lista os profissionais ativos; um inativo só aparece se ainda tiver saldo.
```json
[{ "profissional": { "id": "uuid", "nome": "Ana", "funcao": "Manicure", "ativo": true },
   "totalComissoes": "100.00", "totalRetiradas": "50.00", "saldo": "50.00" }]
```

`GET /financeiro/caixas/:profissionalId/extrato` — resposta. As comissões vêm agrupadas pelo dia do atendimento e as retiradas pela data em que foram registradas, do mais recente para o mais antigo:
```json
{ "profissional": { "id": "uuid", "nome": "Ana", "funcao": "Manicure", "ativo": true },
  "totalComissoes": "100.00", "totalRetiradas": "50.00", "saldo": "50.00",
  "movimentos": [
    { "tipo": "RETIRADA", "id": "uuid", "data": "2026-12-05", "registradaEm": "2026-12-05T21:00:00.000Z",
      "valor": "50.00", "observacao": "Pix parcial", "registradaPor": "Clara" },
    { "tipo": "COMISSAO", "data": "2026-12-05", "atendimentos": 2, "valor": "44.00" }] }
```

`POST /financeiro/caixas/:profissionalId/retiradas`:
- **Corpo:** `valor` maior que zero, com até 2 casas, e `observacao` opcional de até 200 caracteres.
- **201:** `{ "id", "profissionalId", "valor", "observacao", "registradaEm", "saldo" }`, em que `saldo` já é o valor depois da retirada.
- **409:** valor maior que o saldo, com `{ "erro": "Saldo insuficiente: o caixa de Ana tem R$ 22,00 disponível." }`.
- **400:** valor inválido.
- **404:** profissional inexistente.

A gravação trava a linha do profissional (`SELECT ... FOR UPDATE`, mesmo padrão da L11) e recalcula o saldo antes de gravar. Assim, duas retiradas simultâneas não ultrapassam o saldo (CT-35).

### Pedidos de saque (L28, issue #28)

**Disponível = saldo − Σ pedidos `PENDENTE`.** `GET /financeiro/caixas` passa a trazer também `emAnalise` (soma dos pedidos pendentes de cada profissional).

`GET /financeiro/pedidos-saque` — resposta. Para a ADMIN, `resumo` é `null` e a lista traz só os pendentes, dos mais antigos aos mais novos. Para o profissional, a lista traz os 20 pedidos mais recentes dele:
```json
{ "resumo": { "saldo": "66.00", "emAnalise": "30.00", "disponivel": "36.00" },
  "pedidos": [{ "id": "uuid", "profissional": { "id": "uuid", "nome": "Ana", "funcao": "Manicure" },
    "valor": "30.00", "status": "PENDENTE", "observacao": "Pix", "motivoRecusa": null,
    "solicitadoEm": "2026-12-10T13:00:00.000Z", "decididoEm": null, "decididoPor": null }] }
```

Regras e respostas:
- **Pedir:** o valor segue as mesmas regras da retirada. Acima do disponível → **409**. Usuário sem vínculo com profissional → **403**.
- **Pagar:** grava uma retirada com a observação informada, ou a do pedido, e liga essa retirada ao pedido. Se uma retirada direta já consumiu o saldo → **409**.
- **Recusar:** o motivo é obrigatório (**400** sem ele).
- **Pedido já decidido:** pagar, recusar ou cancelar de novo → **409**.

### Serviços — corpo de `POST`/`PUT`
```json
{ "nome": "Pé e Mão", "categoria": "Unhas", "valor": 55, "duracaoMinutos": 60, "ativo": true }
```
Resposta: o serviço (mesmo formato de `/publico/servicos` + `ativo`). Reajuste de preço **não** altera agendamentos existentes (`valor_final` congelado).

### Profissionais — corpo de `POST`/`PUT` e item de `GET`
```json
{ "id": "uuid", "nome": "Ana", "funcao": "Manicure", "ordem": 1, "ativo": true,
  "servicoIds": ["uuid"],
  "horarios": [{ "diaSemana": 1, "horaInicio": "08:30", "horaFim": "19:00", "intervaloInicio": "12:00", "intervaloFim": "13:00" }] }
```
`diaSemana`: 1 = segunda … 6 = sábado (RN01).

### Bloqueios — corpo de `POST`
```json
{ "profissionalId": null, "data": "2026-12-05", "horaInicio": "14:00", "horaFim": "16:00", "motivo": "Treinamento" }
```
`profissionalId: null` bloqueia o salão inteiro.

## Usuários de demonstração (seed — dados fictícios)

| Papel | E-mail | Senha |
|---|---|---|
| ADMIN (proprietária) | `admin@exemplo.com` | `admin123` |
| PROFISSIONAL (Ana) | `ana@exemplo.com` | `prof123` |

> Senhas apenas para o ambiente local/demonstração com dados fictícios. Trocar em qualquer ambiente público.
