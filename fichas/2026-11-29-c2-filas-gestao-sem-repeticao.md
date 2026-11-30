# c2-filas-gestao-sem-repeticao — filas do Chris e da Amanda sem consulta a cada foco, relógio de 5 min
Pedido original (literal): "nunca mais esse erro de valores pode acontecer, precisamos fazer tudo que for necessário para diminuir todos os custos" (Chris, 29/11/2026)
Unidade: C2 de N (plano de custo) · Tipo: ajuste (custo)
Sintoma: `central_editor_interno_fila_cp123` (e, para o Chris, `central_editor_devolucoes_fila_cp155`) chamados a cada 60 s e a cada foco/volta à aba, sempre com `forcar=true` (fura o cache de 15 s). Cada chamada lê ~150–500 documentos no servidor (ajustes internos incluindo aprovados, até 401 revisões CP112, calendário de cada cliente; CP155 varre todo o planejamento histórico).
Causa-raiz: `escritorio.html` `iniciarFilaInternaCp123` — `setInterval(conferir,60000)` + `focus`/`visibilitychange` sem intervalo mínimo.
Árvore:
RAIZ: relógio das filas da gestão (iniciarFilaInternaCp123)
├─ ESCRITORES  : nenhum (leitura)
├─ LEITORES    : Aprovações → Calendários (ajustes internos e pedidos do cliente), chip "🗓️ Calendários" da Amanda, fila de retornos mensais do Chris
├─ PAPÉIS      : Chris e Amanda (os únicos que montam a fila)
├─ RULES/FUNCTIONS: sem mudança
├─ AUTOMAÇÕES  : ações da tela (aprovar/devolver/liberar) continuam chamando atualizarFilaInternaCp123(true) na hora; `window.conferirFilaInternaCp123` igual
└─ EFEITO      : com a aba aberta e parada, a fila atualiza a cada 5 min (antes 1 min); ao voltar para a aba depois de ≥ 1 min, atualiza na hora
Mudança: `escritorio.html` — `INTERVALO_FILAS_C2=300000`, `INTERVALO_FOCO_FILAS_C2=60000`; foco/visibilidade só confere se a última conferência tem ≥ 1 min. Sem global novo.
O que NÃO muda: o conteúdo das filas, o servidor, as ações que forçam a conferência.
Testes: J141 nova (3 casos). Mac: verde 3/3; contraprova no main 1/3 (5 focos → +5 chamadas; relógio de 60 s). Vizinhas: J06/J56/J60–J60k/J65/J75/J85.
Risco residual: aba visível e parada vê pedido novo do cliente até 5 min depois (antes 1 min).
Próximo (C2b, servidor): tirar `aprovado` antigo das consultas CP123 e filtrar CP155 por competência recente — exige publicar Functions.
