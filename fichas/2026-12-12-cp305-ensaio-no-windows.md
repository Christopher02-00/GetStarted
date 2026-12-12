# CP305 — O portão de jornadas roda no Windows

Pedido original (Chris, 12/12): "troquei de computador, vim do Mac para o Windows. Então você precisa fazer uma verificação completa […] tudo funcionando 100%."
Unidade: 1 de 1 · Tipo: erro (ferramenta de teste; o site não muda)

Sintoma: `node ensaio/rodar.mjs` para no Windows antes da primeira jornada.
Causa-raiz: `ensaio/rodar.mjs` importava cada jornada pelo caminho do disco (`import(path.join(dirJ, f))`). No Windows o caminho começa com `C:\` e o Node só aceita `file://`.

Árvore: `ensaio/rodar.mjs` é chamado pelo `ensaio-jornadas.yml` (CI, Linux) e à mão. Não é lido por site, Functions ou rules.
Mudança: `import(pathToFileURL(path.join(dirJ, f)).href)`, o mesmo padrão de `ensaio/lib/chegada.mjs`.
O que NÃO muda: site, Functions, rules, dados e a lista de jornadas.

Prova: no Windows, J01 + J162 15/15, portão verde, sem nenhum ajuste por fora. Contraprova: o `rodar.mjs` do `main`, no mesmo PC, falha ao importar a J01. A bateria inteira (Linux) roda no CI do PR.
Risco residual: no Windows só J01 e J162 foram rodadas com esta versão; as demais seguem provadas no CI.
