# cp283-capacidade-treino-aberto — lançar já no ciclo de treino (até 14/12)
Pedido (Chris, 30/11/2026, palavras dele, em resposta à oferta de liberar o treino): "Deixe livre agora pode liberar"
Unidade: U1 de 1 · Tipo: ajuste (sobre o CP282, no ar)

Mudança (só `gs-capacidade-cp279.mjs` + hash nos imports):
- Enquanto o ciclo de hoje for o de treino (`2026-12`, 15/11 → 14/12), a tela abre nele com o aviso "Treino: … não vale bônus". Chris e Amanda lançam acerto, erro e anotação.
- A seta "›" leva ao primeiro ciclo de verdade (15/12 → 14/01), e "‹" fica desligada no treino.
- A partir de 15/12, o treino some da escolha, como no CP282. Ciclos antes do treino nunca aparecem. Nenhum dado é apagado.
- Rules: **sem mudança**. A regra já aceita lançamento no ciclo de hoje, calculado pelo relógio do servidor (provado pela J146, que lança no treino). Functions e dados também não mudam.

Testes: a J146 troca o caso 11 (vermelho antes, verde depois). Sem o gancho de ensaio, Chris abre no treino ("15/11 → 14/12"), com "‹" desligada e o painel de lançar presente, e a "›" vai para "15/12 → 14/01". Cecília no link também abre no treino. Depois de 15/12, o caso confere o comportamento do CP282. Rodar `--movel` também.
