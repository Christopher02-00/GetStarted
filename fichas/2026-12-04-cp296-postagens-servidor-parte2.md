# CP296 — Enxugar firestore.rules · parte 2 de 7: aprovação (fila, desfazer, ajuste pós-aprovado) pelo servidor

Pedido (Chris, 03/12): "Pode seguir" (continuar levando para o servidor os fluxos que gravam `postagens`).

## Mudança
- `functions-get/postagens-aprovacao-cp296.mjs` (novo) e o roteamento no `index.mjs`:
  - `postagem_fila_agendamento_cp296` (antes `criarDemandaAgendamentoAutomatica`): marca `demandaAgendamentoCriada` se a postagem está aguardando agendamento. Idempotente.
  - `postagem_desfazer_aprovacao_cp296` (antes `desfazerConfirmacaoCliente`): Amanda ou Chris. Postagem em `aguardando_reconfirmacao_cliente` e vídeo em `aguardando_cliente`.
  - `postagem_ajuste_pos_aprovado_cp296` (antes `clienteQuerAjustePosAprovado`): Amanda, ou outra pessoa da gestão quando a Amanda está ausente hoje (mesma regra da tela). Postagem em `em_correcao`, com `estadoAntesCorrecao`; vídeo em `correcao`.
  - Mesmas conferências e mesmos campos da tela: identidade canônica V118 e as etapas permitidas.
- `escritorio.html`: as três funções chamam `chamarServicoI165`. O que vem depois (histórico, prazo, e-mail ao editor, toast) fica igual.

## Prova
- J155 (nova): 12/12 junto com a J154.
- Com a gravação de `postagens` fechada no emulador:
  - a mudança passa;
  - o main dá vermelho (5 gravações negadas).
- Vizinhas J31, J40, J83, J117, J133, J154 e J155: 31/31.

## Publicação
Functions + site, com ok do Chris.
