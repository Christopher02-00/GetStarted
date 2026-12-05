# CP298 — Enxugar firestore.rules · parte 4 de 7: fora do calendário e confirmação de publicação pelo servidor

Pedido (Chris, 03/12): "Pode seguir" (continuar levando para o servidor os fluxos que gravam `postagens`).

## Mudança
- `functions-get/postagens-publicacao-cp298.mjs` (novo) e o roteamento no `index.mjs`:
  - `postagem_fora_calendario_cp298` (antes a transação de `liberarVideoForaCalendarioV138`): Amanda, ou Chris quando a Amanda está ausente hoje. Cria a postagem determinística `video_<id>` aguardando legenda e deixa o vídeo aprovado apontando para ela, com o retrato do vínculo anterior. Mesma classificação V138, cliente operacional (R4) e bloqueio de entrega direta, tráfego, trabalho externo e só edição.
  - `postagem_confirmacao_publicacao_cp298` (antes a transação de `resolverConfirmacaoPublicacaoR5`, usada quando a programação nova está desligada): Cecília ou Chris. Confirmar, regularizar, arquivar ou devolver, com postagem, vídeo, item do calendário e demanda na mesma transação, recibo `resolucaoPublicacaoR5` e repetição idempotente.
  - As funções puras do servidor (`prepararItemCalendarioConfirmacaoR5`, `confirmarIdentidadeCalendarioVideoPostagemV118`, ciclo V135, `fonteFisicaClienteR4`) foram conferidas texto a texto contra as da tela: iguais.
- `escritorio.html`: as duas funções chamam `chamarServicoI165`. A conferência do recibo, o histórico e as mensagens ficam iguais.

## O que não muda
Com a programação nova ligada, a confirmação de publicação continua pela conferência I165 (o caminho antigo segue bloqueado na tela).

## Prova
- J157 (nova): 7/7 com a gravação de `postagens` fechada no emulador; com o servidor do main, 5/7 (vermelho).
- Vizinhas J25, J33, J39, J43, J156, J157: 30/30.

## Publicação
Functions + site, com ok do Chris ("Pode seguir").
