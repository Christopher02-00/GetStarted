# CP301 — Enxugar firestore.rules · parte 6: aprovação do cliente pelo servidor

Pedido (Chris): "Pode seguir" / "Pode fazer" / "Ok, pode continuar".

## Mudança
- `functions-get/postagens-aprovacao-cliente-cp301.mjs` (novo) + roteador: `video_cliente_aprovou_cp301`, com a mesma lógica de `confirmarAprovacaoClienteCore`:
  - entrega direta, tráfego, trabalho externo e só edição finalizam o vídeo;
  - uma postagem canônica que já existe é sincronizada ou reativada (legado confirmado, retomada depois de correção ou desfazer);
  - sem postagem, nasce a determinística.
- Quem confirma: Chris ou Amanda (o próprio nome), ou o sistema nas rotinas conferidas (automática, tácita, conciliação V118).
- `escritorio.html`: a função chama o servidor. Histórico, fila da Cecília, recibo e o pedido de confirmação de legado ficam iguais.

## Prova
- J160 (nova): com a gravação de `postagens` fechada, J160 + J04 + J40 passam 16/16. Com o servidor do main, a J160 fica em 4/7 (vermelho).
- Vizinhas com as regras normais: 61/61.
- Com a gravação fechada, a J116 e a J25 (Stokki por plataforma) ainda falham: é a parte 6b (`salvarAcaoStokkiI30` e caminhos da Stokki), que fica para depois.
