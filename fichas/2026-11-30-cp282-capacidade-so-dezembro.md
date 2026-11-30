# cp282-capacidade-so-dezembro — o gráfico mostra só os ciclos de dezembro de 2026 em diante
Pedido (Chris, 30/11/2026, palavras dele): "E outra, meses antigos como novembro para trás não precisam estar lá apenas dezembro pra frente"
Unidade: U1 de 1 · Tipo: ajuste (sobre CP279–CP281, no ar)

Mudança (só `gs-capacidade-cp279.mjs` + hash nos imports, mais o gancho de ensaio nas duas páginas):
- A escolha de ciclos começa no primeiro ciclo de verdade, `2027-01` (15/12/2026 → 14/01/2027). A seta "‹" fica desligada nele e o ciclo de treino (15/11 → 14/12) some da tela.
- Antes de 15/12, a tela abre direto no primeiro ciclo (vazio) com o aviso "O primeiro ciclo começa em 15/12/2026. Os lançamentos abrem nesse dia." O painel de lançar não aparece até lá (a regra "só o ciclo atual" já existia).
- **O que NÃO muda:** nenhum dado é apagado. O que foi lançado no treino continua no banco, só não aparece na tela. Rules, Functions e dados também não mudam.
- Ensaio: `?capPrimeiro=AAAA-MM` só vale em `127.0.0.1?ensaio=1` (inerte em produção). Ele deixa a J146 lançar no ciclo de hoje antes de 15/12.

Testes: a J146 ganha o caso 11, vermelho antes e verde depois: sem o gancho, Chris no Escritório e Cecília no link não veem ciclo anterior a 15/12/2026, e "‹" fica desligada. Os casos 1–10 rodam com o gancho. Rodar `--movel` também.
