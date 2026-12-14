# CP320 — Padrão 2.0, etapa 2 de 6: um PR por correção

Pedido original (Chris, 14/12): versão 2.0; "quando isso vai terminar (...) não to gostando disso" sobre a espera.
Unidade: 2 de 6 da 2.0 · Tipo: processo · Não muda o site.

## Caso
Cada correção virava dois PRs: o conserto e, depois de publicado, outro só para marcar "no ar" na PASSAGEM. O segundo rodava a bateria inteira de jornadas (~1 h) sem mudar nenhuma linha de código. Medido na CP318: PR do conserto 1 h 02, PR do documento 1 h 01.

## Árvore
```
RAIZ: a bateria roda em todo PR, mesmo só de documento; e o "no ar" exigia um PR próprio
├─ ROTINA  : ensaio-jornadas.yml — job novo "o que mudou"; as verificações exigidas mantêm o mesmo nome e passam na hora quando só muda documento
├─ CÓDIGO  : nenhum código do site, do servidor ou do ensaio lê .md (grep conferido)
├─ SEGUE IGUAL: push no main, agenda diária e todo PR com código rodam a bateria inteira; qa-get (regra-principal, portão do commit) roda sempre
└─ PASSAGEM: a linha da unidade entra no próprio PR, escrita "vale/no ar com o merge"; a conferência no ar vai na mensagem ao Chris (sem PR extra)
```

## Mudança
`ensaio-jornadas.yml`: job `mudanca` (lista os arquivos do PR; só documento = `fichas/`, `.claude/docs/`, `.claude/skills/` ou `.md`); os passos de `jornadas` e `cobertura` só rodam quando há código.

## Prova
- Regra testada em 7 listas: só documento pula; código, rotina do GitHub e lista vazia rodam.
- YAML lido pelo parser: 3 jobs, todos os passos de jornadas e cobertura condicionados.
- Prova real: o próprio PR desta unidade tem rotina (`.yml`), então roda a bateria inteira; o próximo PR só de documento mostra os minutos.

## Risco
Arquivo `.md` que um dia vire entrada de código pularia a bateria: o portão desta regra está escrito aqui e no catálogo (T13). Rollback: `git revert`.

## Regra nº 1
- Catálogo: T13 nova (PR só de documento rodava a bateria e o "no ar" exigia PR extra); T01 e T04 não mudam
- Ponta a ponta: as 7 verificações exigidas pelo main continuam com o mesmo nome; push no main e agenda rodam tudo
- Todos os clientes: não depende de cliente; vale para todo PR
- Não volta: a decisão fica no log do job "o que mudou", com a lista de arquivos, em todo PR
- Saída pelo site: não se aplica (processo); se a bateria precisar rodar num PR de documento, basta incluir qualquer arquivo de código
