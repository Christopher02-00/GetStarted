# cp276-ajuste-mes-antigo — mês anterior ao processo atual não fica preso "em ajuste"
Pedido original (literal): "Três ciclos aparecem como 'em ajuste' e a leitura (ajuste_calendario_ler_cp112) devolve o erro 'Inclua a preparação deste cliente/mês antes da criação': 2026-07__hitech, 2026-09__stokki, 2026-08__zeiss. São meses antigos, sem pedido real aberto. Quero: entender por que ficaram presos e encerrar esses 3 do jeito certo (sem apagar histórico). E o site não deixar mais um ciclo ficar preso assim. Antes de mexer em dado de produção, me mostre a lista do que vai mudar." (Chris, 29/11/2026)
Unidade: U1 de 2 · Tipo: erro (dado preso + caminho sem saída)

## Caso real (exportação só-leitura de 29/11, run 46337074674)
| Ciclo | Marca do mês (`calendarios/<cli>.aprovacaoMeses[mês]`) | Pedidos do mês em `pedidosAjusteClienteI71` | Demandas/avisos |
|---|---|---|---|
| 2026-07__hitech | `ajuste_interno` · por Amanda · 06/08 · "Apagar está de julho" · sem `liberadoEmAnterior` | nenhum | nenhum |
| 2026-08__zeiss | `ajuste_interno` · por Cliente · 08/09 · `liberadoEmAnterior` 28/08 (Amanda) | nenhum (pedido anterior ao registro por operação) | nenhum |
| 2026-09__stokki | `ajuste_interno` · por Cliente · 21/09 · `origemAjuste: recuperacao_pedido_anterior_v113` · `liberadoEmAnterior` 03/09 | 3 (02/09, 21/09, 21/09), sem `cancelamentoCp143`, sem `demandaId` | nenhum |
Nenhum dos 3 tem `planejamento_social_i155/<ciclo>` nem `continuidade_calendarios_i164/<ciclo>`.

## Causa-raiz
`functions-get/editorial-calendarios-i172.mjs` `fontesTx`: sem `origemEditorial` de continuidade, exige a preparação do processo novo (`planejamento_social_i155`, `incluido`). Mês de antes do processo novo (jul–set/2026) não tem preparação nem continuidade → todo leitor do editor/ajuste (`ajuste_calendario_ler_cp112`, `central_editor_ler`) recusa para sempre. Quatro escritores marcam `ajuste_interno` sem conferir se o mês pode ser aberto depois:
1. `functions-get/pedido-ajuste-cliente-cp193.mjs` (pedido do cliente pelo Portal) — aceita qualquer mês `liberado`;
2. `calendario.html` `reabrirCalendarioPorPedidoClienteV113` (reabrir por pedido do cliente, equipe);
3. `escritorio.html` devolução I148 da Amanda (revisão antiga);
4. `editorial-calendarios-i172.mjs` / `ajustes-calendarios-cp112.mjs` — estes passam por `fontesTx`, então só existem para mês que abre (seguros).
Risco hoje: 1 mês liberado de out/2026 em diante sem preparação nem continuidade (2026-10__emanuelle-bernaski-nutri) + todos os meses liberados anteriores a out/2026.

## Mudança proposta (menor diff na raiz)
A. **Saída para mês preso (servidor, Chris):** ação nova `ajuste_mes_antigo_encerrar_cp276` — só o Chris; só ciclo SEM preparação incluída e SEM continuidade; só marca em `ajuste_interno`/`aguardando_interna`/`aprovado_interno`. Na mesma transação, no formato já usado pelo CP274/CP143: cada pedido do mês ainda aberto recebe `cancelamentoCp143` (motivo "Mês anterior ao processo atual; encerrado pelo Chris"), aviso do cliente existente vira `cancelado`, atalho `pedidoAjusteCliente` do mês idem; a marca do mês vira `arquivado` + `arquivamentoManual:true` guardando a anterior em `anteriorCp276`. Nada é apagado. Idempotente (operação determinística + releitura).
B. **Botão na tela:** onde a leitura do ajuste devolve "Inclua a preparação…", o Chris vê "Encerrar ajuste deste mês antigo" (com a lista do que muda) em vez de um erro sem saída.
C. **Não deixar prender de novo:** os escritores 1–3 passam a recusar marcar `ajuste_interno` em mês sem preparação incluída e sem continuidade, com a mensagem certa (cliente: "Este mês é anterior ao sistema atual; fale com a equipe."; equipe: "Mês anterior ao processo atual: o ajuste não pode ser aberto por aqui.").

## Lista do que muda em produção (com o ok do Chris, pelo botão)
- `calendarios/hitech.aprovacaoMeses.2026-07`: `ajuste_interno` → `arquivado` (anterior guardado em `anteriorCp276`).
- `calendarios/zeiss.aprovacaoMeses.2026-08`: `ajuste_interno` → `arquivado` (idem).
- `calendarios/stokki.aprovacaoMeses.2026-09`: `ajuste_interno` → `arquivado` (idem) + 3 pedidos de 2026-09 em `pedidosAjusteClienteI71` recebem `cancelamentoCp143` (texto, item e datas preservados).
Nada mais é tocado (meses de out/2026 em diante, outros clientes, demandas).

## Árvore
RAIZ: `calendarios/<cli>.aprovacaoMeses[mês].status` = `ajuste_interno` em mês sem preparação/continuidade
├─ ESCRITORES  : CP193 (Portal), calendario.html V113, escritorio I148, editor I172/CP112 (seguros)
├─ LEITORES    : `fontesTx` (editor, ajuste CP112, devoluções CP155), Central de Calendários, Aprovações → Calendários, vigia da liberação, Portal (pedidos pendentes)
├─ PAPÉIS      : Chris (encerra), Amanda (vê), cliente (pede ajuste)
├─ RULES       : sem mudança (escrita nova só pelo servidor)
├─ FUNCTIONS   : ação nova + guarda no CP193 → publicar Functions (ok nominal do Chris)
├─ LEGADO      : `arquivado` + `arquivamentoManual` já existe (CP274) — mesma leitura nas telas
└─ EFEITO      : o mês arquivado sai de "em ajuste"; pedidos cancelados deixam de aparecer como pendentes no Portal

## Testes
J143 nova (emulador): mês antigo preso → leitura devolve o erro → Chris encerra → mês `arquivado`, pedidos com `cancelamentoCp143`, histórico intacto; repetir não muda nada; Amanda não encerra; mês do processo novo/continuidade é recusado; cliente não consegue pedir ajuste em mês antigo; reabrir V113 em mês antigo é recusado. Vermelha no main (sem ação/sem guarda), verde depois. Vizinhas: J56, J60–J60k, J84, J94, J99.

## O que NÃO muda
Meses do processo novo e de continuidade, cancelamento CP143, CP274, liberação, rules.

## Decisão e execução (29/11)
Ok do Chris ("Sim, pode seguir") para o desenho e para publicar Functions.
- C (guarda) ficou no servidor do Portal (CP193). `calendario.html` V113 e a devolução I148 do Escritório não conseguem conferir o mês no navegador (as rules não deixam ler `planejamento_social_i155`/`continuidade_calendarios_i164`); se um deles marcar um mês antigo, o botão da parte B é a saída. Mudar rules ficou fora desta unidade.
- Arquivos: `functions-get/ajuste-mes-antigo-cp276.mjs` (novo), `functions-get/operacoes.mjs`, `functions-get/pedido-ajuste-cliente-cp193.mjs`, `gs-ajustes-calendarios-cp112.mjs`, `gs-central-preparacao-http-r80.mjs` (lista de ações do navegador), `gs-editor-calendario-central-i172.mjs` e `escritorio.html` (só `?v=`).
- Provas no Mac: J143 7/7; contraprova no main 3/7 (o erro "Inclua a preparação…" sem saída; cliente prende mês antigo); vizinhas J06/J56/J60–J60k/J78/J84/J99/J143 85/85.
- Depois de publicar: o Chris abre cada um dos 3 meses e clica "Encerrar ajuste deste mês antigo".

## Execução em produção (30/11)
Encerrados pelo botão, logado como Chris: `2026-07__hitech` e `2026-08__zeiss` → "Mês encerrado: arquivado"; `2026-09__stokki` → "arquivado e 3 pedido(s) do cliente cancelado(s)". Nada apagado.
