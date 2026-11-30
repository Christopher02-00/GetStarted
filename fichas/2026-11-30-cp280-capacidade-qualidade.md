# cp280-capacidade-qualidade — Yas fora do gráfico; qualidade da entrega de editores e filmmakers
Pedido (Chris, 30/11/2026, palavras dele): "A Yas não precisa ela não está na equipe mais. Dos editores e filmakers precisamos focar na qualidade da entrega deles também dentro do gráfico. Respondendo suas perguntas sim para tudo"
Unidade: U1 de 1 · Tipo: ajuste (sobre o CP279, no ar desde 30/11, PR #257)
"Sim para tudo" = as 4 decisões do CP279, que já estão no ar como recomendado. Nada muda.

Mudança (só `gs-capacidade-cp279.mjs` + hash nos imports):
- A Yas sai da lista `EQUIPE` do gráfico. Não ganha cartão, ninguém lança para ela, e na aba ela vê "Você não participa do Gráfico de Capacidade".
- **O que NÃO muda:** `usuarios_equipe`, login, menus e qualquer outra parte do sistema da Yas (ela não é desligada aqui; desligar é decisão separada). Nenhum lançamento é apagado: nunca houve lançamento para ela.
- Editores (Helo, João Victor, Nathan) e filmmakers (Luís, Nathan) ganham um grupo próprio, "Qualidade da entrega", que aparece logo depois dos itens comuns:
  - Edição, acertos: qualidade da entrega (corte, ritmo, cor, áudio e legendas no padrão do cliente) +5; conferiu tudo antes de enviar (texto, nomes, logo, formato) +5.
  - Edição, erros: qualidade abaixo do padrão (corte, cor, áudio ou legenda) R$ 30; formato ou exportação errada R$ 15.
  - Filmagem, acertos: qualidade da captação (enquadramento, foco, luz e áudio limpos) +5; takes de apoio suficientes para a edição +5.
  - Filmagem, erros: captação abaixo do padrão (tremido, enquadramento ou luz) R$ 30; faltaram takes de apoio R$ 15.

Rules: sem mudança (itens novos usam os valores já aceitos: acerto 5, erro 5/10). Functions e dados: sem mudança.
Árvore: RAIZ `EQUIPE`/`ITENS` do módulo → LEITORES: aba Capacidade e `capacidade.html` (mesmo módulo) → HUMANOS: Chris e Amanda (cartões e itens), Yas (mensagem), editores e filmmakers (veem os itens novos no histórico) → COLATERAL: nenhum fora do módulo.
Testes: J146 ganha o caso 8 (vermelho antes, verde depois): a Yas fora dos cartões; Helo e Luís com o grupo "Qualidade da entrega"; Amanda lança um acerto de qualidade para a Helo; a Yas vê "não participa". Rodar `--movel` também.
