# CP308 — "Calendários arquivados" mostra também os meses de quem saiu

Pedido original (Chris, 12/12): conferir na tela que "Calendários arquivados" mostra janeiro/2027 dos dois clientes arquivados pelo CP307; "Pode corrigir".
Unidade: 1 de 1 · Tipo: erro (só tela)

## Caso real (tela no ar, conta do Chris, só leitura, 12/12)
Calendários e conteúdos → Calendários existentes → Revisar e enviar: "Calendários arquivados (20)", sem nenhum mês de 2027. O vigia confirma os dois meses `arquivado`.

## Causa-raiz
`renderFilaEnvioCalendarios` monta os 4 blocos a partir da mesma lista já filtrada pela carteira V127 (`filtrarLinhasCalendariosPorCarteiraV127`). O filtro existe para a saída não fabricar aprovação nem publicação. Mês arquivado depois da saída está sempre fora da carteira, então o CP307 arquiva exatamente o que esta lista esconde.

## Árvore
```
RAIZ: renderFilaEnvioCalendarios → bloco "Calendários arquivados" (escritorio.html)
├─ ESCRITORES : CP307 (tick), CP304/CP276 (encerrar mês), arquivo automático por data (estadoPublicadoEfetivoCalendario)
├─ LEITORES   : só este bloco. Filas, badges e "públicos agora" usam a lista filtrada e não mudam
├─ PAPÉIS     : quem abre a subaba "envio" (Chris e Amanda decidem)
├─ RULES/FUNCTIONS/DADOS : não mudam
├─ LEGADO     : mês vazio, anterior a 07/2026 ou cliente excluído continua fora
└─ EFEITO     : o contador do bloco cresce; nenhum outro contador muda
```
Ramos conferidos: "Abrir para conferência" não depende da carteira ✅ · "Reabrir por 30 dias" recusa quem está fora da carteira (regra que fica) → o botão não aparece nessa linha ✅ · a orientação aponta "Arquivados" na Central de Clientes, onde a reativação existe ✅ · outros produtores: todo mês arquivado fora da carteira entra pela mesma condição ✅

## Mudança
`escritorio.html`, só em `renderFilaEnvioCalendarios`: às linhas arquivadas da carteira somam-se as arquivadas fora dela (mês do período do site, cliente não excluído). Nelas há "Abrir para conferência" e a orientação "Cliente fora da carteira deste mês", sem o botão de reabrir.

## O que NÃO muda
Regra V127, fila da Amanda, "Calendários públicos agora", "Histórico interno", reabertura, banco, rules e Functions. Mês encerrado sem nenhum conteúdo ativo (CP304) segue fora: não há o que consultar.

## Prova
J164, pelo clique, como Chris e Amanda.
- `main`: vermelha (4 casos: o mês de quem saiu não aparece).
- Com a mudança: J164 8/8 no computador e 8/8 no celular; com J163, J27, J36 e J37, 23/23.
- `verificar_caminhos`: 0 cliques quebrados, nada novo.

## Risco residual
Meses antigos de outros clientes que já saíram também passam a aparecer. É o esperado do arquivo.
