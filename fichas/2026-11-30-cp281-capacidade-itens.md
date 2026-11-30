# cp281-capacidade-itens — itens do gráfico ajustados à função real de cada pessoa
Pedido (Chris, 30/11/2026, palavras dele): "Da amanda vamos adicionar o que mais vale pra ela que é resolver os problemas sozinha sem eu operando junto / Cecília não posta story colcoar para ela reuniões mal marcadas ou datas mal marcas com clientes ou esquecidas e até mesmo sobre os avisos que vão do calendário pra ela organizar com a equipe e clientes / Editores também adicionar responder a equipe / Colcoar lá com sequência de vídeos ruins com várias correções de clientes ou meu e também sequência de vídeos aprovados bons / Nathan e Luís são fimamkers não editores precisamos focar bem na qualidade da entrega e no resultado dos vídeos deles"
Unidade: U1 de 1 · Tipo: ajuste (sobre o CP279/CP280, no ar)

Mudança (só `gs-capacidade-cp279.mjs` + hash nos imports):
- Amanda (Gestão): acerto de destaque "Resolveu o problema sozinha, sem o Chris operando junto" +10.
- Cecília (Produção e postagens): sai "Story do dia não publicado". Entram:
  - erro "Reunião ou data com cliente mal marcada ou esquecida" (R$ 30);
  - erro "Aviso do calendário sem organizar com a equipe e o cliente" (R$ 30);
  - acerto "Organizou com a equipe e os clientes os avisos do calendário" +5.
- Editores (Helo, João Victor):
  - acerto "Respondeu a equipe rápido" +5 (o erro "Não respondeu a equipe no dia" já existe para todos);
  - acerto "Sequência de vídeos aprovados bons" +10;
  - erro "Sequência de vídeos ruins, com várias correções do cliente ou do Chris" (R$ 60).
- Filmmakers (Nathan e Luís):
  - **o Nathan passa a ser só Filmagem no gráfico** (sai Edição);
  - acertos "Sequência de vídeos aprovados bons" +10 e "Vídeo com ótimo resultado: alcance ou engajamento acima da média do cliente" +10;
  - erro "Sequência de vídeos ruins, com várias correções do cliente ou do Chris" (R$ 60).
- **O que NÃO muda:** `usuarios_equipe`, a fila de edição, `EDITORES_*` e o papel do Nathan no resto do Escritório (lá ele continua podendo editar). O "só filmmaker" vale apenas para os itens do gráfico. Mudar o papel dele no sistema seria outra unidade, que exige o ok do Chris.
- Rules, Functions e dados: sem mudança (os valores 5/10/20 já são aceitos). O lançamento antigo de "Story" (se houver no treino) continua no histórico, com o texto gravado nele.

Testes: na J146, o caso 3 passa a usar "Não respondeu a equipe no dia" (−5, comum a todos) no lugar do story. O caso 10 é novo, vermelho antes e verde depois: Cecília sem story e com os itens de reunião/aviso; Amanda com "resolveu sozinha" (visto pelo Chris); Helo com responder e sequência; Nathan só com itens de Filmagem, com sequência e resultado. Rodar `--movel` também.
