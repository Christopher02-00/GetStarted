# cp328-menu-gravacoes — "Gravações" volta à barra da gestão e abre direto o acompanhamento

Pedido (Central, 17/12, a partir da Amanda ao devolver a demanda "Gravações dos filmmakers: acompanhamento pronto no site"):
"Não está aparecendo aqui essa aba de gravações". Deixar um caminho visível para a Amanda (e o Chris) abrir «📋 Gravações dos filmmakers»,
sem reativar nada que não deva voltar.
Unidade: única · Tipo: correção de caminho (a tela da CP326 existia e funcionava; faltava a porta).

## Regra nº 1
- Catálogo: E03 (a demanda da CP326 mandava usar uma aba sem porta na tela da Amanda), E02 (a CP326 abriu a aba, mas a Central R87 continuava fechando a porta antiga da barra), E01 (sem o acompanhamento, gravação não subida fica sem quem veja), E23 (o item sai do DOM para quem não pode).
- Ponta a ponta: quem esconde e quem abre:
  - quem esconde: a Central R87 (`gs-central-unificada-r87.mjs`, `NAVS` menos `MANTIDOS_NA_BARRA`) tira `navAgendamento` da barra de Chris, Amanda e Cecília quando o processo exclusivo está ativo (estado real); a matriz `VISIBILIDADE_POR_FUNCAO` já permitia o item;
  - o caminho que existia: Calendários e conteúdos › 3 · Publicar › Captação → a agenda (Amanda cai em «Minha agenda»); a aba da CP326 ficava como subaba ali, sem ninguém saber;
  - correção: `GRAVACOES_NA_BARRA_CP328` mantém `navAgendamento` para Chris e Amanda (constante à parte: a linha `MANTIDOS_NA_BARRA` é âncora do mutante `nav` do `.qa-get` e não muda); o clique no item da barra (`origemMenuCp328`) abre direto «📋 Gravações dos filmmakers». Os outros caminhos (Captação, «Agendar gravação», atalhos) caem onde caíam;
  - Cecília: a barra dela não muda (atalhos amarelos «Nova gravação» / «Controle de gravações» seguem, J01); filmmakers e editores não têm a aba (DOM);
  - nada novo grava: só porta e aterrissagem. Sem leitura nova (a lista é a mesma da CP326, lida ao abrir).
- Todos os clientes: a lista mostra todas as gravações do mês, de todo cliente; nada decide por cliente.
- Não volta: J175 pelo clique na barra, com a Central ativa (seed padrão), Amanda e Chris, conferindo cliente, dia, filmmaker e Subiu/Hoje/Atrasada; vermelha no código do `main`, verde no novo. A J173 abria a aba por `irPara` direto, por isso não viu a porta fechada.
- Saída pelo site: barra lateral «Gravações» → «📋 Gravações dos filmmakers».

## Caso real
- Amanda e Chris (Central, 17/12): `#navAgendamento` com `display:none`; `#subtabGravacoesCp326` existe e funciona dentro de `#view-agendamento`.
- Causa achada no código: a Central R87 esconde o item; a agenda nunca foi desligada (a Captação da Central abre a mesma tela).

## Provas
- J175 7/7 no código novo; contraprova no código do `main`: casos 1 e 2 vermelhos ("Gravações" fora da barra; o clique não abre o acompanhamento).
- Vizinhas J173, J69, J01, J03, J68, J59, J128: 41/41. `--movel` J175 + J01: 15/15.

## Publicação
- Só site (`escritorio.html`, `gs-central-unificada-r87.mjs`). Sem rules, sem Functions.

## Visto de passagem
- Jornada que abre tela por `irPara(...)` direto não prova que a porta existe (J173). Anotado no catálogo (T19).
