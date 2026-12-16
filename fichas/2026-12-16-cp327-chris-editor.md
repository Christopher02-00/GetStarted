# cp327-chris-editor — o Chris passa a ser opção de editor de vídeo

Pedido (Chris, 16/12): "Coloque eu, Christopher, como opção de editor no site também. Para que a Amanda tenha mais controle e eu possa
subir os vídeos e ela possa direcionar vídeos para mim também."
Unidade: única · Tipo: ajuste de papel (o Chris ganha edição; nada sai de ninguém). É o caminho inverso da CP242 (Cecília) e da CP243 (Nathan).

## Regra nº 1
- Catálogo: E21 (lista de editores escrita em vários lugares: tela, servidor e Raio-X precisam dizer a mesma coisa), E02 (a tela oferece e o servidor recusa), E03 (a mensagem "Escolha um editor atual" se monta da lista, sem nome à mão), E23 (a aba «Meus Vídeos» do Chris já existia só para ele).
- Ponta a ponta: da escolha da Amanda até o envio do Chris e os vigias:
  - quem grava o editor: o «Editar envio» da Amanda e todos os seletores (sem editor, mudar pra, correção, reatribuir, somente edição) leem `editoresAtuaisI53()`, que lê `EDITORES_GERAL`: o Chris entrou ali, uma linha;
  - servidor: o encaminhamento "somente edição" (`EDITORES_SOMENTE_EDICAO_CP194`) aceita o Chris (Functions);
  - quem lê: «Meus Vídeos» e o ouvinte do Chris já existiam (`[...EDITORES_SELECIONAVEIS,'Chris']`, ouvinte da gestão); aviso "🎬 Vídeo para editar" vai para quem foi escolhido; o envio para aprovação já aceitava o Chris;
  - resumo por editor: o Chris não tem alvo de capacidade; o cartão deixou de mostrar "alvo 0" e de ficar vermelho por isso (vale para qualquer editor sem alvo);
  - vigias: o Raio-X (`EDITORES_RAIO_X`) acusaria "C2 vídeo com quem não edita" e "A2 demanda de edição para quem não edita" num vídeo do Chris: o Chris entrou na lista;
  - rules: sem mudança. A linha antiga do somente edição (`d.editorAtribuido in[...]`) é o caminho do navegador que a tela não usa desde a CP194 (mesma decisão da CP242). A J174 roda com as rules reais e nenhuma escrita foi negada;
  - distribuição automática: não existe; a Amanda escolhe sempre (nenhum vídeo vai para o Chris sem ela escolher).
- Todos os clientes: a lista de editores vale para todo cliente, trabalho externo e edição avulsa; nada decide por cliente.
- Não volta: J174 pelo clique (Amanda escolhe o Chris → aviso → o Chris envia pelo «📤 Enviar pra aprovação»), vermelha no código antigo (o Chris não está no seletor nem no servidor), verde no novo; J95 passa a esperar Helo, João Victor e Chris.
- Saída pelo site: «Escolher editor...» / «Editar envio» da Amanda; o Chris envia em «Meus Vídeos» › «📤 Enviar pra aprovação».

## Caso real
- O Chris já tinha «Meus Vídeos» (fila dele) desde antes da CP242, mas a Amanda não o via em nenhum seletor: `EDITORES_GERAL` tinha só Helo e João Victor.
- Nenhum dado de produção muda: só a lista. Vídeos antigos seguem com os editores de antes.

## Provas
- J174 5/5 e J95 5/5 no código novo; contraprova da J174 vermelha no código do `main` (seletor sem o Chris, servidor e Raio-X sem o Chris).
- Vizinhas J18, J80, J76, J13, J01, J33, J96: 24/24. `--movel` J174 + J95: verde.

## Publicação
- Site (escritorio.html) + Functions (CP194), essas só com ok do Chris.

## Visto de passagem
- Nenhum novo.
