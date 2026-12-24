# Regras de negócio — EHS Admin

> Painel administrativo da plataforma. Regras de autenticação e de plataforma:
> `D:/Projetos/ehs_microservices/regras-negocio.md`.

## Marca

- Nome exibido: **Admin**, com descritivo "Admin — Painel da EHS Solutions" no título/PWA.
- O selo "Desenvolvido por EHS Solutions" acompanha a landing `/app/`, que apresenta os
  produtos sob a marca EHS.

## Acesso

- Só entra no painel quem tem role `ADMIN`; o login usa `app: ADMIN`.
- O middleware do front checa apenas autenticação — a autorização é aplicada no backend
  (`@OnlyAdmin`). Nunca confiar no front para barrar ações.
- 401 limpa a sessão e volta ao login; 403 mostra "sem permissão" e mantém a sessão.
  Exceção: o 401 do `POST /auth/login` (senha incorreta ou conta Google não vinculada) é
  credencial inválida — a mensagem do backend fica visível no formulário e a sessão não
  é tratada como expirada.
- O painel não tem cadastro público de usuário. A conta `ADMIN` é seedada com CPF (em
  produção, preenchido manualmente).
- Login com Google só funciona para conta que já tem o Google vinculado (pelo `sub` do
  Google); não cria conta e não valida pelo e-mail. Sem vínculo, o backend responde 401
  `Conta Google não vinculada. Entre com e-mail e senha e vincule o Google no seu perfil.`
  e o login exibe essa orientação; token Google inválido → 400.

## Usuários

- O admin pode: listar/buscar/filtrar/ordenar/paginar, exportar CSV, abrir o detalhe,
  editar `username`, `email` e roles, liberar uso, bloquear e reenviar confirmação.
- O detalhe do usuário exibe o CPF retornado por `GET /users/{id}` (somente leitura);
  contas legadas podem não ter CPF (`cpf` nulo). A lista/tabela não exibe CPF.
- Editar roles é substituição completa (`PUT /users/{id}`); para adicionar sem remover
  existe `POST /users/{id}/roles`. Role `ADMIN` não pode ser concedida nem removida.
  Toda mudança de role invalida as sessões do usuário.
- "Liberar uso" só faz sentido para `WAITING_CONFIRMATION`/`BLOCKED` → `OK`.
- "Bloquear" (`OK` → `BLOCKED`) derruba as sessões. Não existe desbloqueio instantâneo
  diferente de "Liberar uso".
- Reenvio de confirmação: somente para `WAITING_CONFIRMATION` e com cooldown de 60 s no
  backend (o botão pode ser clicado antes; o erro vem da API).
- A conta não é apagada de fato: exclusão é soft delete e não há exclusão de usuário
  pela UI hoje.
- O admin **não** altera senha de ninguém pela UI; o usuário usa o reset por e-mail.

## Empresas

- Listar/buscar/ordenar/paginar, exportar CSV, renomear e excluir.
- Excluir empresa exclui em cascata (soft delete) todos os usuários vinculados —
  ação destrutiva, sempre com confirmação.

## Sessões

- "Encerrar todas as sessões" (`POST /auth/logout-all`) vale para o próprio usuário
  logado e incrementa o `tokenVersion`.

## Perfil

- Mostra nome/e-mail editáveis, CPF do próprio usuário (somente leitura, quando
  disponível), troca de senha, Conta Google e sessões.
- Seção **Conta Google**: mostra "vinculada" com o `googleEmail` ou "não vinculada";
  permite **Vincular Google** (Google Identity → `POST /users/auth/google/link`) e
  **Desvincular** com confirmação (`DELETE /users/auth/google/unlink`). Erros e sucessos
  do backend são exibidos (inclusive 409 de conta sem senha local ao desvincular:
  "Defina uma senha antes de desvincular o Google..."); o estado é atualizado via
  `GET /users/auth/me`. O botão de vincular fica desabilitado se o client ID do Google
  não estiver configurado no build.

## E-mails

- A tela de fila mostra mensagens pendentes, consumidores, enviados, erros e o último
  erro, com atualização automática a cada 10 s.
- Abaixo dos cards, o histórico lista os e-mails registrados (`GET /admin/emails`) com
  data, destinatário, assunto e status, paginado e sempre do mais recente para o mais
  antigo.
- Os endpoints são ADMIN-only e também bloqueados por role na rota do gateway.

## Pagamentos e assinaturas

- A aba **Pagamentos e assinaturas** (`/pagamentos`) consome os endpoints ADMIN do
  `payments` via gateway (`/payments/admin/subscriptions*`); o token ADMIN do painel
  acessa o gateway, que bloqueia `/payments/admin/**` para não-ADMIN, e o serviço
  revalida a role. Não há dado de cartão no painel.
- Lista paginada de assinaturas (padrão 20 por página; opções 20/50/100), ordenada por
  criação desc, com filtros por usuário (`userId` UUID), status efetivo
  (`PENDING`/`TRIALING`/`ACTIVE`/`GRACE`/`CANCELED`), plano (`FINANCES`/`BUDGETS`/`ALL`)
  e ciclo (`MONTHLY`/`QUARTERLY`/`YEARLY`) enviados como query params; mudar filtro
  volta à página 0. O detalhe do usuário tem atalho que abre `/pagamentos?userId=<id>`
  já filtrado. A lista é re-buscada após cancelar/ressincronizar para respeitar filtros
  e paginação.
- Colunas mostram usuário (username/e-mail ou `userId`, com link para o detalhe),
  plano, ciclo, status (destaque para `GRACE` e cancelamento agendado), período atual,
  carência (`graceUntil`), trial (`trialEnd`) e datas de criação/atualização. Os itens
  ADMIN não trazem preço; nenhum valor fixo é exibido na tabela.
- Ações ficam no modal de detalhes/gerenciamento da assinatura, todas com confirmação
  antes de executar:
  - **Cancelar** (`POST .../cancel`): escolha explícita entre **ao fim do período**
    (`atPeriodEnd: true` — mantém o acesso até `currentPeriodEnd`; em `PENDING` sem
    vínculo, cancela o checkout localmente) e **imediatamente** (`atPeriodEnd: false` —
    cancela no Stripe e localmente, sem reembolso automático). O botão fica desabilitado
    quando o status efetivo já é `CANCELED` e, fora `PENDING`, quando não há
    `stripeSubscriptionId` (tooltip explica o 409 "Assinatura sem vínculo com o Stripe");
    em `PENDING` sem vínculo o cancelamento local continua disponível.
  - **Reembolsar última cobrança** (`POST .../refund`, sem corpo): confirmação
    irreversível; ao concluir, exibe o resumo (`amountCents` formatado em pt-BR na moeda
    retornada, `currency`, `status`, `refundId`, além de `chargeId`/`paymentIntentId`).
    O status local não muda com o reembolso: o modal **não** dispara resync automático;
    oferece o botão **Ressincronizar com Stripe** para atualizar a assinatura.
  - **Ressincronizar com Stripe** (`POST .../resync`, sem corpo): confirmação, re-busca
    o estado canônico no Stripe e atualiza a linha/lista com a resposta; também é
    oferecido no resumo do reembolso.
  - Reembolso e resync ficam desabilitados com tooltip quando não há
    `stripeSubscriptionId` (o backend responderia 409). Independentemente disso, todos
    os erros retornados pelo backend são exibidos pelo campo `message` (prioridade),
    com fallback amigável; 404/409/502/503 (inclusive ausência de chaves Stripe → 503)
    aparecem no modal sem quebrar a tela. Sucesso atualiza a linha/lista e mostra
    feedback no modal.
- Rótulos pt-BR: planos Finanças/Orçamentos/Tudo; ciclos Mensal/Trimestral/Anual;
  status Pendente/Em teste/Ativa/Em carência/Cancelada.

## Privacidade e exclusão de dados (LGPD)

- A política de privacidade (`infra/account/privacidade`, repo dos microservices, §6–7)
  promete excluir a conta e o conteúdo associado mediante solicitação por e-mail.
- Exclusão é por solicitação, não por botão: **o painel não tem (e não deve ter) ação de
  exclusão**; a solicitação entra pelo e-mail de suporte (assunto "Exclusão de conta", a
  partir do endereço cadastrado) e o operador executa `scripts/purge-user/purge.sh`
  (dry-run, backup por banco, log de auditoria).
- Só criar formulário no painel se o produto pedir — ele apenas registra/envia a
  solicitação, nunca apaga nada.
- Operação e decisões pendentes do procedimento: TODO dos microservices.

## Dashboard

- Mostra totais de usuários/empresas, aguardando confirmação, sem empresa, status,
  recentes e série temporal (7/30/90 dias; diário/semanal/mensal) para os cadastros.

## O que o painel não faz

- Não gerencia dados de negócio dos produtos (orçamentos, finanças, treinos): cada app
  tem o próprio escopo e isolamento por usuário.
