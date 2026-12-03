# 03 — Arquitetura e Stack

> **Natureza deste documento:** consolidação fiel da Entrega 2. A stack abaixo é a **aprovada na Entrega 2** e deve ser seguida nas Entregas 3 e 4. Divergências (ex.: 2 repositórios × entrega com 1 URL) estão em [06-lacunas-e-decisoes.md](06-lacunas-e-decisoes.md).
>
> Fonte: [Documento de Arquitetura de Software](<entregas/Entrega 2/Documento_de_Arquitetura_de_Software.pdf>) · [Estrutura Técnica do Projeto](<entregas/Entrega 2/Estrutura_Técnica_do_Projeto.pdf>) · [Plano de Utilização de IA](<entregas/Entrega 1/Plano_de_Utilização_de_IA.pdf>)

## 1. Padrão arquitetural

Arquitetura **Cliente-Servidor distribuída, orientada a serviços (API RESTful)**. A separação entre **Frontend (SPA)** e **Backend** garante escalabilidade, facilita a manutenção e permite a expansão futura do projeto.

## 2. Componentes e módulos

```mermaid
flowchart LR
    subgraph FE["Frontend — SPA Mobile First (React + Tailwind)"]
        PUB["Área Pública<br/>Autoagendamento"]
        ADM["Área Administrativa<br/>Gestão"]
    end
    API["Backend — API REST<br/>(Node.js + Express)<br/>conflitos de agenda · comissões 60/40 · autenticação"]
    DB[("Banco relacional<br/>MySQL + Prisma<br/>Clientes · Agendamentos · Profissionais · Transações")]
    WPP["API do WhatsApp<br/>(mensageria externa)"]

    PUB -->|HTTP/JSON| API
    ADM -->|HTTP/JSON| API
    API --> DB
    API <-->|webhooks| WPP
```

| Componente | Responsabilidade |
|---|---|
| **Frontend (client-side)** | Interface web Mobile First, dividida em **Área Pública** (autoagendamento) e **Área Administrativa** (gestão). |
| **Backend (server-side / API)** | Camada lógica assíncrona: **valida conflitos de agenda**, **processa pagamentos (comissões 60/40)** e **autentica usuários**. |
| **Banco de dados (storage)** | Armazenamento **relacional** que garante integridade entre as tabelas (Clientes, Agendamentos, Profissionais e Transações). |
| **Integração externa (mensageria)** | Comunicação **via webhooks** com a API do WhatsApp para notificações automáticas. |

## 3. Tecnologias e justificativas

| Camada | Tecnologia | Justificativa (Entrega 2) |
|---|---|---|
| Frontend | **React.js + Tailwind** | Construção ágil de componentes reativos e interfaces responsivas otimizadas para smartphone. |
| Backend | **Node.js + Express** | Arquitetura orientada a eventos e I/O não bloqueante, adequada a conexões e webhooks rápidos de integrações externas (WhatsApp). |
| Banco de dados | **MySQL + Prisma ORM** | Banco relacional com transações **ACID** (evita agendamentos duplicados); o Prisma acelera o desenvolvimento mapeando o banco para TypeScript. |

## 4. Riscos e limitações técnicas

| Risco | Descrição | Mitigação definida na Entrega 2 |
|---|---|---|
| **Concorrência** | Vários clientes tentando reservar o mesmo horário. | Restrições de integridade no MySQL + controle transacional na API Node.js. |
| **Instabilidade da API externa** | Falha no envio de WhatsApp se o provedor ficar offline. | **Fila assíncrona de reenvio** no backend. |

## 5. Estrutura técnica

### 5.1 Repositórios e versionamento (como definido na Entrega 2)

Versionamento no **GitHub**, com separação entre cliente e servidor:

| Repositório | Conteúdo |
|---|---|
| `github.com/equipe-fm/clara-gomes-web` | Frontend |
| `github.com/equipe-fm/clara-gomes-api` | Backend (API) |

> Ver lacuna **L17** em [06](06-lacunas-e-decisoes.md): a Entrega 3 pede **uma** URL de repositório.

### 5.2 Padrões de desenvolvimento

**Frontend (React)** — pastas semânticas:

```text
src/
├── components/   # componentes de interface
├── pages/        # telas
└── services/     # comunicação HTTP (axios)
```

**Backend (Node.js)** — padrão **Controller → Service → Repository** com Express. O **Prisma ORM** cuida das migrations e da sincronização com o banco.

### 5.3 Dependências principais

**Frontend (`package.json`)**

| Pacote | Versão |
|---|---|
| `react` | `^18.2.0` |
| `react-router-dom` | `^6.20.0` |
| `tailwindcss` | `^3.3.0` |
| `axios` | `^1.6.0` |

**Backend (`package.json`)**

| Pacote | Versão | Tipo |
|---|---|---|
| `express` | `^4.18.2` | dependência |
| `cors` | `^2.8.5` | dependência |
| `@prisma/client` | `^5.0.0` | dependência |
| `mysql2` | `^3.6.0` | dependência |
| `dotenv` | `^16.3.1` | dependência |
| `prisma` | `^5.0.0` | devDependency |
| `nodemon` | `^3.0.1` | devDependency |

## 6. Ferramentas de IA no desenvolvimento

Conforme o Plano de Utilização de IA (Entrega 1):

- **Google Gemini** — análise, elicitação e refinamento (fases de documentação).
- **Claude Code (CLI)** — previsto para gerar a lógica do painel administrativo, queries de banco, rotas da API RESTful e componentes visuais do frontend.
- **Premissa:** todo artefato e código gerado por IA passa por **revisão humana obrigatória** (consistência, segurança, viabilidade técnica e alinhamento ao escopo).

---

Anterior: [02 — Requisitos](02-requisitos.md) · Próximo: [04 — Modelagem e Dados](04-modelagem-e-dados.md)
