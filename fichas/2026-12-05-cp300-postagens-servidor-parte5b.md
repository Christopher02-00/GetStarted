# CP300 — Enxugar firestore.rules · parte 5b: ligar ao calendário e corrigir legenda pelo servidor

Pedido (Chris, 03/12 e 05/12): "Pode seguir" / "Pode fazer".

## Mudança
- `functions-get/postagens-conferencia-legendas-cp300.mjs` (novo) e o roteamento no `index.mjs`:
  - `postagem_referencia_legenda_cp300` (antes a transação de `salvarReferenciaLegendasI78`): liga ou desliga, pela conferência da fila, o conteúdo do calendário. Mesma postagem aberta (assinatura idêntica à da tela), etapa editável, sem item nativo, mesmo cliente canônico, item único e ativo no mês. Grava a referência, o recibo da operação e o histórico.
  - `postagem_reparo_legenda_cp300` (antes a transação de `salvarReparoLegendaI79`): corrige a legenda pendente ou revisa a legenda já na fila da Cecília. Mesmas regras de texto (`prepararReparoI79`, `exigirLegendaI79`), mesmos casos da Stokki por plataforma (`alterar`, revisão por commit), recibo e histórico.
- `escritorio.html`: as duas funções chamam o servidor. A conferência das linhas do calendário (assinatura da linha e origem do texto) fica na tela, logo antes da chamada.

## Prova
- J159 (nova): ligar ao calendário pela fila (Chris), revisar legenda (Amanda) e recusa da Helo.
  - Com a gravação de `postagens` fechada no emulador, J159 + J66 + J59 passam 13/13.
  - Com o servidor do main, a J159 fica em 4/6 (vermelho).
- Vizinhas J25, J32, J59, J61, J61b, J66, J158, J159 com as regras normais: 41/41.
- Na J159, o clique de "Confirmar legenda da postagem" é feito direto no botão: o clique por coordenada caía em outra camada da tela, também no main. O botão e o caminho são os mesmos da pessoa.

## Publicação
Functions + site, com ok do Chris.
