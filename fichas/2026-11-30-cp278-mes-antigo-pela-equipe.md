# cp278-mes-antigo-pela-equipe — a equipe não prende mês antigo em ajuste (guarda)
Pedido original (literal): "pode fazer e continuar ate finalizar tudo e deixar perfeito" (Chris, 30/11/2026), sobre a pendência do CP276: reabrir pelo calendário (V113) e devolução da Amanda (I148) ainda marcariam `ajuste_interno` em mês sem preparação/continuidade.
Unidade: U1 de 1 · Tipo: risco (prova antes de mudar)

## Caso real (exportação só-leitura de 29/11)
Meses sem preparação nem continuidade: 24 liberados, 1 rascunho (2026-10__vital-seg), 3 em ajuste (os do CP276, encerrados em 30/11). Nenhum em revisão da Amanda.

## Árvore
RAIZ: escrita de `calendarios/<cli>.aprovacaoMeses[mês].status='ajuste_interno'` pelo navegador
├─ ESCRITORES : calendario.html V113 (equipe) · escritorio.html devolverCalendario I148 (Amanda) · Portal (CP193, já guardado no servidor pelo CP276)
├─ PAPÉIS     : Amanda, Chris
├─ RULES      : sem mudança
└─ FUNCTIONS  : sem mudança

## Prova (J145, emulador, pelo clique real de cada caminho)
1. Amanda reabre mês antigo liberado pela página do calendário → continua `liberado`.
2. Chris idem → continua `liberado`.
3. Amanda "Pedir ajuste" em mês antigo em revisão → não vira `ajuste_interno` (o caminho leva à Central de Calendários).
Resultado: 5/5 no código atual. Os dois caminhos já não gravam: a página do calendário só mostra no modo da equipe (LZ9, 26/11) e a devolução abre a Central (I172), que exige preparação.

## Decisão
Nenhuma mudança de código, rules ou Functions. J145 fica como guarda: se algum desses caminhos voltar a gravar, a bateria fica vermelha. Se mesmo assim um mês antigo ficar preso, o botão "Encerrar ajuste deste mês antigo" (CP276) resolve.
