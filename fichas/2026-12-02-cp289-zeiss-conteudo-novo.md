# CP289 — ZEISS aceita conteúdo novo em mês liberado, com a empresa escolhida

Pedido original (Chris, 02/12): "Faça do jeito mais completo que não vá dar problemas e nunca mais volte essa trava".
Unidade: 1 de 1 (complementa a CP288) · Tipo: ajuste

## Sintoma
- A ZEISS é o único cliente com as 4 empresas do Otávio: Ótica Hauer, Ótica São José, Clínica dos Olhos Hauer e Clínica São José.
- O "conteúdo novo" (peça adicional CP142) ficava escondido e recusado para ela: "A peça adicional ainda não separa o conteúdo por empresa".
- Com dezembro zerado (CP288), não haveria como remontar o mês pela tela.

## Mudança
- `functions-get/adicao-interna-cp142.mjs`:
  - o conteúdo novo aceita o campo opcional `empresaOtavio`, que precisa ser vazio (Geral) ou uma das 4 empresas;
  - o rascunho nasce com o campo para a ZEISS;
  - ao liberar, a empresa vai para o item; se for Geral, o item fica sem o campo, como os anteriores.
- `functions-get/ajustes-internos-cp123.mjs`:
  - sai a trava `!empresasCp101.ativo` (DTO e início);
  - sai a mensagem antiga;
  - ao salvar, a peça conserva o campo de empresa com que nasceu.
- `gs-ajustes-internos-cp123.mjs`: seletor "Empresa deste conteúdo (Óticas do Otávio)", com Geral e as 4 empresas, e exibição pelo nome.
- `?v=` encadeado: `gs-ajustes-internos-cp123.mjs` → `gs-editor-calendario-central-i172.mjs` → `escritorio.html`.

## O que NÃO muda
- Os clientes sem empresas não recebem o campo (provado com a Hitech).
- Corrigir, substituir e retirar continuam iguais.

## Prova
- J151 (nova):
  - main: vermelho ("A inclusão exige a continuidade publicada…");
  - com a mudança: 7/7.
- Vizinhas J06, J55, J56, J30, J60, J60b, J60c, J60d, J60h, J62, J84, J143 e J151: 89/89.
- Celular J06, J60, J60c e J151: 66/66.

## Ramos
- Papéis: Chris ✅ (tela e servidor), Amanda ✅ (aprova e libera), cliente (cópia) ✅.
- Outros clientes ✅.

## Publicação
Functions e site, com ok nominal do Chris (02/12: "do jeito mais completo").

## No ar (02/12/2026)
- PR #278 com merge e Functions publicadas; o site no ar é igual ao main.
- No ar, perfil Chris, Zeiss dez: o botão "+ Adicionar conteúdo interno a este mês" aparece e o aviso das empresas sumiu.
- CI: a J17 caía porque a J151 montava a Hitech 2027-11, que a J124 usa. Movi a J150 e a J151 para meses de 2028 (combinação 23/23; CI verde).

## Corrigido pela CP291 (03/12/2026)
- O campo "Empresa" contrariava a regra do Chris de 10/11: conteúdo de cada ótica ou clínica vai no próprio cliente, e a I144 está aposentada.
- A CP291 tira o campo. A ZEISS continua aceitando conteúdo novo, agora sem etiqueta de empresa.
