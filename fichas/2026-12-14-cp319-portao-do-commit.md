# CP319 — Padrão 2.0, etapa 1 de 6: portão automático no commit

Pedido original (Chris, 14/12): versão 2.0 de todo o trabalho; "tudo que exista aqui hoje de regra (...) não exija e não dependa de leitura, nunca".
Unidade: 1 de 6 da 2.0 · Tipo: processo · Não muda o site.

## Caso
As regras de commit viviam só no texto (CLAUDE.md, AGENTS.md, catálogo T07–T09): `?v=` do módulo, marcas de conflito, nome de modelo na mensagem, `calendario.html` = `calendarios.html`, `window.*` novo, arquivo proibido no repositório público. Ninguém conferia por máquina. Em 12/12 um conflito quase passou (T07) e um commit com nome de modelo só foi parado pela ferramenta (T09).

## Árvore
```
RAIZ: regra de commit sem conferência automática
├─ LOCAL  : .githooks/pre-commit e commit-msg → .github/scripts/portao-commit.mjs; o ensaio liga o core.hooksPath sozinho
├─ GITHUB : qa-get.yml, job da regra-principal (todo PR): autoteste + conferência do PR (arquivos, linhas novas, mensagens)
├─ LEITORES: só quem commita e o CI; o site, o servidor e o banco não mudam
└─ MESMA CLASSE: regra-principal (ficha e catálogo) já fazia isso para a regra nº 1; o portão segue o mesmo formato
```

## Mudança
- `.github/scripts/portao-commit.mjs`: confere arquivo proibido, nome de modelo, conflito, credencial, `window.*` novo (fora do ensaio e dos scripts), sintaxe dos `.mjs`/`.js`, todo `?v=` de todo HTML contra o arquivo, e os dois calendários. 18 casos de autoteste.
- `.githooks/`: os dois ganchos. `ensaio/rodar.mjs` liga o `core.hooksPath` (fora do CI).
- `qa-get.yml`: dois passos no job da regra-principal.

## Prova
- Autoteste: 18/18.
- No repositório inteiro de hoje: nada a barrar (sem falso positivo nos `?v=` e nos calendários).
- Contraprova: módulo mudado sem `?v=` novo → barrado; mensagem com nome de modelo → barrada.

## Risco
Falso positivo barra um commit bom: a mensagem diz o arquivo e o motivo; corrige-se o portão (com autoteste novo), nunca se pula. Rollback: `git revert`.

## Regra nº 1
- Catálogo: T07 (conflito), T08 (arquivo alheio), T09 (nome de modelo) e a família nova T12 (regra só no texto)
- Ponta a ponta: commit local, mensagem, PR no GitHub; site, servidor e banco não mudam
- Todos os clientes: a conferência não depende de cliente; vale para todo arquivo e todo PR
- Não volta: autoteste com controles vermelhos roda em todo PR, e o portão roda em todo commit
- Saída pelo site: não se aplica (processo); a mensagem do portão diz o arquivo e o que fazer
