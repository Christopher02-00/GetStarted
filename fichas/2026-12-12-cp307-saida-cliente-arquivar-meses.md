# CP307 — Saída do cliente: meses depois da saída arquivados automaticamente

Pedido original (Chris, 12/12): "PEDIDO · Site Get · arquivar janeiro/2027 de clientes que saíram" (ficha `claude/fichas/2026-12-12-saida-clientes-arquivar-janeiro-liberado.md`, que fica no PC), "1 sim" (fechar os pedidos antigos dos ex-clientes), dezembro "Fechar só os pedidos" e saída "Automático".
Unidade: 1 de 1 · Tipo: erro + caminho novo no servidor (Functions)

## Caso real (leitura de produção pelo vigia, só leitura, 12/12)
- Fedalto (saída 31/12/2026) e Juliane (saída 30/12/2026): 2027-01 `liberado`.
- Divina, Ótica Hauer e Zeiss: saída em 12/2026 e nada depois de dezembro para arquivar (a Divina 2027-01 já estava arquivada pelo CP304).
- Todos os pedidos de 12/2026 e os 2 da Fedalto em 2027-01 estão `aprovada`/`aprovado` e publicados ao cliente (versão e hash iguais ao retrato liberado). São histórico concluído: não há pedido aberto para cancelar. Cancelar um pedido entregue seria errado, por isso a volta pula esses.
- A simulação nos dados reais muda só: Fedalto 2027-01 e Juliane 2027-01 → arquivado; 0 pedidos. Nenhum outro cliente é afetado.

## Causa-raiz
Registrar a saída tira o cliente da carteira (regra V127: meses a partir do mês da saída), mas nada arquivava os meses já liberados depois da saída. Os pedidos do cliente abertos nesses meses ficavam sem saída, porque o editor e o cancelamento CP143 recusam quem saiu da carteira.

## Mudança
- `functions-get/saida-cliente-cp307.mjs` (novo): `executarSaidasCp307`, chamado na volta operacional (tick).
  - Para cada cliente com saída datada (mesma fusão de `clientes_config` da carteira canônica; saída cancelada, em conflito ou ilegível não move nada):
    - meses depois do mês da saída → `arquivado` (arquivadoPor, arquivadoEm, arquivamentoManual, motivo "Saída do cliente em DD/MM/AAAA", marca anterior em `saidaCp307.anterior`);
    - pedidos abertos a partir do mês da saída → encerrados no formato do CP143 (a mesma `cancelamentoCp143`, com `saidaCp307: true`, na demanda, na revisão, no calendário e no aviso). Pedido já publicado não muda.
  - Idempotente; `somenteLer` simula.
- `functions-get/index.mjs`: a volta (`rodarTickI165`) chama o CP307 com try/catch próprio.
- `.github/scripts/vigia-liberacao.mjs`: o relatório diário ganha "Saída de clientes (CP307)", com o que a próxima volta faria (simulação só leitura).

## O que NÃO muda
O mês da saída (dezembro) e os itens ficam intactos, nada é apagado e as rules não mudam. "Reabrir por 30 dias" (`reabrirCalendarioArquivado`) continua desfazendo depois de registrada a reativação.

## Prova
- **J163** (nova): 8/8.
  - simulação sem gravar;
  - janeiro arquivado com as marcas, dezembro e itens intactos;
  - pedidos abertos encerrados nos 4 lugares e o publicado intacto;
  - segunda volta sem mudanças e vigia sem vermelho;
  - cliente sem saída intacto;
  - reativação: o mês segue reabrível.
- **Contraprova:** no `main`, o módulo não existe e a J163 falha.
- **Simulação de produção** no vigia (branch): Fedalto 2027-01 e Juliane 2027-01; 0 pedidos.

## Publicação
Functions: só com o ok nominal do Chris. Depois da publicação, a primeira volta (até 30 min) aplica. Conferir em seguida pelo vigia, que deve mostrar "nada pendente" no CP307, e pelo status dos dois meses.

## Risco residual
- Cliente com data de saída errada teria os meses seguintes arquivados. Isso aparece antes no vigia diário (CP307) e se desfaz com "Reabrir por 30 dias".
- Os 2 pedidos de janeiro da Fedalto são histórico. Se ainda aparecerem em alguma lista depois do arquivamento, é leitura de tela, e não pedido aberto.
