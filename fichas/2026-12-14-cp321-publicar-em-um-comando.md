# CP321 — Padrão 2.0, etapa 3 de 6: publicação em um comando

Pedido original (Chris, 14/12): versão 2.0; regras e passo a passo que não dependam de leitura.
Unidade: 3 de 6 da 2.0 · Tipo: processo · Não muda o site.

## Caso
Publicar era uma lista lida a cada vez: esperar o CI, conferir que nada ficou pendente, merge squash, esperar o Pages, conferir o hash no ar, rodar os dois vigias, voltar a pasta ao main. Cada passo dependia de lembrar; um esquecido já deixou tela antiga no ar (T06) e merge quase com CI pendente.

## Árvore
```
RAIZ: a publicação era feita à mão, de memória
├─ COMANDO : .github/scripts/publicar-pr.mjs <PR> [--ok-rules]
│   ├─ recusa PR fechado; recusa firestore.rules sem --ok-rules (ok nominal do Chris)
│   ├─ espera as verificações EXIGIDAS pelo main (lidas da proteção do ramo), 2 leituras seguidas sem pendência; falha ou cancelada = para
│   ├─ falha no PREPARO da máquina do GitHub (baixar navegador, Java, dependências) não é do código: espera o resto terminar e repete só o que falhou, uma vez; falha nas jornadas para na hora
│   ├─ merge squash com --match-head-commit (se alguém mudou o PR no meio, recusa)
│   ├─ arquivos servidos pelo site: espera o Pages do commit e compara sha256 do main com o que o site entrega (6 tentativas)
│   ├─ roda vigia-operacao e vigia-liberacao e lê vermelhos/amarelos/travados
│   └─ volta a pasta ao main; imprime o RESUMO para o Chris; avisa se mexeu em functions-get (deploy segue com ok, workflow próprio)
└─ SEGUE IGUAL: CI, proteção do main, ok nominal de rules e functions
```

## Prova
- Rodado de verdade no PR #320 (CP319): esperou as 7 verificações, merge `c280963`, "nada do site mudou", vigias 0 vermelhos · 3 amarelos (os mesmos de antes) e 0 travados.
- PR #321 (CP320): a fatia celular b falhou no preparo (repositório da Microsoft respondeu 403 ao baixar o navegador). A 1ª versão parou sem publicar, certo, mas exigia repetir à mão. `falhaDePreparo` testada com esse job real (devolve o passo "Dependências do ensaio…") e sem link (devolve nada); a 2ª versão repetiu sozinha e publicou.
- `node --check` ok; `servidoNoSite` separa site de repositório (fichas, docs, .github, ensaio, functions-get e rules não contam como site).

## Risco
Se o GitHub mudar o texto do vigia, o resumo mostra "sem resumo" em vez de inventar número. Rollback: `git revert`.

## Regra nº 1
- Catálogo: T14 nova (passo de publicação esquecido); T15 nova (falha de preparo da máquina do GitHub parecia falha do código); T06 ganha a conferência automática do hash
- Ponta a ponta: CI → merge → Pages → hash no ar → vigias → pasta no main, num comando só
- Todos os clientes: não depende de cliente; vale para todo PR
- Não volta: o comando recusa merge com verificação pendente, falha, PR mudado ou rules sem ok
- Saída pelo site: não se aplica (processo); se o comando parar, ele diz o motivo e o PR fica aberto, nada se perde
