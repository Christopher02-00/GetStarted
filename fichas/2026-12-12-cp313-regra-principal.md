# CP313 — Regra nº 1 na raiz e catálogo único de erros

Pedido original (Chris, 12/12): "todo pedido, correção ou qualquer coisa que for feita … você vai fazer de maneira ampla, do início ao fim, de uma ponta do código à outra … catalogando todos eles … nunca algo localizado … trazendo para todos os clientes … para ser consertado … apenas pelo site com os botões do site"; "catalogar isso daqui na raiz, como as principais regras indiscutíveis".
Unidade: 1 de 1 · Tipo: novo (processo; nada do site muda)

## Caso real
O conhecimento dos erros estava espalhado: `AGENTS.md`, retrospectiva de 19/11, famílias do Raio-X e 190 fichas. Não havia uma lista única com a causa, os outros lugares atingidos e a saída pelo site. Nada conferia se ela era lida ou atualizada.

## Mudança
- `CLAUDE.md`: a regra vem antes de tudo e o catálogo é importado (`@`), então os dois carregam sozinhos em toda conversa.
- `.claude/docs/CATALOGO_DE_ERROS.md`: 23 famílias do site e 9 de teste e publicação, com causa, outros lugares, proteção e saída pelo site.
- `AGENTS.md`, `REGRAS_VIGENTES.md`, `MAPA_DA_OPERACAO.md` e as 5 skills apontam para a regra; a ficha ganhou o bloco "Regra nº 1".
- `.github/scripts/regra-principal.mjs` + `qa-get.yml`: o PR de código sem ficha completa ou sem catálogo fica vermelho; botão citado que não existe no site também.

## O que NÃO muda
Uma mudança por PR, ok do Chris onde é exigido, testes verdes antes do merge. O teste confere que o registro existe e está preenchido; a qualidade da verificação continua sendo trabalho de quem faz.

## Regra nº 1
- Catálogo: criado neste pedido; E03 (botão inexistente) virou conferência automática do próprio catálogo
- Ponta a ponta: raiz, regras de engenharia, mapa, 5 skills, modelo de ficha e teste do GitHub conferidos
- Todos os clientes: a regra e o catálogo valem para qualquer cliente; a lacuna da família da Zeiss ficou registrada em E08
- Não volta: autoteste com 8 controles, 5 deles de recusa
- Saída pelo site: 11 botões citados no catálogo, todos conferidos no código
