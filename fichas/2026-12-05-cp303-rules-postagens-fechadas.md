# CP303 — Enxugar firestore.rules · parte 7: fechar a gravação de `postagens` pela tela

Pedido (Chris, 05/12): "Pode seguir com a opção 1" (ok nominal para mexer no `firestore.rules`).

## Mudança
- `firestore.rules`, `match/postagens/{AE}`: `allow create` e `allow update` passam a `if false`. A leitura (get/list) fica igual.
  Desde as partes 1 a 6b (CP294 a CP302), toda gravação de `postagens` vem do servidor (Admin SDK, que não passa pelas rules). A varredura da tela e dos módulos não encontra mais nenhuma gravação direta.
- Saem 13 funções que ficaram sem uso: K27, K39, K40, XL, XO, dF, dJ, equipePostCp183, g170Texto, gb, qP, qS, updatePostCp183.
- Ficam dH, dI e as funções de papéis, que o `scripts/papeis-cp225.mjs` confere.
- Tamanho: 121.177 → 116.559 bytes.

## Medição (05/12, só `:test`, sem publicar)
- A regra mínima compila em 1 s.
- O arquivo atual passa em 2 de 6 tentativas.
- Fechado e podado, passou em 3 de 6.
- O peso está espalhado pelas 87 coleções. Esta parte deixa o banco mais seguro, mas não resolve o 503 sozinha.
- A publicação insistente (CP295, até 4h30) segue sendo o que garante a publicação.

## Prova
- Partes 1 a 6b: cada jornada nova passou com a gravação de `postagens` fechada no emulador.
- Esta PR: a bateria inteira do CI roda com estas rules. A checagem "nenhuma escrita negada pelas rules" precisa ficar verde.
- `node scripts/papeis-cp225.mjs` verde.

## Rollback
`git revert` do merge: o workflow republica as rules anteriores.
