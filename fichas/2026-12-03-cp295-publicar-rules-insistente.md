# CP295 — Publicar as regras sem travar no 503 (insistência de até 4 h 30)

Pedido (Chris, 03/12): enxugar as regras para a publicação não voltar a travar com 503.

## Medição (03/12, só `:test`, sem publicar)
- O arquivo inteiro (121 KB) compila no limite do prazo do Google.
- Hoje passou ~1 em cada 3 tentativas: 4,4 s ok; 5,7–6,5 s deram 503.
- O peso é a regra de gravação de `postagens`, ligada a ~14 fluxos da tela (incluindo a aprovação do cliente, com 22 mil caracteres de lógica).
- Fechar essa regra pede levar esses fluxos para o servidor. A parte 1 está no PR #288 (CP294).

## Mudança
- `.github/scripts/publicar-rules.mjs`:
  - sai o `:test` separado; criar o ruleset já compila e recusa erro com 400, e o CI valida no emulador;
  - cada chamada insiste até 4 h 30, com espera de 30 s a 3 min e o token renovado;
  - erro não transitório para na hora.
- `.github/workflows/publicar-rules.yml`: o job passa de 45 min para 300 min.

## O que NÃO muda
O conteúdo das regras e o momento da publicação (merge no main). O site já não trava com regra atrasada (PR #275).

## Prova
- Sintaxe ok.
- Comportamento real: só numa publicação de verdade. Na próxima mudança de regras, conferir o log ("ok na tentativa N").
