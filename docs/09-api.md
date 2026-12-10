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

## Área administrativa (header `Authorization: Bearer <token>`)

| Rota | Papel | Descrição |
|---|---|---|
| `GET /agenda?data=&profissionalId=` | ADMIN (todos, filtro opcional) · PROFISSIONAL (só a própria) | Agenda do dia (US02) |
| `PATCH /agendamentos/:id/status` | ADMIN | `{ "status": "CONFIRMADO" \| "CONCLUIDO" \| "CANCELADO" \| "NAO_COMPARECEU" }` |
| `GET /financeiro/balanco?data=` | ADMIN (todos) · PROFISSIONAL (só o próprio repasse) | Balanço do dia (US04, RN02) |
| `GET /relatorios/resumo?data=` | ADMIN | Relatórios básicos (RF07) |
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
  "repasses": [{ "profissional": { "id": "uuid", "nome": "Ana", "funcao": "Manicure" }, "atendimentos": 3, "valor": "66.00" }] }
```
Só entram agendamentos `CONCLUIDO` do dia.

### `GET /relatorios/resumo` — resposta
```json
{ "data": "2026-12-05", "faturamentoDia": "230.00",
  "servicosMaisVendidos": [{ "servico": { "id": "uuid", "nome": "Pé e Mão" }, "quantidade": 12, "total": "660.00" }],
  "horariosOciosos": [{ "profissional": { "id": "uuid", "nome": "Ana" }, "minutosLivres": 300, "intervalos": [{ "inicio": "14:00", "fim": "19:00" }] }] }
```
`servicosMaisVendidos` considera os agendamentos concluídos nos 30 dias até `data`.

### Caixa do profissional (L28)

| Método e rota | Quem | Corpo | Resposta |
|---|---|---|---|
| `GET /caixa` | ADMIN | — | `{ profissionais: [{ profissional, totalCreditos, totalPago, saldo, emAberto, disponivel }], pendentes: [Saque] }` |
| `GET /caixa/profissionais/:id` | ADMIN ou o próprio profissional | — | totais acima + `profissional` + `extrato` (até 30 itens, mais recentes primeiro) |
| `POST /caixa/saques` | profissional (do próprio caixa) | `{ "valor": 30, "observacao"?: "..." }` | `201` Saque `SOLICITADO`; `422` se passar do disponível |
| `POST /caixa/saques/:id/cancelar` | o próprio profissional | — | Saque `CANCELADO` |
| `POST /caixa/saques/:id/pagar` | ADMIN | `{ "forma": "PIX" \| "DINHEIRO", "observacao"?: "..." }` | Saque `PAGO` |
| `POST /caixa/saques/:id/recusar` | ADMIN | `{ "motivo": "..." }` | Saque `RECUSADO` (motivo em `observacao`) |
| `POST /caixa/profissionais/:id/repassar` | ADMIN | `{ "forma": ..., "observacao"?: ... }` | `201` Saque `PAGO` com todo o disponível; `422` se não houver saldo |

Saque: `{ id, profissional: { id, nome, funcao }, valor: "30.00", status, forma, observacao, solicitadoEm, decididoEm, decididoPor: { id, nome } | null }`. Item do extrato: `{ tipo: "CREDITO", id, data, descricao, valor, valorServico }` ou `{ tipo: "SAQUE", data, ...Saque }`. Decidir um pedido que já não está `SOLICITADO` responde `409`. `saldo = totalCreditos − totalPago`; `disponivel = saldo − emAberto`.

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
