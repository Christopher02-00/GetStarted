# CP312 — As jornadas contam os meses a partir de hoje (P17)

Pedido original (Chris, 12/12): "Agora pode continuar o que estava fazendo até finalizar 100% do que você tem aqui com provas reais". Item P17 da PASSAGEM, prazo 31/01/2027.
Unidade: 1 de 1 · Tipo: manutenção do ensaio (nada do site muda)

## Caso real
53 jornadas usavam mês fixo (2026-12, 2027-01…). Desde a CP249 o servidor só aceita envio do mês passado em diante: em 01/02/2027 a J06 pararia, com todas as que dependem dela, e nenhum PR ficaria verde.

## Prova do problema
Relógio do ensaio em 03/02/2027 (`ENSAIO_ADIANTAR_DIAS=53`), jornadas antigas: J01 verde, J06 vermelha no caso 1 (Amanda inclui o ciclo e envia o documento).

## Mudança
- `ensaio/lib/meses.mjs`: `mesEnsaio(n)` = mês atual + n; `mesEscrito(mes)` = "dezembro 2026". Reaproveita `gs-estado-mes.mjs`.
- Cada jornada manteve a sua distância do mês atual. Em dezembro/2026 os meses são exatamente os de antes, e os pares cliente+mês continuam sem se cruzar.
- `ensaio/lib/relogio.cjs`: adianta o relógio dos testes, das Functions e do navegador. Sem a variável, nada muda.
- Textos com o mês por extenso e datas de saída (dia 28, que existe em todo mês) acompanham.

## O que NÃO muda
Site, rules, Functions e dados. Datas históricas (casos antigos, recibos de 2026) e o ciclo próprio do gráfico de Capacidade (J146, J153) ficam como estão.

## Achados da simulação (3 de fevereiro de 2027)
- Metade "b": 187/187. Metade "a": 407/426 na primeira passada; a J06 e toda a cadeia dela verdes.
- Defeitos corrigidos: J42 (a cópia do calendário usava ago–nov/2026 fixos); J17 e J22 (`listar` lia só 300 documentos e perdia o registro novo no fim da bateria).
- Efeito da simulação, não do site: J16, J146 e J153 comparam com a hora do banco do emulador, que continua real; J133 acusa comentário do motor, que roda em todo login porque a trava dele parece vencida; J114 chama um script à parte, sem o relógio. Todos passam na data de hoje.

## Regra nº 1
- Catálogo: T01 (dado que sobra entre jornadas), T02 (mês fixo) e T03 (leitura de 300)
- Ponta a ponta: as 162 jornadas, a semente, o navegador, as Functions e os textos por extenso conferidos; 222 usos de data listados e classificados
- Todos os clientes: a regra vale para toda jornada e todo cliente do ensaio; datas históricas ficaram de propósito
- Não volta: regra 14 do README e a simulação por `ENSAIO_ADIANTAR_DIAS`
- Saída pelo site: não se aplica, é ferramenta de teste; o portão deixa de parar na virada do mês
