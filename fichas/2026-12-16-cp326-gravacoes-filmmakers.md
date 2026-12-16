# CP326 — Gravações dos filmmakers: registro rápido, demanda de subir no Drive e acompanhamento da Amanda

Pedido (Amanda, demanda "Site ajuste demanda Filmaker", 15/12, prazo 17/12; repassado pelo Chris em 16/12): desde que a agenda de gravação
saiu do uso, a Amanda não sabe o que o Luís e o Nathan já subiram, de qual cliente foi gravado e se estão no prazo. Ela pergunta um a um pelo
WhatsApp. Pedido: o sistema gera para o filmmaker a demanda "subir as gravações no Drive" no dia da gravação; se não subir no mesmo dia, fica
atrasada. Formatos aceitos: voltar a agenda ou um registro mais prático para a Cecília.
Decisão do Chris (caixa de perguntas, 16/12): **"Registro rápido da Cecília"**.

Unidade 1 de 1.

## Regra nº 1
- Catálogo: E01 (o estado "gravou e não subiu" não existia no site, então não tinha dono nem saída), E02 (a agenda, o envio e a demanda
  precisam dizer a mesma coisa: uma regra só, `estadoGravacaoCp326`), E18 (clique duplo no registro), E20 (leituras da volta e da tela),
  E21 (a demanda vai para quem está na sessão, nunca por nome fixo), E23 (a aba não existe no DOM do filmmaker), E25 (as linhas digitadas
  sobrevivem ao redesenho).
- Ponta a ponta: da sessão (agenda, registro rápido, envio) até a demanda do filmmaker e o acompanhamento da Amanda:
  - quem grava a sessão: a agenda completa (`agendarGravacao`, sem mudança), o filmmaker no envio (CP273, sem mudança de comportamento) e,
    agora, o registro rápido da gestão; os dois últimos usam a MESMA função (`dadosSessaoMensalistaCp273`) e o mesmo id;
  - quem lê: «Minha Agenda» e o envio do filmmaker (a sessão registrada aparece pronta), «Ver Calendário», controle da Cecília, resumo do Chris
    ("Gravação de ontem sem baixa"), Raio-X, e agora o acompanhamento da Amanda;
  - a demanda: nasce e fecha só no servidor (volta de 30 min + ação na hora). O filmmaker não conclui à mão: a ficha da demanda leva ao envio;
  - rules: sem mudança. O registro da gestão já era permitido em `agendamentos`; a demanda é gravada pelo servidor.
- Todos os clientes: o registro vale para todo mensalista da carteira (mesma regra da CP273: sem entrega direta, sem trabalho externo). A
  demanda vale para qualquer sessão aberta do dia, venha de onde vier (agenda, registro rápido ou aberta no envio e não enviada).
  Dado antigo: as 24 sessões de dezembro foram abertas no envio e estão realizadas; nenhuma demanda nasce para o passado (início em 16/12).
- Não volta: J173 pelo clique (Cecília, Amanda, Luís, Nathan) com as rules reais; vermelha no código antigo (a aba não existe), verde no novo.
- Saída pelo site: «📋 Gravações dos filmmakers» (registrar e acompanhar); na demanda, «📤 Enviar os materiais desta gravação»; gravação que
  não aconteceu sai pela agenda («Ver na agenda (alterar ou retirar)») e a demanda fecha sozinha.

## Caso real
16/12, no Chrome do Chris, Gravações › Ver Calendário › dezembro/2026: 24 gravações, **todas "aberta pelo filmmaker"** (Hauer, São José,
Camargo's, Fedalto, Mochi, Nexus, Place, Little Elephant, Bluefit, Cookiery, Plasarte, VIP, iphone campo largo, Master Chef, Stokki, Zeiss).
Nenhuma foi marcada antes. O site só fica sabendo da gravação quando ela sobe; o que foi gravado e não subiu é invisível.
O site já tinha a cobrança "gravação sem baixa" (resumo do Chris, riscos), mas só para sessão marcada antes — e ninguém marca.

## Mudança
- `gs-gravacoes-subir-cp326.mjs` (novo, raiz) = `functions-get/lib/gs-gravacoes-subir-cp326.mjs` (cópia idêntica): `estadoGravacaoCp326`
  (subiu / sem gravação / combinada / hoje / atrasada / esperando aprovação / retirada), `precisaSubirCp326`, `responsavelGravacaoCp326`
  (filmmaker principal da sessão), id e texto da demanda. Início da regra: 16/12/2026; prazo: o dia da gravação, 23:59.
- `functions-get/gravacoes-subir-drive-cp326.mjs` (novo):
  - `sincronizarSessaoSubirCp326`: uma transação que relê a sessão e a demanda `cp326_<agendamentoId>`; cria (sessão do dia aberta),
    fecha como `aprovada` com nota (enviada, sem gravação, retirada, remarcada, voltou para aprovação) e reabre a que o sistema fechou se a
    sessão voltar a ficar aberta (estado anterior guardado em `fechadaCp326`);
  - `sincronizarGravacoesSubirCp326`: volta de 30 min, dentro de `rodarTickI165` com try/catch próprio;
  - ação `gravacoes_subir_sincronizar_cp326` (gestão e filmmakers) na `programacaoIndependenteGetI165` (função que já existe).
- `escritorio.html`:
  - aba «📋 Gravações dos filmmakers» em Gravações, só para Chris, Amanda e Cecília (criada e removida pelo papel, como o «Controle de gravações»):
    registro rápido (cliente, dia, filmmaker, várias linhas) e o acompanhamento do mês por gravação;
  - `dadosSessaoMensalistaCp273`: o miolo de `abrirSessaoFilmmakerCp273` virou função; o filmmaker continua gravando exatamente os mesmos
    campos (J128 verde);
  - depois do envio dos materiais, a tela pede ao servidor para fechar a demanda na hora;
  - a demanda abre uma ficha própria (sem «Concluir»), como a CP214.

## Leituras (E20)
- Volta de 30 min: sessões de ontem e de hoje (consulta por data, ~2 a 8 documentos em dezembro) + demandas abertas da CP326 (poucas) +
  2 leituras por sessão que pede ação. Estimativa: ≤ 25 por volta × 48 = ~1.200/dia (2,4% da cota).
- Aba da Amanda: as sessões do mês, só ao abrir ou recarregar (~50 por abertura). Sem relógio.
- Registro rápido: lê a agenda inteira uma vez por clique em «Registrar gravações» (a mesma leitura que a CP273 já faz a cada sessão aberta
  no envio) para numerar a sessão do mês; várias linhas usam a mesma leitura.

## O que não muda
A agenda completa da Cecília, a regra de 2 por dia e a aprovação de cliente novo (o registro rápido nasce aprovado, como a sessão aberta pelo
filmmaker), o envio de materiais, a CP273, rules.

## Visto de passagem (anotado)
- A demanda segue para o filmmaker principal; numa sessão com 2 filmmakers (CP234) o segundo não recebe demanda própria.
- Se o filmmaker concluir a demanda por outro caminho que não a ficha (ex.: lista geral do Chris), ela espera aprovação até a sessão ser enviada.

## Prova
- J173 (nova, 11 casos) no código antigo: vermelha (a aba não existe). No novo: 11/11, rules sem escrita negada.
- Vizinhas: J128, J03, J04, J82, J68, J87, J41: 30/30. Celular (`--movel`) J173 + J128: 21/21.

## Publicação
Site pelo `publicar-pr.mjs`; Functions com ok do Chris (`publicar-functions`, modo=publicar). Sem rules.
