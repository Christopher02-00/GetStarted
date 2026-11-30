# cp279-grafico-capacidade — gráfico mensal de capacidade de cada funcionário, ligado ao bônus de R$ 300
*Proposta (com teste animado) aprovada pelo Chris em 30/11/2026: "Aprovo como está" — vale tudo o que foi recomendado.*

Pedido original (Chris, 30/11/2026): gráfico de capacidade individual por funcionário; Chris e Amanda lançam acertos, erros e anotações; bônus R$ 300/mês; ciclo 15→15 (1º: 15/12/2026 → 15/01/2027); começa zerado; acerto sobe, erro desce; 100% = R$ 300; erro definitivo, visível, valor escolhido pelo Chris; tela simples, bonita, animada, à prova de erro.

Unidades:
- U1 (novo) — registro dos lançamentos + regras do Firestore (coleção nova, só criação, nada se apaga). **Exige ok nominal (rules).**
- U2 (novo) — aba "Capacidade" no Escritório: painel da gestão (lançar em 3 toques) + "Meu gráfico" de cada pessoa.
- U3 (novo) — link individual (`capacidade.html`, entra com o Google da pessoa, mostra só o gráfico dela).
- U4 (depois, opcional) — acertos automáticos a partir do que o sistema já sabe (vídeo entregue no prazo, postagem no dia…).

Caso real / precedente: "Desafio do Mês" (gs-desafios-i99) saiu em 26/11 (LZ3b) por desuso — parado desde 02/10. Causa: dava trabalho lançar. → Regra de desenho: lançar = escolher pessoa → tocar o item → confirmar (≤ 3 toques, sem digitar).

Equipe ativa (código: `EMAIL_PARA_PESSOA_EQUIPE`, PASSAGEM §2): Amanda (gestora), Cecília (produção/coordenação), Helo e João Victor (editores), Nathan (editor + filmmaker), Luís (filmmaker), Yas (artes). Desligadas: Gabrielle, Fernanda, Júlia (REGRAS_VIGENTES 08/11) — o pedido citava Fernanda/Júlia; ficam de fora.

Árvore:
```
RAIZ: coleção nova capacidade_lancamentos/{id} (imutável) + capacidade_config/{ciclo} (valores e lista)
├─ ESCRITORES  : só Chris e Amanda (ae()); erro com valor fora da tabela = só Chris (ab()); ninguém atualiza nem apaga
├─ LEITORES    : aba Capacidade (gestão vê todos; pessoa vê só os seus) + capacidade.html (só os seus)
├─ HUMANOS     : Chris, Amanda (lançam/veem tudo); Cecília, Helo, João Victor, Nathan, Luís, Yas (veem o seu)
├─ RULES       : bloco novo antes de match/{AC}/{AE}; create-only; pessoa lê onde pessoaEmail==auth.email; ~1,5 KB (rules 123/256 KB)
├─ AUTOMAÇÕES  : nenhuma no v1 (sem listener: getDocs ao abrir — custo ~30 leituras por abertura)
├─ LEGADO      : nenhum (coleção nova); desafios_ciclos/funcionario_do_mes não são reaproveitados (telas já saíram)
└─ COLATERAL   : menu lateral (VISIBILIDADE_POR_FUNCAO, ITENS_CONTROLADOS, DIA_A_DIA); isolamento: painel de lançar não existe no DOM de quem não é gestão
```
Todos os ramos: ação nova (só escrita direta com rules, sem callable) ✅ · papéis ✅ · contêiner visível na aba ✅ · mensagens apontam para botões que existem ✅ · estado que trava: ciclo fechado não aceita lançamento (mensagem diz "lance no ciclo atual") ✅ · outros produtores: nenhum ✅ · financeiro: não toca coleções financeiras nem salários.

Cálculo (proposta): ver PROPOSTA abaixo e artefato. 1 ponto = 1% = R$ 3. Bônus = R$ 300 × min(acertos, 100)% − soma dos descontos (nunca abaixo de R$ 0). Acerto além de 100% não apaga erro.
Testes: J146 (gestão lança acerto/erro/anotação; erro não some; pessoa vê só o seu; outra pessoa não lê; ciclo 15→15 correto em 14/01, 15/01, 16/01) — vermelha antes, verde depois; `--movel` (tela nova).
Risco residual: depende da gestão lançar acertos com regularidade (mitigado pelo lembrete semanal opcional e pela U4).

Decisões do Chris (30/11, "Aprovo como está" = recomendações):
1. Valores: semana em dia +15 (até 4 por ciclo), acerto +5, destaque +10; erro leve −5 (R$ 15), médio −10 (R$ 30), grave −20 (R$ 60).
2. A Amanda lança erro com o valor da tabela; o Chris recebe um aviso na hora (demanda "Capacidade: erro lançado…"). Só o Chris muda o valor.
3. A pessoa vê tudo: item, motivo e quem lançou.
4. A Amanda também tem gráfico; só o Chris lança para ela.
Interpretação registrada: antes de 15/12 o ciclo é "treino" (aparece, não vale bônus) — permite a gestão treinar e a jornada rodar hoje.
Mudança: `gs-capacidade-cp279.mjs` (cálculo + tela), `escritorio.html` (item universal navCapacidade, view-capacidade, irPara, abrir/fechar), `capacidade.html` (link, só leitura), `firestore.rules` (bloco novo no lugar do bloco morto de `desafios_ciclos`, tela removida no LZ3b em 26/11: compensa o teto de 256 KB compilado).
O que NÃO muda: Financeiro, salários, demandas (só ganha o aviso ao Chris pelo `criarAvisoParaGestao` que já existe), Functions.
