# CP302 — Enxugar firestore.rules · parte 6b: ações da Stokki (caminho antigo) pelo servidor

Pedido (Chris): "Ok, pode continuar" / "continue".

## Mudança
- `functions-get/postagens-stokki-cp302.mjs` (novo) e o roteamento no `index.mjs`: `postagem_acao_stokki_cp302`. É a transação de `salvarAcaoStokkiI30`, usada só quando a programação nova está desligada. As conferências são as mesmas:
  - assinatura da postagem igual à que foi aberta;
  - vídeo aprovado e vinculado, e identidade V118;
  - cadastro operacional da Stokki para agendar, restaurar, desfazer, adicionar ou definir redes;
  - item exato do calendário e ocupação do vídeo quando a conclusão muda.
  A regra da ação é `alterar` do módulo da Stokki, com cópia idêntica à da tela.
- `postagens-publicacao-cp298.mjs`: `clientePermiteReagendarR5` passa a ser exportado (reuso, sem mudança de regra).
- `escritorio.html`: `salvarAcaoStokkiI30` chama o servidor. O recibo continua igual.

## Resultado do levantamento
Nenhuma função da tela grava mais `postagens` direto: a varredura de `escritorio.html` e dos módulos dá vazio. Próxima etapa: parte 7, fechar a regra de gravação de `postagens` e publicar as rules.

## Prova
- J161 (nova): 6/6 com a gravação de `postagens` fechada no emulador. Com o servidor do main: 4/6 (vermelho).
- Vizinhas J25, J61b, J157, J161 com as regras normais: 30/30.
