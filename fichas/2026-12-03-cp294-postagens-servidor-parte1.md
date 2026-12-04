# CP294 — Enxugar firestore.rules · parte 1 de 6: "pular a legenda" pelo servidor

Pedido (Chris, 03/12): "Pode começar" (o projeto de enxugar as regras do banco, depois do diagnóstico).

## Por que
- O `firestore.rules` estoura o prazo de compilação do Google, e a publicação cai em 503.
- Medição pelo `:test`: o peso está na regra de GRAVAÇÃO de `postagens`. Com ela fechada, o arquivo compila em ~2,5 s; hoje varia de 4,4 s a 503.
- Cerca de 14 fluxos da tela gravam `postagens`. Plano em 6 partes: mover os fluxos para o servidor e, no fim, fechar a regra de gravação.

## Mudança (parte 1)
- `functions-get/postagens-pular-legenda-cp294.mjs` (novo) e o roteamento no `index.mjs`: ações `postagem_pular_legenda_{pedir,aprovar,recusar}_cp294`.
  - Mesmas conferências e mesmos campos da transação que estava na tela: vídeo aprovado, identidade canônica V118, postagem aguardando legenda e idempotência.
  - Pedir: Júlia ou Chris. Aprovar e recusar: Amanda ou Chris.
- `escritorio.html`: `pedirPularLegenda`, `aprovarPularLegenda` e `recusarPularLegenda` chamam `chamarServicoI165`. Histórico, baixa da demanda de legenda, demanda de agendamento, toast e redesenho continuam iguais.
- A regra de `postagens` ainda NÃO muda; só fecha na parte 6.

## Prova
- J154 (nova): 7/7.
- Com a regra de gravação de `postagens` fechada no emulador:
  - a mudança deu 7/7;
  - o main deu vermelho (o banco nega 4 gravações da tela).
- Vizinhas J61, J61b, J66, J117, J133 e J154: 40/40.

## Publicação
Functions + site, com ok do Chris (03/12).
