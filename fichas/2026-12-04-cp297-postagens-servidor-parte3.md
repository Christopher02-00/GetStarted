# CP297 — Enxugar firestore.rules · parte 3 de 7: conciliações, confirmação de publicação e "não precisa agendar" pelo servidor

Pedido (Chris, 03/12): "Pode seguir" (continuar levando para o servidor os fluxos que gravam `postagens`).

## Mudança
- `functions-get/postagens-conciliacao-cp297.mjs` (novo) e o roteamento no `index.mjs`:
  - `postagem_conciliar_entrega_direta_cp297` (antes a transação de `conciliarPostagensClienteVirouEntregaDireta`): Amanda ou Chris. Postagem `arquivada_sem_postagem`, vídeo `finalizado`. Rotina pausada hoje (G2a); passa a gravar pelo servidor quando voltar.
  - `postagem_conciliar_trafego_cp297` (antes `conciliarVideosDeTrafegoRetroativo`): Amanda ou Chris. Postagem `cancelada_video_trafego`, vídeo `finalizado`.
  - `postagem_alerta_publicacao_cp297` (antes a transação de `verificarPostagensEsquecidas`): demanda "📲 Confirmar publicação" da Cecília e a marca `confirmacaoPostagemCriada` gravadas juntas. Id da demanda pela mesma fórmula da tela (`idDemandaAlertaCanonicoV135`), então repetir não duplica. Rotina pausada hoje (G2a).
  - `postagem_sem_agendamento_cp297` (antes o caminho antigo de `marcarPostagemSemAgendamento`, usado quando a programação nova está desligada): Cecília ou Chris. Postagem `cancelada_manual` com o motivo; vídeo `finalizado` (`marcado_manual_sem_agendamento`).
  - Mesmas conferências da tela dentro da transação (etapa, vínculo vídeo/postagem, aprovação do cliente, Stokki por plataforma, data vencida).
- `escritorio.html`: as quatro gravações chamam `chamarServicoI165`. A tela continua escolhendo quais postagens olhar (leitura, dispensas I118); histórico, demandas e toasts ficam iguais.

## O que não muda
Rotinas pausadas continuam pausadas. Nada muda no que a equipe vê.

## Prova
- J156 (nova): 7/7 com a gravação de `postagens` fechada no emulador; no main, 3/7 (vermelho: as 4 gravações não existem).
- Vizinhas J33, J43, J63, J81, J154, J155, J156: 28/28.

## Publicação
Functions + site, com ok do Chris ("Pode seguir").
