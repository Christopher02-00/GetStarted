# CP316 — A lista «Escolher a saída correta» continua aberta quando o Financeiro se redesenha

Pedido original (Chris, 13/12): "piublique o docmuento". O PR de documentos (314) ficou vermelho: a J168 falhou na metade "desktop a".
Unidade: 1 de 1 · Tipo: correção · Só tela. Nada grava, nenhum dado muda.

## Caso
A captura da falha mostra o Financeiro redesenhado entre o caso 1 e o caso 2, com a lista que o Chris tinha aberto já fechada. O clique seguinte caiu numa tela que estava sendo trocada. Não era defeito do teste: qualquer mudança nos dados financeiros (mensalidade, extra, saída) redesenha o Financeiro, e o Chris perderia a lista aberta no meio da escolha.

## Árvore
```
RAIZ: o Financeiro troca o HTML inteiro a cada dado novo; <details> nasce fechado
├─ ESCRITORES : nenhum (só estado da tela)
├─ LEITORES   : o aviso SAIDA_DUPLICADA_DIVERGENTE em Financeiro, Mensalidades, Régua e Contratos (mesmo módulo)
├─ PAPÉIS     : só o Chris tem a lista; a Amanda vê o texto sem botão (não muda)
├─ QUEM REDESENHA : renderFinanceiro pela navegação, pelas mudanças de dados (escritorio.html, mudouI104) e depois de cada gravação
└─ MESMA CLASSE : «Editar grupo», comprovantes, cobrados hoje, próxima competência e recebidos do mês também fecham (catálogo E25, lacuna)
```

## Mudança
`financeiro-saida-cp315.mjs`: guarda, por cliente, se a lista está aberta (evento `toggle`, ouvinte delegado único) e redesenha com `open`. Versões `?v=` atualizadas no financeiro-ui e no escritório. Nenhum `window.*` novo.

## O que NÃO muda
A escolha, a releitura, a transação e o que grava (CP315). Os outros avisos.

## Prova
J168 caso 1b: marca a lista, chama o mesmo redesenho que um dado novo provoca e confere que o elemento foi trocado e continua aberto. Vermelho no código anterior (aberta: false), verde no novo. Com J10, J16, J29, J44, J46, J72, J73, J163 e J165 a J168: 56/56 no computador e 56/56 no celular.

## Risco
A lista aberta numa tela aparece aberta também nas outras três que mostram o mesmo aviso. Inofensivo. Rollback: `git revert`.

## Regra nº 1
- Catálogo: E25 (nova: lista aberta fecha sozinha no redesenho), T04 (clique em tela que está sendo trocada), E24 (o botão que esta lista oferece)
- Ponta a ponta: o módulo é o único que monta a lista, nas quatro telas que mostram o aviso; quem chama o redesenho conferido no escritório e no financeiro-ui
- Todos os clientes: a lista é guardada por cliente, sem nome na regra; as outras cinco listas do Financeiro ficam na lacuna E25 com o próximo passo
- Não volta: J168 caso 1b força o redesenho no portão, no computador e no celular
- Saída pelo site: não precisa de botão; a lista volta aberta sozinha
