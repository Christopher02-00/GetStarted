# cp277-uma-demanda-por-calendario — uma demanda só por cliente e mês para o calendário
Pedido original (literal): "Para cada calendário de mês novo, eu recebo 2 demandas: a automática 'Preparar calendário — <cliente> · <mês>' (id sm155_<mês>__<cliente>__criacao__Chris__documento_unico_cp183_r1) e a manual da Amanda com o documento ('Referências e campanha … finalizadas' / 'Campanhas e referências'). Aconteceu com Stokki, VIP, Mochi e Little Elephant de 2027-01. Quero uma demanda só por cliente e mês: se a da Amanda já existe, não criar a automática e ligar o documento a ela; se a automática nasceu antes, a da Amanda entra nela com o link, em vez de virar outra." (Chris, 29/11/2026)
Unidade: U2 de 2 · Tipo: ajuste

## Caso real (exportação só-leitura de 29/11)
| Cliente 2027-01 | Automática (sm155) | Da Amanda |
|---|---|---|
| Stokki | 26/11 17:41:53 | "Referências e campanha stokki janeiro finalizadas" (Nova demanda → Chris, com link) 17:42:10 |
| VIP | 26/11 23:16:28 | "Campanhas e referências Academia vip janeiro concluídas" 23:16:52 |
| Mochi / Little Elephant | 27/11 13:08 / 13:30 | "Campanhas e referências" = tarefa da AGENDA da própria Amanda (org167, destinatário Amanda), já fechada sozinha pela CP179 ao confirmar o documento |
Causa: o formulário "Nova demanda" não sabe de qual cliente/mês se trata (só título, texto, link); a Amanda avisa o Chris por fora do processo, que já criou a obrigação.

## Decisão (Chris, 29/11: "Pode seguir assim")
A obrigação do processo continua sendo uma só (ela abre a criação, fecha sozinha e guarda o documento). A mensagem da Amanda entra nela:
- Automática já aberta → texto e link entram nela (histórico + `mensagensAmandaCp277`; `linkAnexo` se estava vazio). Nenhuma demanda nova.
- Ainda não existe → nasce a demanda da Amanda marcada `calendarioCp277.ciclo`; ao confirmar o documento, `documento-unico-cp183` a usa como obrigação (mesmo mecanismo da origem I167) e a automática não nasce.
- A escolha é explícita da Amanda ("É sobre o calendário de: cliente · mês"); nunca adivinhada pelo texto.

## Árvore
RAIZ: obrigação de criação do Chris por ciclo (`planejamento_social_i155.documentos.obrigacaoChrisCp183`)
├─ ESCRITORES  : documento-unico-cp183 (cria/reusa), nova ação `calendario_aviso_amanda_cp277`
├─ LEITORES    : filas do Chris, conclusão ao enviar para revisão (cp183 linha 30), Central de Calendários
├─ PAPÉIS      : Amanda (escreve), Chris (recebe uma só)
├─ RULES       : sem mudança (escrita pelo servidor)
├─ FUNCTIONS   : ação nova + 3 linhas no cp183 → publicar Functions (ok nominal)
├─ LEGADO      : demandas já duplicadas (Stokki/VIP 2027-01) ficam como estão (as da Amanda já aprovadas)
└─ EFEITO      : Nova demanda da Amanda para o Chris ganha o campo opcional do calendário

## Mudança
`functions-get/aviso-calendario-amanda-cp277.mjs` (novo: listar meses em preparação; juntar ou criar), `functions-get/operacoes.mjs`, `functions-get/documento-unico-cp183.mjs` (candidata marcada), `escritorio.html` (campo no modal e envio ao servidor).

## Testes
J144 nova (clique da Amanda, emulador): A e B 4/4. Contraprova sem o U2: vermelha (não há a escolha do calendário). Vizinhas: J02, J06, J49, J49b, J56, J64, J97, J107, J118, J143, J144.

## Risco residual
Se a Amanda não escolher o calendário (deixar "Não — é outra coisa"), a demanda manual continua sendo criada como hoje. Mensagem da Amanda com a agenda do Chris (origem I167) aberta no mesmo mês: a I167 tem preferência (sem bloquear a confirmação).
