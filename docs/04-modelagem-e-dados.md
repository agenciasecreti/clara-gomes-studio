# 04 — Modelagem (UML) e Modelo de Dados

> **Natureza deste documento:** consolidação fiel da Entrega 2 — **o modelo como foi entregue**. Ele ainda não contém usuários/login, vínculo profissional × serviço, horários de trabalho, bloqueios, entre outros. Essas lacunas e a proposta de modelo revisado estão em [06-lacunas-e-decisoes.md](06-lacunas-e-decisoes.md).
>
> Fonte: [Diagramas de Modelagem](<entregas/Entrega 2/Diagramas_de_Modelagem.pdf>) · [Modelo de Dados](<entregas/Entrega 2/Modelo_de_Dados.pdf>)

## 1. Casos de uso

| Ator | Casos de uso |
|---|---|
| **Cliente** | Consultar catálogo de serviços e profissionais disponíveis. · Realizar autoagendamento de horários. · Receber confirmação e lembretes via WhatsApp. |
| **Proprietária (Admin)** | Gerenciar (CRUD) Serviços, Preços e Profissionais. · Acompanhar a Agenda Diária consolidada. · Registrar pagamentos e visualizar painel de finanças (comissões e saldo). |
| **Profissional** | Acessar sua agenda de atendimentos filtrada. · Visualizar valores de suas comissões diárias. |

```mermaid
flowchart LR
    C(("Cliente"))
    A(("Proprietária<br/>(Admin)"))
    P(("Profissional"))

    subgraph S["Sistema Clara Gomes Studio"]
        UC1(["Consultar catálogo de serviços e profissionais"])
        UC2(["Realizar autoagendamento"])
        UC3(["Receber confirmação e lembretes via WhatsApp"])
        UC4(["Gerenciar Serviços, Preços e Profissionais"])
        UC5(["Acompanhar Agenda Diária consolidada"])
        UC6(["Registrar pagamentos e ver painel de finanças"])
        UC7(["Acessar agenda filtrada"])
        UC8(["Visualizar comissões diárias"])
    end

    C --- UC1
    C --- UC2
    C --- UC3
    A --- UC4
    A --- UC5
    A --- UC6
    P --- UC7
    P --- UC8
```

## 2. Classes de domínio (motor da API Node.js via Prisma)

### `Agendamento`

| Atributo | Tipo |
|---|---|
| `id` | String (UUID) |
| `dataHora` | Date |
| `status` | Enum |
| `clienteId` | String |
| `servicoId` | String |

Operações: `+ validarConflitoHorario()` · `+ atualizarStatus()` · `+ emitirLembrete()`

### `Servico`

| Atributo | Tipo |
|---|---|
| `id` | String (UUID) |
| `nome` | String |
| `valor` | Float |
| `duracaoMinutos` | Int |

Operações: `+ criarNovoServico()` · `+ atualizarPrecificacao()`

### `FechamentoCaixa`

| Atributo | Tipo |
|---|---|
| `valorTotalRecebido` | Float |
| `parteSalao` | Float |
| `parteProfissional` | Float |

Operações: `+ processarComissao60_40()` · `+ consolidarBalançoDia()`

## 3. Modelo de dados relacional (MySQL / Prisma)

### Tabela `clientes`

Armazena os dados de contato, fundamentais para a integração com o WhatsApp.

| Coluna | Tipo (SQL) | Restrições |
|---|---|---|
| `id` | `CHAR(36)` | PRIMARY KEY, UUID |
| `nome` | `VARCHAR(120)` | NOT NULL |
| `whatsapp` | `VARCHAR(20)` | NOT NULL, **UNIQUE** |
| `data_cadastro` | `TIMESTAMP` | DEFAULT CURRENT_TIMESTAMP |

### Tabelas `profissionais` e `servicos`

| Tabela | Colunas e tipos | Restrições |
|---|---|---|
| `profissionais` | `id` (UUID), `nome` (VARCHAR), `funcao` (VARCHAR) | PK(`id`) |
| `servicos` | `id` (UUID), `nome` (VARCHAR), `valor` (DECIMAL), `duracao` (INT) | PK(`id`) |

### Tabela `agendamentos`

Núcleo central de operações, cruzando relacionamentos, horários e cálculos financeiros.

| Coluna | Tipo (SQL) | Restrições / relacionamentos |
|---|---|---|
| `id` | `CHAR(36)` | PRIMARY KEY, UUID |
| `cliente_id` | `CHAR(36)` | FOREIGN KEY → `clientes.id` |
| `profissional_id` | `CHAR(36)` | FOREIGN KEY → `profissionais.id` |
| `servico_id` | `CHAR(36)` | FOREIGN KEY → `servicos.id` |
| `data_hora` | `DATETIME` | NOT NULL (**indexado** para busca rápida) |
| `valor_final` | `DECIMAL(10,2)` | NOT NULL (**congela o preço** do serviço no ato) |
| `comissao_prof` | `DECIMAL(10,2)` | NOT NULL (armazena **40%** do `valor_final`) |
| `status` | `VARCHAR(20)` | ENUM (`'PENDENTE'`, `'CONCLUIDO'`) |

### Diagrama entidade-relacionamento (como entregue)

```mermaid
erDiagram
    CLIENTES ||--o{ AGENDAMENTOS : "realiza"
    PROFISSIONAIS ||--o{ AGENDAMENTOS : "atende"
    SERVICOS ||--o{ AGENDAMENTOS : "e agendado em"

    CLIENTES {
        char id PK "CHAR(36) UUID"
        varchar nome "VARCHAR(120) NOT NULL"
        varchar whatsapp UK "VARCHAR(20) NOT NULL"
        timestamp data_cadastro "DEFAULT CURRENT_TIMESTAMP"
    }
    PROFISSIONAIS {
        char id PK "UUID"
        varchar nome
        varchar funcao
    }
    SERVICOS {
        char id PK "UUID"
        varchar nome
        decimal valor
        int duracao "minutos"
    }
    AGENDAMENTOS {
        char id PK "CHAR(36) UUID"
        char cliente_id FK
        char profissional_id FK
        char servico_id FK
        datetime data_hora "NOT NULL, indexado"
        decimal valor_final "DECIMAL(10,2) preco congelado"
        decimal comissao_prof "DECIMAL(10,2) 40 por cento"
        varchar status "PENDENTE ou CONCLUIDO"
    }
```

## 4. Diferenças factuais entre a UML e o modelo de dados

Registradas aqui como constatação; o tratamento está em [06](06-lacunas-e-decisoes.md) (L06, L07).

| Ponto | Classes UML | Modelo de dados |
|---|---|---|
| Profissional no agendamento | `Agendamento` **não** tem `profissionalId` | `agendamentos.profissional_id` existe (FK) |
| Tipo monetário | `Float` | `DECIMAL` / `DECIMAL(10,2)` |
| Duração do serviço | `duracaoMinutos` | `duracao` |
| Fechamento de caixa | Classe `FechamentoCaixa` | Sem tabela correspondente (a comissão fica em `agendamentos.comissao_prof`) |
| Preço/comissão congelados | Não aparecem em `Agendamento` | `valor_final` e `comissao_prof` em `agendamentos` |

---

Anterior: [03 — Arquitetura e Stack](03-arquitetura-e-stack.md) · Próximo: [05 — Protótipos de Interface](05-prototipos-interface.md)
