# CP315 — Botão "Escolher a saída correta" no Financeiro, para qualquer cliente

Pedido original (Chris, 12/12): "Pode criar", depois de "para ser consertado sem necessitar de você, mas sim apenas pelo site com os botões do site".
Unidade: 1 de 1 · Tipo: novo · Ok nominal do Chris para o botão gravar a escolha.

## Caso
Duas saídas datadas diferentes do mesmo cliente travam parte do Financeiro. O aviso aparecia sem botão. Só havia conciliação escrita para um cliente (V106). Em produção, em 12/12, nenhum cliente está nesse estado.

## Árvore
```
RAIZ: duas ou mais saídas datadas e ativas em clientes_encerrados para o mesmo cliente
├─ ESCRITORES : Central (registrar, revisar, adiar, reativar), V105/V106, e agora a escolha CP315
├─ LEITORES   : Financeiro, Mensalidades, Régua, Contratos (mesmo aviso); Central (Revisar saída); servidor (saída efetiva)
├─ PAPÉIS     : só o Chris escolhe; a Amanda vê em Contratos quem resolve
├─ RULES/FUNCTIONS : não mudam (a gestão já grava clientes_encerrados e clientes_config)
└─ EFEITO     : o aviso some; a saída escolhida aparece no mês; "Revisar saída" volta a abrir
```

## Mudança
`financeiro-saida-cp315.mjs`, ligado ao aviso que já existe. Abrir a lista não grava. Confirmar relê tudo no servidor, compara na transação (assinatura de chaves ordenadas) e grava só: `saidaAtivaId` na ficha e soft-delete das outras, com o estado anterior em `escolhaSaidaCp315`. Trava antes do primeiro `await`; releitura depois.

## O que NÃO muda
Contrato, mensalidades e a saída escolhida. O sistema não sugere nem escolhe. Invariantes V106 mantidos; a conciliação antiga continua como recibo.

## Prova
J168 pelo clique: vermelha no código anterior, verde no novo. Com J10, J16, J29, J44, J46, J72, J73, J163 e J165 a J167: 55/55 no computador e 55/55 no celular.

## Risco
Escolha errada: a saída escolhida se corrige em "Revisar saída"; as outras ficam no histórico com o estado anterior. Rollback do código: `git revert`.

## Regra nº 1
- Catálogo: E01 (travado sem saída), E03 (botão citado existe), E06, E08, E17 (comparação) e E18 (clique duplo)
- Ponta a ponta: as cinco telas que mostram o aviso, a Central depois da escolha, o servidor e as regras do banco conferidos
- Todos os clientes: nenhum nome na regra; três clientes de teste diferentes; nenhum caso real hoje
- Não volta: J168 no portão, nos dois tamanhos de tela
- Saída pelo site: «Escolher a saída correta»; outros avisos do Financeiro ainda sem botão ficam na lacuna E24 do catálogo
