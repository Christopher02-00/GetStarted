# CP325 — Post avulso (arte, carrossel, story) grava pelo servidor

Pedido (Amanda, demanda de 08/12; Chris, 14/12): a Amanda não consegue subir arte para a Cecília. Em Legendas e Postagens › 2 · Agendar › "Post que não está no sistema" › «+ Adicionar» › «✔ Criar post», o site responde "Missing or insufficient permissions" e nenhum documento é criado.

Unidade 1 de 1.

## Regra nº 1
- Catálogo: E02 (o caminho novo abriu e o antigo ficou: a CP303 fechou a gravação de `postagens` pelo navegador, mas o post avulso continuou gravando direto) e E04 (a linha do tempo falha em silêncio).
- Ponta a ponta: quem grava é `salvarPostAvulso` (Chris, Amanda e Cecília veem o formulário). Quem lê é a fila de legendas do Chris (`aguardando_legenda`), a fila da Cecília (`aguardando_agendamento`), o calendário da postagem, o Portal (só depois de agendado) e os vigias. As rules ficam como estão (create/update de `postagens` = false desde a CP303).
- Todos os clientes: a falha vale para qualquer cliente e qualquer papel, desde 05/12. Nada foi gravado nesse período, então não há dado antigo a corrigir.
- Não volta: J172 cria o post avulso pelo clique, como Amanda e como Chris, com as rules reais. Vermelha no código antigo e verde no novo.
- Saída pelo site: o próprio «✔ Criar post» volta a funcionar. Se o servidor recusar, a tela mostra o motivo e o formulário continua preenchido.

## Caso real
Reproduzido em 14/12, no perfil da Amanda (Operar perfil da equipe), com os clientes get-started e cookiery: "Arte", título, link, sem legenda e sem data → `addDoc(collection(db,'postagens'))` → permission-denied. A Amanda relata o mesmo no login dela.

## Causa
A CP294 a CP302 levaram ao servidor toda gravação de `postagens`, e a CP303 (05/12) fechou o create/update nas rules. O post avulso (`salvarPostAvulso`, `escritorio.html`) ficou de fora e ainda grava com `addDoc`. Sem jornada nesse botão, nada acusou.

## Mudança
- `functions-get/postagens-avulsa-cp325.mjs` (novo), ação `postagem_avulsa_criar_cp325`, roteada na `programacaoIndependenteGetI165` (função que já existe):
  - Chris, Amanda e Cecília;
  - cliente canônico e ativo (`clienteTxI165`);
  - os mesmos campos e status de antes: Amanda, Cecília ou sem legenda utilizável → `aguardando_legenda`; só o Chris, com legenda utilizável → `aguardando_agendamento`. Nunca nasce `agendado`. A trava de 04/08 fica igual;
  - id determinístico pela operação da tela (clique repetido não cria dois);
  - a linha do tempo vai junto, na mesma gravação.
- `escritorio.html`: `salvarPostAvulso` chama o servidor no lugar do `addDoc` + `registrarHistorico`. O agendamento do Chris com data continua igual, depois da criação.

## O que não muda
Rules, filas, status e o formulário.

## Visto de passagem (anotado)
Outras 5 chamadas de `registrarHistorico('postagens', …)` gravam a linha do tempo direto pelo navegador e falham em silêncio desde a CP303. O histórico não é gravado; o resto da ação funciona.

## Prova
- J172: Amanda cria Arte sem legenda → `aguardando_legenda`, com a linha do tempo, e aparece na fila de legendas do Chris. Chris cria com legenda → `aguardando_agendamento`. Clique repetido não duplica.
- Contraprova: código antigo vermelho (permission-denied).

## Publicação
Site + Functions. A publicação das Functions espera o ok nominal do Chris.

## Riscos
Nenhuma regra muda. Uma leitura e uma gravação por clique.
