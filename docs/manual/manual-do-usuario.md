# Manual do Usuário — Clara Gomes Studio

- **Sistema:** Agenda Online do Clara Gomes Studio
- **Endereço:** https://web-production-a0239988.up.railway.app
- **Área do estúdio:** https://web-production-a0239988.up.railway.app/admin/login
- **Versão do manual:** 10/12/2026 · Projeto Integrador — ADS Unifacisa · Equipe: Felipe Monteiro e Maurickson Xavier

> As capturas de tela usam **dados fictícios** do ambiente de demonstração, num celular de 360 px de largura. Nomes de clientes, telefones e valores são exemplos.

## Sumário

1. [Apresentação](#1-apresentação)
2. [Cliente: agendar um horário](#2-cliente-agendar-um-horário)
3. [Proprietária: gestão do estúdio](#3-proprietária-gestão-do-estúdio)
4. [Profissional: agenda e comissões](#4-profissional-agenda-e-comissões)
5. [Perguntas frequentes](#5-perguntas-frequentes)

## 1. Apresentação

A Agenda Online substitui a marcação manual pelo WhatsApp. A cliente escolhe sozinha o serviço, o dia e o horário. O sistema confirma o agendamento, envia um lembrete no dia anterior e impede dois atendimentos no mesmo horário para a mesma profissional. No fim do dia, mostra o caixa do estúdio e o repasse de cada profissional.

O sistema funciona no navegador do celular ou do computador, sem instalar nada. Há três perfis:

| Perfil | Como acessa | O que faz |
|---|---|---|
| **Cliente** | Pelo link do estúdio, sem login | Agenda um horário |
| **Proprietária** (administradora) | Área do estúdio, com e-mail e senha | Acompanha a agenda, registra os atendimentos, vê o financeiro e cadastra serviços e profissionais |
| **Profissional** | Área do estúdio, com e-mail e senha | Vê a própria agenda e o próprio repasse |

**Regras que valem para todos:**
- O estúdio atende de **segunda a sábado, das 08:30 às 19:00**. Domingos e feriados não aparecem para agendamento.
- De cada atendimento concluído e pago, **60% ficam com o estúdio e 40% vão para a profissional**.

## 2. Cliente: agendar um horário

### 2.1 Escolher serviço, dia e horário

<img src="img/01-cliente-inicio.png" width="240" alt="Tela inicial de agendamento, ainda sem serviço escolhido"> <img src="img/02-cliente-formulario.png" width="240" alt="Formulário de agendamento preenchido">

1. Abra o link do estúdio.
2. Em **Serviço**, escolha o que deseja. O preço aparece ao lado do nome.
3. Em **Profissional**, escolha quem vai atender ou deixe **Qualquer profissional**. Nesse caso, o sistema escolhe a primeira profissional livre no horário.
4. Toque no **dia**. Aparecem os próximos 14 dias, sem os domingos.
5. Toque num dos **Horários disponíveis**. Só aparecem horários livres de verdade: os ocupados, os intervalos das profissionais e os que passariam das 19:00 ficam de fora.
6. Preencha **Seu nome** e **Seu WhatsApp** com o DDD, por exemplo (83) 99999-0000. O número precisa ser brasileiro.
7. Marque a caixa de **autorização** para o uso do nome e do WhatsApp. Sem ela, a reserva não é feita (LGPD).
8. Toque em **Confirmar Reserva**.

> Se outra pessoa reservar o mesmo horário segundos antes, aparece o aviso **"Este horário acabou de ser reservado. Escolha outro."**, e a lista de horários é atualizada.

### 2.2 Confirmação

<img src="img/03-cliente-confirmacao.png" width="240" alt="Tela Tudo Certo com o resumo do agendamento">

A tela **Tudo Certo!** mostra o serviço, a profissional, a data e o horário de início e fim. Também mostra a mensagem de confirmação enviada para o WhatsApp informado. Toque em **Voltar ao Início** para fazer outro agendamento.

### 2.3 Mensagens no WhatsApp

| Quando | Mensagem (exemplo) |
|---|---|
| Logo após a reserva | "Olá, Joana Exemplo! Seu agendamento de Pé e Mão com Ana está confirmado para 11/12 às 09:00. Clara Gomes Studio" |
| 24 horas antes do horário | "Olá, Joana Exemplo! Lembrete: amanhã (11/12) às 09:00 você tem Pé e Mão com Ana no Clara Gomes Studio. Até lá!" |

Se o atendimento for cancelado, o lembrete não é enviado.

## 3. Proprietária: gestão do estúdio

### 3.1 Entrar no painel

<img src="img/04-login.png" width="240" alt="Tela de login da área do estúdio">

1. Na página de agendamento, toque em **Área do estúdio**, no rodapé, ou abra o endereço da área do estúdio.
2. Informe **e-mail** e **senha** e toque em **Entrar**.

Por segurança, depois de muitas tentativas erradas, o login fica bloqueado por alguns minutos. O acesso expira depois de 8 horas; aí é só entrar de novo.

**Barra inferior do painel:**
- **Agenda**: atendimentos do dia.
- **Financeiro**: balanço e relatórios.
- **Serviços**: catálogo e preços.
- **Profissionais**: equipe, serviços que cada uma faz e horários.
- **Conta**: seus dados, troca de senha e o botão **Sair**.

### 3.2 Agenda do dia

<img src="img/05-admin-agenda.png" width="240" alt="Agenda do dia com todos os profissionais"> <img src="img/07-admin-agenda-filtro.png" width="240" alt="Agenda filtrada pela profissional Ana, com horários ociosos">

- **Mudar o dia:** use as setas **‹** e **›** ou toque na data para escolher no calendário. Abaixo da data aparece o dia da semana por extenso.
- **Filtrar por profissional:** escolha o nome em **Profissional**. Em **Todos os profissionais**, aparece a agenda do estúdio inteiro.
- **Cartões de atendimento:** cada cartão mostra:
  - o horário e o nome da cliente;
  - o serviço com o valor;
  - a profissional;
  - o **status**: Pendente, Concluído/Pago, Faltou ou Cancelado.

  A cor da barra lateral identifica a profissional, e é a mesma em todas as telas.
- **Horário Bloqueado:** os intervalos das profissionais, como o almoço, aparecem como bloqueio e não recebem agendamentos.
- **Horários ociosos:** no fim da página, os períodos livres de cada profissional no dia, úteis para encaixes ou promoções.

### 3.3 Registrar o atendimento

<img src="img/06-admin-agenda-confirmar.png" width="300" alt="Confirmação antes de marcar o atendimento como Concluído/Pago">

Nos atendimentos pendentes, há três botões:

| Botão | Quando usar | O que acontece |
|---|---|---|
| **Concluir/Pago** | A cliente foi atendida e pagou | O valor entra no balanço do dia e na comissão da profissional |
| **Faltou** | A cliente não veio | O atendimento fica registrado como falta e não entra no balanço |
| **Cancelar** | O horário não vai mais acontecer | O horário volta a ficar livre e os lembretes pendentes são cancelados |

Ao tocar num botão, o sistema pergunta **"Marcar como …?"**. Toque em **Sim, confirmar** para gravar ou em **Voltar** para desistir.

**Atenção:** depois de concluído, cancelado ou marcado como falta, o atendimento **não pode mais ser alterado**.

### 3.4 Balanço do dia e relatórios

<img src="img/08-admin-financeiro.png" width="240" alt="Balanço do dia com caixa, repasses e relatórios">

Na aba **Financeiro**, escolha o dia como na Agenda.

- **Caixa (60%):** a parte do estúdio. Abaixo vêm o total recebido e o total de repasses.
- **Repasse / Comissões (40%):** quanto cada profissional recebe no dia e em quantos atendimentos.
- Só entram os atendimentos marcados como **Concluído/Pago**.
- **Relatórios:**
  - faturamento do dia;
  - serviços mais vendidos nos últimos 30 dias;
  - horários ociosos de cada profissional.

### 3.5 Serviços e preços

<img src="img/09-admin-servicos.png" width="240" alt="Lista de serviços cadastrados"> <img src="img/10-admin-servico-novo.png" width="240" alt="Formulário de novo serviço">

- **Novo serviço:** toque em **+ Novo serviço**, preencha **Nome**, **Categoria**, **Valor (R$)** e **Duração (min)** e toque em **Salvar**. A duração define quanto tempo da agenda o serviço ocupa.
- **Editar:** muda nome, categoria, valor ou duração. **Um reajuste de preço vale só para os próximos agendamentos.** Os já marcados mantêm o preço da data em que foram feitos.
- **Inativar:** o serviço some do agendamento online, mas continua no histórico. Para voltar a oferecê-lo, edite e marque **Ativo**.

### 3.6 Profissionais

<img src="img/11-admin-profissionais.png" width="240" alt="Lista de profissionais"> <img src="img/12-admin-profissional-novo.png" width="240" alt="Formulário de nova profissional">

Toque em **+ Nova profissional**, ou em **Editar** numa profissional já cadastrada, e preencha:

- **Nome** e **Função**, por exemplo Manicure.
- **Ordem:** quando a cliente escolhe "Qualquer profissional", o sistema tenta primeiro quem tem o **menor número**.
- **Ativa:** desmarcada, a profissional deixa de receber agendamentos.
- **Serviços que presta:** a profissional só aparece para os serviços marcados.
- **Horário de trabalho:** início, fim, intervalo (por exemplo, almoço) e os **dias de trabalho**. Todos os dias marcados usam o mesmo horário. O domingo é sempre fechado.

> O cadastro da profissional **não cria** o acesso dela ao painel (e-mail e senha). Veja as [perguntas frequentes](#5-perguntas-frequentes).

### 3.7 Minha conta e troca de senha

<img src="img/13-admin-conta.png" width="240" alt="Tela Minha conta com troca de senha">

Na aba **Conta**, você vê seu nome, e-mail e perfil. Para trocar a senha:

1. Informe a **Senha atual**.
2. Digite a **Nova senha**, com no mínimo 8 caracteres e diferente da atual, e repita em **Confirme a nova senha**.
3. Toque em **Alterar senha**. A mensagem **"Senha alterada com sucesso."** confirma a troca.

Use **Sair** ao terminar, principalmente em computadores compartilhados.

> **Recomendação:** troque a senha inicial recebida no primeiro acesso.

## 4. Profissional: agenda e comissões

<img src="img/14-profissional-agenda.png" width="240" alt="Agenda vista pela profissional Ana"> <img src="img/15-profissional-financeiro.png" width="240" alt="Repasse da profissional Ana">

A profissional entra pela mesma tela de login (seção 3.1), com o próprio e-mail e senha. A barra inferior tem três itens:

- **Agenda:** mostra **só os atendimentos dela**, com os bloqueios e os horários livres. O WhatsApp das clientes não aparece. Quem marca os atendimentos como concluídos, faltas ou cancelados é a proprietária.
- **Financeiro:** mostra **só o próprio repasse** do dia (40% dos atendimentos concluídos e pagos), sem o caixa do estúdio.
- **Conta:** troca de senha e **Sair**, como na seção 3.7.

## 5. Perguntas frequentes

**A cliente diz que não recebeu a confirmação ou o lembrete. O que fazer?**
- Confira se o WhatsApp foi digitado com o DDD certo.
- Se o envio falhar, o sistema tenta de novo automaticamente, com intervalos cada vez maiores. Depois de 5 tentativas, desiste e registra a falha.
- Na versão de demonstração (avaliação), as mensagens são **simuladas**: ficam registradas no sistema, mas não chegam a nenhum celular.

**Como remarcar um horário?**
Ainda não há remarcação direta.
1. Cancele o atendimento na Agenda (seção 3.3). Isso libera o horário.
2. Faça um novo agendamento pelo link, pela própria cliente ou pelo estúdio em nome dela.

**Como a cliente cancela?**
Pelo link, não é possível cancelar. A cliente avisa o estúdio, e a proprietária usa **Cancelar** na Agenda.

**A cliente respondeu ao lembrete. O sistema entende a resposta?**
Não. Hoje o sistema só **envia** mensagens; as respostas não alteram o agendamento. Se a cliente avisar que não vai, a proprietária precisa cancelar na Agenda.

**Por que um horário não aparece para a cliente?**
Pode ser que:
- o horário já esteja ocupado;
- caia no intervalo da profissional;
- seja domingo ou feriado;
- a profissional escolhida não faça aquele serviço;
- a duração do serviço passe das 19:00.

**Como fechar o estúdio num feriado ou bloquear um horário específico?**
- Os feriados nacionais de 2026 já vêm cadastrados.
- O intervalo de cada profissional é configurado no cadastro dela (seção 3.6).
- Ainda **não há tela** para cadastrar feriados locais ou bloquear um horário avulso, como uma consulta médica. Peça à equipe técnica, que segue o procedimento do `README.md`.

**Como dar acesso ao painel para uma nova profissional?**
O cadastro na tela **Profissionais** faz ela aparecer para agendamento, mas não cria o login. O usuário e a senha de acesso precisam ser criados pela equipe técnica.

**Esqueci minha senha.**
Não há recuperação automática por e-mail. Procure a equipe técnica para redefinir a senha. Depois, troque-a na tela **Conta**.

**Dá para mudar a divisão 60/40?**
O percentual é configurável, mas pela equipe técnica, não pelo painel. Atendimentos já registrados mantêm a comissão calculada na época.
