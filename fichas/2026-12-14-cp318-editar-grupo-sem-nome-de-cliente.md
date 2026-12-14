# CP318 — «Editar grupo» sem nome de cliente escrito no código

Pedido original (Chris, 14/12): "Sim, troque", sobre o E05 visto de passagem na CP317.
Unidade: 1 de 1 · Tipo: correção · Só tela. Nenhum dado muda.

## Caso
O formulário «Editar grupo» (Mensalidades) trazia três nomes de cliente escritos no código: o exemplo do pagador era o slug de um cliente, o exemplo das empresas era o slug de outro, e o nome do grupo vinha **preenchido** com o nome de um grupo real quando o servidor não tinha nome. Quem salvasse um grupo novo sem mexer no nome gravaria o nome do grupo de outro cliente. A J170 no código anterior mostra isso: o exemplo do pagador é um cliente cadastrado e o nome na tela não vem do servidor.

## Árvore
```
RAIZ: valores fixos de cliente no HTML do formulário (financeiro-ui-v104.mjs)
├─ ESCRITORES : salvarCobrancaAgrupadaV104 — já gravava "Cobrança agrupada" com o nome vazio; não muda
├─ LEITORES   : o grupo salvo aparece em Financeiro, Régua e Portal pelo nome gravado — grupos já salvos não mudam
├─ PAPÉIS     : só quem tem o Financeiro vê o formulário
└─ MESMA CLASSE : o painel antigo de correção V103 (WhatsApp de cobrança) cita clientes pelo nome — anotado no catálogo (E05), fora desta unidade
```

## Mudança
`financeiro-ui-v104.mjs`: exemplos neutros (`slug-do-pagador`, `slug-da-empresa = 750`), o nome do grupo mostra só o do servidor e tem o exemplo "Cobrança agrupada" (o mesmo que o salvar grava quando fica vazio). `?v=` atualizado. A J29, que salvava um grupo contando com o nome preenchido pelo código, agora digita o nome, como a pessoa faz.

## O que NÃO muda
O salvar, as validações, o documento e os grupos já salvos.

## Prova
J170 pelo clique: vermelha no código anterior (2 de 6 falharam), verde no novo. Com J10, J29, J30, J44, J46, J165, J168 e J169: 41/41 no computador e 41/41 no celular.

## Risco
Grupo novo salvo sem nome passa a se chamar "Cobrança agrupada" (antes levava o nome de um grupo real). Rollback: `git revert`.

## Regra nº 1
- Catálogo: E05 (condição ou texto pelo nome do cliente), E02 (o salvar e a tela usam o mesmo nome padrão)
- Ponta a ponta: formulário, salvar, documento e os leitores do grupo (Financeiro, Régua, Portal) conferidos; só o formulário muda
- Todos os clientes: a J170 confere os exemplos contra todos os clientes cadastrados no ensaio, não contra um nome
- Não volta: J170 no portão, nos dois tamanhos de tela
- Saída pelo site: não precisa de botão; o nome do grupo se edita no próprio «Editar grupo»
