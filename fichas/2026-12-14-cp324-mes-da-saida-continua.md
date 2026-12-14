# CP324 — O mês da saída continua sendo do cliente

Pedido (Chris, 14/12): "Divina 2026-12 'não pertence à carteira' · 2 ajustes internos presos". Ok do Chris em 14/12: "Sim, e publique tudo" (regra no site e no servidor, com publicação das Functions). Os 2 ajustes saem pelo «Descartar este ajuste · manter a versão liberada», que já existe (decisão do Chris, 14/12): sem código novo.
Unidade: 1 de 1 · Tipo: erro de regra (site + servidor)

## Regra nº 1
- Catálogo: E06 (cliente que saiu some ou trava), E02 (a mesma conta em várias cópias), E01 (estado sem saída), E11 (mês liberado não avança).
- Ponta a ponta: a conta `clienteAtivoNaCompetenciaCalendarioV127` mora em 4 cópias, que mudam juntas:
  - `escritorio.html`: editor, seletor, quadro da Amanda, links, reabrir;
  - `functions-get/central/lib/gs-carteira-calendarios-i164.mjs`: editor do servidor I172, avisos, agenda, vigias;
  - `gs-processo-calendarios-i164.mjs` (raiz e `functions-get`).

  A rotina de saída `functions-get/saida-cliente-cp307.mjs` tinha corte próprio, e agora usa o mesmo.
- Todos os clientes: decide pela data, nunca pelo nome. Fica no mês todo cliente cuja saída é depois do dia 1º. No vigia de 14/12: Divina 30/12, Fedalto 31/12, Juliane 30/12. Saída no dia 1º ou antes não muda.
- Não volta: jornada nova, jornada ajustada, regra escrita e vigia:
  - J171 nova: site e servidor com a mesma tabela de datas, envio do ajuste e clique da Amanda;
  - J163 ajustada;
  - regra registrada no `AGENTS.md` e no `CLAUDE.md`;
  - o vigia da liberação passa a avaliar o mês da saída como mês normal.
- Saída pelo site: o ajuste preso sai pelo «Descartar este ajuste · manter a versão liberada», que já existe (Amanda devolve e o Chris descarta). Antes não aparecia porque o mês não abria.

## Caso real (vigia da liberação, só leitura, 14/12 15:37)
- `divina-cantina · 2026-12`: "cliente fora da carteira deste mês (saiu)", com um ajuste interno enviado.
- `fedalto-eletro-comercial · 2026-12`: também "fora da carteira", com 6 pedidos aprovados.
- A saída da Divina está em `saidaProgramadaPara = 2026-12-30`.

## Causa-raiz
A regra V127 fazia `mes < mesSaida`, então o mês da saída já saía. Mas a data gravada é o 1º dia fora da operação: a tela diz "Data em que sai da operação", e o acesso acaba às 00:00 desse dia. Com saída em 30/12, dezembro inteiro sumia, e com ele o editor, o quadro da Amanda e o seletor.

## Mudança
- Regra nova, nas 4 cópias: o mês continua se começa antes da data de saída (`mes+'-01' < data`). Exemplos:
  - saída 30/12: dezembro fica;
  - saída 01/01: dezembro é o último mês;
  - saída só com o mês (sem dia): o mês sai, como antes.
- CP307 usa o mesmo corte para arquivar e para encerrar pedidos. Ficam fora os meses que começam na data de saída ou depois.

## O que NÃO muda
- Nenhum dado é gravado por esta mudança.
- Janeiro e as saídas programadas ficam como estão.
- Financeiro e cobrança têm regra própria e ficam de fora.
- Rules: sem mudança.

## Prova
- J171 (nova) e J163 (ajustada): vermelhas no código antigo, verdes no novo (resultado no PR).

## Riscos e pendências
- As Functions precisam ser publicadas, com o ok do Chris de 14/12. Até lá, o servidor continua recusando o mês da saída.
- Os 2 ajustes internos da Divina (dias 17 e 19): a Amanda devolve e o Chris descarta pelo botão que já existe, depois da publicação.
