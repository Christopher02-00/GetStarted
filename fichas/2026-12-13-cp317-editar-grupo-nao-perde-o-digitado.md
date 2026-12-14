# CP317 — «Editar grupo» não fecha nem perde o que foi digitado quando Mensalidades se redesenha

Pedido original (Chris, 13/12): "Sim, corrija", sobre a lacuna E25 aberta na CP316.
Unidade: 1 de 1 · Tipo: correção · Só tela. Nada grava, nenhum dado muda.

## Caso
O «Editar grupo» (cobrança agrupada) fica na tela Mensalidades. Todo dado financeiro novo chama `renderMensalidades`, que troca a tela inteira. A lista nascia fechada e os campos voltavam ao valor do servidor: o Chris perdia o pagador, o nome e as empresas que estava digitando. A J169 no código anterior mostra isso: aberta: false, nome voltou ao padrão, empresas vazias.

## Árvore
```
RAIZ: renderMensalidades troca o HTML (primeiro "Projetando…", depois a tela) sem guardar o formulário
├─ ESCRITORES : salvarCobrancaAgrupadaV104 (config_financeiro/cobranca_agrupada) — não muda
├─ LEITORES   : o formulário só existe em Mensalidades (financeiro-ui-v104.mjs); o grupo salvo aparece em Financeiro, Régua e Portal — não muda
├─ PAPÉIS     : só quem tem o Financeiro (canFinanceiro) vê a tela
├─ QUEM REDESENHA : navegação, mudança de dados (escritorio.html), troca de mês e filtro, depois de salvar
└─ MESMA CLASSE : a lista da saída (CP316, feita); quatro listas só de leitura ainda fecham (catálogo E25)
```

## Mudança
`financeiro-ui-v104.mjs`: antes de trocar a tela, guarda se o «Editar grupo» está aberto e só os campos mudados (valor ≠ valor do servidor); depois de montar, devolve. O rascunho fica guardado entre redesenhos seguidos (o "Projetando…" no meio não o apaga). Ao salvar com sucesso, o que foi salvo deixa de ser rascunho e a tela mostra o servidor. `?v=` atualizado no escritório. Nenhum `window.*` novo.

## O que NÃO muda
O salvar, as validações, a transação e o documento do grupo.

## Prova
J169 pelo clique: vermelha no código anterior (1 de 6 falhou), verde no novo. Com J10, J29 (salva um grupo de verdade), J44, J46, J165 e J168: 33/33 no computador e 33/33 no celular. Captura do celular conferida.

## Risco
Rascunho esquecido: o que foi digitado e não salvo continua na tela até salvar ou recarregar a página (é o esperado). Rollback: `git revert`.

## Regra nº 1
- Catálogo: E25 (formulário fecha no redesenho), E18 (salvar continua com trava e releitura), E05 visto de passagem (nome de cliente sugerido no formulário)
- Ponta a ponta: todos os caminhos que redesenham Mensalidades passam pela mesma função; o salvar, o documento e quem lê o grupo conferidos e sem mudança
- Todos os clientes: o rascunho não depende de cliente nem de grupo; vale para qualquer grupo e qualquer mês
- Não volta: J169 no portão, nos dois tamanhos de tela, força o redesenho
- Saída pelo site: não precisa de botão; a tela devolve o que foi digitado sozinha
