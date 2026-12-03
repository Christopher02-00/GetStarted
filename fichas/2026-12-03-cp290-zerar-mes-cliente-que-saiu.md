# CP290 — Zerar o mês de cliente que saiu (Dom Carv 2026-12)

Pedido (Chris, 03/12): "zerar o calendário de dezembro/2026 de cliente que já saiu … entre no código e faça as mudanças".
Tipo: ajuste (faltava caminho) · Cliente do caso: dom-carv (saída 03/12, último mês pago 2026-11).

## Sintoma
- Dom Carv 2026-12 "liberado", com 7 conteúdos ativos; o Portal mostra os 7.
- Depois da saída o cliente sai da carteira, o editor não abre mais e as regras negam gravar por fora. Não havia caminho.

## Mudança
- `functions-get/saida-zerar-mes-cp290.mjs` (novo) e o roteamento no `index.mjs`: ação `cliente_saida_zerar_mes_cp290`.
- Só o Chris pode usar a ação. Exige:
  - contrato `encerrado`;
  - mês depois de `ultimaCompetenciaPagamento`;
  - nenhum conteúdo gravado, agendado ou postado;
  - nenhum vídeo ou postagem ligado ao mês.
- O que ela faz:
  - marca os conteúdos com `excluido:true`, `excluidoPor:"Chris"`, o motivo e `saidaClienteCp290` (o texto fica intacto);
  - esvazia o retrato liberado.
- O Portal se atualiza pelo gatilho da CP200.
- A ação é idempotente: repetir devolve `ja_zerado`.

## O que NÃO muda
Meses pagos, contrato, pagamentos, outros clientes.

## Prova
- J152 (nova):
  - main: vermelho;
  - com a mudança: 8/8.
- Vizinhas J06, J60, J60c, J84, J143, J150, J152, J39 e J46: 86/86.

## Publicação
Functions, com ok do Chris (03/12). Depois, aplicar na dom-carv 2026-12 pelo próprio site (perfil Chris) e conferir: 0 conteúdos e o Portal sem dezembro.

## No ar (03/12/2026)
- PR #281 com merge e Functions publicadas.
- Aplicada pelo site, no perfil do Chris: dom-carv 2026-12 com 7 retirados (dias 2, 4, 14, 16, 24, 28 e 31) e o texto preservado; retrato com 0; Portal com 0 conteúdos de dezembro.
- Os 8 conteúdos de outros meses continuam intactos, no calendário e no Portal.
