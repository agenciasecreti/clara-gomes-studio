# Smoke test da aplicação publicada (Entrega 4)

Registro do passo 6 do roteiro de implantação ([docs/08 §2.3](../08-plano-entrega-4.md#23-roteiro)), [issue #30](https://github.com/agenciasecreti/clara-gomes-studio/issues/30).

- **Data:** 10/12/2026, por volta das 16h20 (UTC−3).
- **Versão testada:** `main` em `bc7c6d4` (merge do PR #27).
- **Quem executou:** Claude Code, pelo navegador embutido do app Claude no computador de Felipe. O contêiner da sessão não acessa as URLs publicadas, por bloqueio de rede.
- **Site:** https://web-production-a0239988.up.railway.app
- **API:** https://api-production-6db49df5.up.railway.app/api

## Parte 1: verificações sem gravar dados (executada)

As chamadas à API saíram da própria página do site, ou seja, também comprovam que o CORS libera o domínio da web.

| # | Verificação | Caso relacionado | Esperado | Obtido | Resultado |
|---|---|---|---|---|---|
| S-01 | `GET /api/saude` | — | `{"status":"ok"}` | `{"status":"ok"}` | ✅ |
| S-02 | Site abre em 360 px | CT-17 | Sem rolagem horizontal | `scrollWidth = 360` | ✅ |
| S-03 | `GET /publico/servicos` | US01 | Lista de serviços ativos com valor em `DECIMAL` | 200; Corte R$ 60,00, Escova R$ 45,00, Design de Sobrancelha R$ 40,00… (valores como texto `"60.00"`) | ✅ |
| S-04 | `GET /publico/profissionais` do primeiro serviço | RN04 | Só quem presta o serviço | 200; 1 profissional | ✅ |
| S-05 | Disponibilidade num **domingo** (13/12/2026) | CT-01 / RN01 | Nenhum horário | 200; `horarios: []` | ✅ |
| S-06 | Disponibilidade numa **terça** (15/12/2026), serviço de 60 min | CT-02 / CT-04 / RN01 | Começa 08:30, último início 18:00, intervalo de almoço fora | 08:30 … 12:00, 14:00 … 18:00 | ✅ |
| S-07 | Reserva sem corpo nem consentimento | CT-18 / L19 | 400, nada gravado | 400 | ✅ |
| S-08 | Login com e-mail inexistente | CT-20 | 401 | 401 | ✅ |
| S-09 | `GET /agenda` sem token | CT-21 | 401 | 401 | ✅ |
| S-10 | Rota inexistente | CT-22 | 404 | 404 | ✅ |

## Parte 2: fluxos que gravam dados ou exigem login (pendente, com a equipe)

Não foram executados pela IA, porque gravam dados no ambiente de avaliação ou exigem digitar uma senha de produção. Devem ser feitos pela equipe antes da apresentação, de preferência como ensaio da demonstração ao vivo:

| # | Passo | Caso relacionado | Resultado |
|---|---|---|---|
| S-11 | Agendar pelo site com dados fictícios e conferir a tela de confirmação | CT-09 | [ ] |
| S-12 | Tentar o mesmo horário com a mesma profissional e conferir a recusa | CT-05 | [ ] |
| S-13 | Entrar como ADMIN e ver o agendamento na agenda do dia | CT-14 | [ ] |
| S-14 | Concluir o atendimento e conferir o Balanço do Dia (60/40) e o caixa da profissional | CT-10 / CT-32 | [ ] |
| S-15 | Ver no log do serviço **api** no Railway a confirmação e o lembrete agendado (provedor `console`, número mascarado) | CT-15 | [ ] |
| S-16 | Confirmar que as senhas de demonstração (`admin123`, `prof123`) **não** funcionam mais em produção | CT-31 | [ ] |

## Conclusão

A aplicação publicada está no ar, a web conversa com a API e as regras públicas de agenda (RN01, RN04, consentimento) e de acesso (401/404) se comportam como nos testes automatizados. Os fluxos com gravação e login ficam registrados acima para a equipe marcar.
