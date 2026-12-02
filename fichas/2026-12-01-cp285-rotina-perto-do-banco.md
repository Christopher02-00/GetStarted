# cp285-rotina-perto-do-banco — a rotina de 30 min roda ao lado do banco
Pedido original (literal): "nuca mais esse erro de valores pode acointecer precisamos fazer tudo que for necxessario para diminuir todos os custos" (Chris, 27/11, teto R$ 100/mês) · "continue as outras coisas aqui" (01/12) · "Sim, pode publicar" (01/12, ok nominal para publicar Functions).
Unidade: U1 de 1 · Tipo: custo + erro (504 na rotina)

## Caso real (medido em 01/12, só leitura)
- Faturamento: 30/11 (segunda) R$ 12,18; 29/11 (domingo) R$ 3,04 → ~R$ 290/mês, ainda no crédito de teste.
- SKU de 30/11: CPU das Functions R$ 7,42 (61%) + memória R$ 0,38; o resto, Firestore.
- Tempo cobrado em 24 h (Metrics Explorer, billable_instance_time): `acompanhamentooperacionalgeti165` 19.238 s; `programacaoindependentegeti165` 10.975 s; demais ~1.300 s.
- Cada volta da rotina: 400–540 s; ~metade termina em 504 (limite de 540 s). Já era assim em 25/11.
- Firestore em **nam5 (EUA)**; Functions em **southamerica-east1**.
- Mesma volta no emulador com a exportação anônima de 29/11: **~3 s**, ~2.000 operações em série (151 + 96 transações). Em produção, cada ida ao banco cruza SP↔EUA.

## Causa-raiz
A rotina faz ~2.000 idas ao banco em série, e cada uma atravessa o continente. O Google cobra o tempo de espera como processamento.

## Mudança (menor diff, sem tocar tela nem rules)
`functions-get/index.mjs`:
- O corpo da rotina vira `rodarTickI165()`, sem mudança de lógica.
- `acompanhamentoOperacionalGetI165` (agendada, continua em SP) só grava `sistema/tick_cp285_pedido {em}`. O agendado novo não publica (a conta não define o invoker; ver CP248).
- `tickOperacionalGetCp285` (gatilho do pedido, **us-central1**, 540 s, concorrência 1, sem retry) roda a volta. Mesmo `em` não roda de novo.
- Rede de segurança: se `servicos_i165/estado.ultimaExecucao` tiver mais de 75 min, a agendada roda a volta ela mesma, como antes.

## Árvore
RAIZ: rotina de 30 min (recepção CP175, acompanhamento I165, central, pedido da faxina CP248)
├─ ESCRITORES : os mesmos; só muda onde roda
├─ LEITORES   : vigia da operação (`servicos_i165/estado`), telas que leem os avisos
├─ RULES      : sem mudança (escrita só pelo servidor)
├─ FUNCTIONS  : publicar (ok nominal do Chris em 01/12)
└─ ROLLBACK   : `git revert` + publicar; a agendada volta a rodar tudo em SP

## Provas
J147 (nova): no Mac 5/5; contraprova no main 2/5 (o pedido não dispara nada). Vizinha J102 (faxina) na bateria do CI.

## Depois de publicar
Conferir no registro "CP285 volta Ns" e a queda do tempo cobrado de `acompanhamentooperacionalgeti165`. Próximo corte, separado: a callable `programacaoIndependenteGetI165` (~11 mil s/dia, mesmo motivo), que exige mudar a região no navegador.

## No ar (02/12)
Publicado em 02/12 às 02:11 (run 46815015882). Primeira volta em us-central1 às 02:41: "CP285 volta 47s" (28 processadas, 40 avisos, 29 erros de dados antigos já conhecidos, faxina pedida). Antes: 400–540 s. O fim do deploy acusou a política de limpeza em us-central1; o workflow passou a configurá-la (PR #269).
