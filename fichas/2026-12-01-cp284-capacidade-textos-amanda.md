# cp284-capacidade-textos-amanda — valores mais claros, Amanda vê o próprio gráfico, itens novos (Amanda e editores)
Pedido (Chris, 30/11–01/12/2026, palavras dele): "No sistema novo de capacidade organizar melhor oq é cada valor ali ficou meio confuso me apresentar as propostas de texto antes e também reabrir o da Amanda vamos deixar ela novamente lá e pensar em mais coisas para colocar para ambos como a que vou deixar abaixo / Adicionar na tabela para métrica de valor a mais dos editores o fato deles editarem os vídeos também que chegam às vezes meio complicados se entender com a criatividade terem criatividade na hora das músicas textos interativos com foco em vira do vídeo em si e também na parte de colorimetria dos vídeos que estão meio fracos"
Ajuste dele na proposta (01/12): "Vamos tirar aquilo do calendário aprovado pelo cliente, porque isso daí sempre tem mudança. Adicionar para gerenciamento de equipe, também coisas que envolvem gerenciamento de equipe para ela e resolvimento de problemas." · "O resto está aprovado, pode seguir."
Unidade: U1 de 1 · Tipo: ajuste (sobre CP279–CP283, no ar)

Mudança (só `gs-capacidade-cp279.mjs` + hash nos imports):
1. Textos (aprovados):
   - todo valor aparece em % e R$: "+5% (+R$ 15)" / "−5% (−R$ 15)";
   - "Seu bônus até agora" / "Bônus de <pessoa> até agora" com o %;
   - "Faltam R$ X para o máximo do mês";
   - "Máximo possível agora: R$ X (perdeu R$ Y em erros)" / "Máximo possível: R$ 300";
   - "Semanas em dia: N de 4 (cada uma vale +15% = R$ 45)";
   - linha fixa "Cada 1% = R$ 3. Acertos somam até 100% (R$ 300). Erro desconta e não volta.";
   - "Total de bônus da equipe neste ciclo (até agora)".
2. Amanda: caso real lido no código. O Chris via e lançava para ela, mas ela, sendo da gestão, só via os cartões dos outros e nunca o próprio gráfico. Agora o cartão "Meu gráfico" vem primeiro, para ela ler, no Escritório e no link. Lançar para ela continua só com o Chris (rules e tela).
3. Amanda, gestão de equipe e resolver problemas:
   - acertos: +10 cliente elogiou; +5 equipe organizada no dia; +5 destravou alguém da equipe que estava parado; +5 deu retorno claro à equipe e acompanhou até resolver; +5 antecipou um problema antes de virar atraso. Continua o +10 "resolveu sozinha";
   - erros: −5 precisou do Chris para resolver algo da função dela; −10 equipe sem direção (tarefa parada sem dono ou sem prazo); −10 problema conhecido sem resolver nem avisar;
   - "calendário aprovado sem ajuste" **não entra**.
4. Editores:
   - acertos: +10 material difícil bem editado; +10 criatividade (música e textos interativos que fazem a virada do vídeo); +5 colorimetria caprichada;
   - erro: −10 colorimetria fraca;
   - criatividade fica só como acerto.
Rules, Functions e dados: sem mudança (valores 5/10 já aceitos).
Testes: a J146 ajusta o caso 1 (a Amanda vê o próprio cartão primeiro) e ganha o caso 12, vermelho antes e verde depois:
- a Amanda vê "Meu gráfico" com o erro que o Chris lançou e sem painel de lançar;
- os textos novos estão na tela;
- os itens novos da Amanda e da Helo aparecem, e o do calendário aprovado não.
Rodar `--movel` também.
