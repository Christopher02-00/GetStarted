# CP299 — Enxugar firestore.rules · parte 5: salvar legenda pelo servidor

Pedido (Chris, 03/12): "Pode seguir" (continuar levando para o servidor os fluxos que gravam `postagens`).

## Mudança
- `functions-get/postagens-legenda-cp299.mjs` (novo) e o roteamento no `index.mjs`: `postagem_salvar_legenda_cp299`. Mesmas conferências da transação que existia em `salvarLegenda`: quem legenda (lista de `papeis-funcoes.json`, agora conferida também pelo `scripts/papeis-cp225.mjs`), referência I78 inalterada, identidade canônica V118 (inclusive vídeo manual confirmado), vídeo aprovado pelo cliente, origem escolhida no calendário (item único e ativo no mês), sem regredir etapa e idempotente. O texto é validado no servidor (`exigirLegendaI79`; Stokki com `prepararLegendas`), com cópias idênticas às da tela.
- `escritorio.html`:
  - `salvarLegenda` chama o servidor. A conferência da assinatura da linha do calendário ("o calendário mudou depois que você trouxe a legenda") fica na tela, logo antes da chamada. Recibo, baixa de demanda, fila da Cecília e mensagens ficam iguais.
  - `enviarProva`: o atalho antigo de legenda (inalcançável, porque a demanda de legenda já abre a fila antes) passa a abrir a fila também, sem gravar.

## Levantamento completo
Varredura de todas as gravações diretas em `postagens` na tela e nos módulos. Ainda restam, para as próximas partes:
- `salvarReferenciaLegendasI78` (ligar ao calendário pela fila) e `salvarReparoLegendaI79` (corrigir legenda): parte 5b;
- `confirmarAprovacaoClienteCore`: parte 6;
- `salvarAcaoStokkiI30` (só com a programação nova desligada): parte 6b.
Os módulos `gs-*.mjs` e o portal só leem `postagens`.

## Prova
- J158 (nova): 7/7 com a gravação de `postagens` fechada no emulador; com o servidor do main, 5/7 (vermelho).
- Vizinhas J04, J25, J32, J33, J61, J61b, J66, J158 com as regras normais: 50/50.
- `node scripts/papeis-cp225.mjs`: papéis iguais na tela, nas rules e no servidor.

## Publicação
Functions + site, com ok do Chris ("Pode seguir").
