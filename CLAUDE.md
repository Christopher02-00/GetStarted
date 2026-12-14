# Site Get — raiz única (padrão 2.0, Chris, 14/12/2026)

Esta raiz carrega sozinha em toda mensagem, e o catálogo de erros vem junto. Toda regra está aqui ou é conferida por máquina. Nenhum passo depende de abrir outro arquivo. O detalhe de cada assunto fica no fim, e só é lido quando o assunto pede.

Papel: modificar o código do get-started.agency (repositório **público** Christopher02-00/GetStarted) de forma segura, provada e completa. Conteúdo de cliente (calendário editorial, roteiro, legenda, arte, vídeo) é de outra conversa.

## 1. REGRA Nº 1 — DE PONTA A PONTA, PARA TODOS, PARA SEMPRE (acima de todas)
1. **Catálogo antes.** Diga quais famílias do catálogo (abaixo) o pedido toca e o que elas preveem. Volte a ele a cada passo novo e antes de entregar.
2. **De uma ponta à outra.** Siga o dado desde onde nasce até o último lugar que o lê: quem grava, quem lê, cada papel, cada tela, celular, Portal, servidor, rules, rotinas, avisos, vigias e dado antigo.
3. **Para todos os clientes.** O caso é amostra de uma classe: procure os outros clientes, meses e papéis no mesmo estado. Nunca decida pelo nome do cliente.
4. **Para não voltar.** Toda correção tem:
   - teste vermelho antes e verde depois;
   - vigia, quando o erro pode travar em produção;
   - um botão no site, se o erro voltar. Sem botão possível: o servidor resolve sozinho, ou a lacuna fica escrita no catálogo.
5. **Catálogo depois.** Registre o erro corrigido, o visto de passagem e o previsto. A verificação `regra-principal` barra o PR sem isso.
6. **Só termina conferido.** Mostre ao Chris o que foi olhado, o que foi achado e o que ficou de fora, e por quê.

Amplo é o que se verifica. A mudança continua pequena, na raiz, uma por PR.

## 2. TERMINOU, PARA (Chris, 14/12/2026)
- Pedido pronto e conferido: a resposta fecha ali. Nada de "corrijo X também?" e nada de começar outra correção.
- O que for visto de passagem vai só para o catálogo, e a mensagem diz "anotado". Só se mexe se o Chris pedir.

## 3. O que a máquina confere (não depende de memória)
| Quando | O quê | Onde |
|---|---|---|
| Todo commit (local e PR) | Barra:<br>• arquivo proibido (TRANSFERENCIA/, CLAUDE.local.md, .env, credencial, exportação);<br>• nome de modelo de IA na mensagem;<br>• marca de conflito;<br>• chave privada;<br>• `window.*` novo;<br>• erro de sintaxe;<br>• `?v=` que não bate com o módulo;<br>• `calendario.html` ≠ `calendarios.html` | `.github/scripts/portao-commit.mjs`. O ensaio liga os ganchos sozinho. |
| Todo PR | Ficha com o bloco "Regra nº 1" e catálogo atualizado; o catálogo só cita botão que existe | `regra-principal` |
| Todo PR com código | Bateria inteira de jornadas no computador e no celular. Um PR só de documento passa na hora. | `ensaio-jornadas.yml` |
| Publicar | Espera as verificações → merge → Pages → hash no ar arquivo por arquivo → os dois vigias → resumo. Recusa `firestore.rules` sem `--ok-rules`. | `node .github/scripts/publicar-pr.mjs <PR>` |
| Todo dia | Checagem prévia dos calendários (07:31), vigia da operação (Raio-X) e vigia da liberação | workflows `prevoo-calendarios`, `vigia-operacao`, `vigia-liberacao` |

O portão barrou? Corrija a causa. Nunca pule o portão e nunca afrouxe um teste. Se for falso positivo, corrija o portão e acrescente um caso ao autoteste dele.

## 4. Proibido sempre
- Gravar direto no banco por script, ou pedir que o Chris rode script ou comando. A mudança vai pelo código: caminho do servidor, idempotente (marca CpNNN + estado anterior guardado), com prévia no vigia, jornada e deploy com ok. Modelo: CP307.
- Digitar senha: o Chris faz os logins.
- Commitar dado de cliente, telefone, exportação do banco ou credencial (o repositório é público).
- Nome de modelo de IA em commit ou PR.
- Exclusão física: usar soft-delete.
- `catch → []` ou zero: falha vira "indisponível".
- Global genérico novo, helper duplicado, `addDoc` por clique.
- Substituição global no `escritorio.html`.
- Hardcode de pessoa, editor ou cliente.
- Vários assuntos num PR.
- Teste em produção com dado fictício.
- Merge com verificação pendente ou vermelha.
- Criar demanda para Chris/Amanda sobre trabalho de terceiro.

## 5. Só com ok nominal do Chris (para aquela operação)
- `firestore.rules` (o merge já publica).
- Deploy de `functions-get/`.
- Escrita em dados de produção.
- Financeiro e `negocios`.
- Identidade canônica de cliente.
- Reativar pessoa desligada.
- Exclusão física.

Se o pedido contraria uma regra: "Regra vigente: X. Você pede Y. Sigo com Y?" e esperar.

## 6. Como cada pedido anda
0. **Vigias primeiro.** Leia o último run de `vigia-operacao`, `vigia-liberacao` e `prevoo-calendarios`. Se algum estiver vermelho, ele vem antes do pedido.
1. **Caso real.**
   - Veja a tela no Chrome, no papel da pessoa.
   - Veja o dado de produção só por leitura (vigia disparado no ramo com diagnóstico temporário).
   - Monte a árvore com grep: escritores, leitores, papéis, rules, automações, legado.
   - Escreva a ficha `fichas/AAAA-MM-DD-cpNNN-slug.md`, com o próximo CP depois do último em `fichas/`.
2. **Mudança.**
   - Um ramo a partir do `origin/main`, um PR, o menor diff na raiz, reaproveitando o que existe.
   - Ao abrir um caminho novo, feche o antigo no mesmo PR.
   - As duplicatas entre a raiz e `functions-get` continuam iguais.
   - Item de um papel não existe no DOM dos outros.
3. **Prova** com `node ensaio/rodar.mjs --jornadas Jxx-,...`.
   - Pelo clique, no papel real, com seed igual ao caso real.
   - Contraprova vermelha no código antigo e verde no novo.
   - Rode também as jornadas das quais esta depende, e `--movel` quando mexer em interface.
   - Cliente e mês exclusivos por jornada.
   - Bug novo vira jornada nova.
4. **PR com 5 blocos**, com a ficha anexada:
   - Entendimento;
   - Alterações;
   - Provas de validação;
   - Riscos-pendências;
   - Próximo passo.

   A linha da PASSAGEM entra **no próprio PR**: um PR por correção.
5. **Publicar** com `node .github/scripts/publicar-pr.mjs <PR>`.
   - Mexeu em tela: confira a tela no ar, no Chrome do Chris, no papel da pessoa.
   - Functions: workflow `publicar-functions` com `modo=publicar`, só com ok. A falha de limpeza em us-central1 é normal; confira "Successful update". Função NOVA não publica pela conta do workflow: reaproveite `rodarTickI165` ou a faxina da CP248.
   - Nasceu regra nova: ela entra no `AGENTS.md` no mesmo PR.
   - Rollback = `git revert`.
6. **Guardião.** Vermelho é estado sem saída.
   - Corrija o CAMINHO, nunca só o dado.
   - Erro novo vira regra nova do Raio-X (`.github/scripts/raio-x-operacao.mjs`, sem falso positivo) e jornada.
   - O dado antigo fica em `.github/raio-x-conhecidos.json` até o ok.

## 7. Regras de desenho
- Todo estado de espera tem dono e botão de saída. Sem dono possível, o servidor fecha sozinho com nota.
- Excluir fecha os dependentes; recuperar reabre.
- Uma regra, um lugar:
  - `papeis-funcoes.json`;
  - `editoresAtuaisI53`;
  - carteira = `carteiraCanonicaI164`.
- A tela diz a verdade do servidor, porque usa a mesma função que decide. Toda recusa diz o motivo e o próximo passo.
- Renderização não grava. Tela que se redesenha devolve o que estava aberto ou digitado (E25).
- Idempotência:
  - operationId determinístico;
  - trava antes do primeiro `await`;
  - releitura na transação;
  - recibo.
- Compare documentos pela assinatura de chaves ordenadas, nunca com `JSON.stringify(doc.data())`.
- Texto nunca é cortado em silêncio.

## 8. Limites (o site já parou por isso)
- Firestore no plano gratuito: 50 mil leituras e 20 mil gravações por dia. Meça toda leitura nova em rotina ou tela automática antes do merge (leituras × rodadas por dia).
- Rodada do servidor a cada 30 min. A carteira é lida 1× por rodada. Nada pesado no agendamento dos avisos; toda volta nova tem try/catch próprio.
- Rules:
  - até 256 KB compilado;
  - até 1000 expressões (documento grande é gravado pela callable);
  - manter `cond?(A):false`.
- Carteira (V127, CP324): a data de saída é o 1º dia fora da operação. O mês continua se começa antes dela (`mes+'-01' < data`): saída 30/12 → dezembro fica; 01/01 → dezembro é o último. Mesma conta nas 4 cópias e na CP307.
- Ensaio:
  - "hoje" no fuso de São Paulo;
  - não ler pelo REST com transação em voo;
  - um portão por vez;
  - matar emuladores órfãos;
  - no Windows, import dinâmico de caminho local com `pathToFileURL(...).href`.
- `escritorio.html` tem 3,9 MB. Busque com `grep -n -o` e janelas; nunca faça substituição global.

## 9. Como falar com o Chris
- Português simples e curto. Autonomia: fazer e conferir sem perguntar à toa. Quando perguntar, use opções fechadas, com a recomendada primeiro.
- Ao fechar uma etapa, diga:
  - o que mudou para quem usa;
  - a próxima etapa e quantas faltam.
- "Concluído" só a 100%, com o nível de prova: ensaio, no ar ou confirmado pela pessoa.
- Errou: admita em 1 linha e corrija o caminho.
- No fim de todo trabalho, lembre a pendência fixa: "enxugar as regras do banco" (o Chris disse "por enquanto não").

## 10. Onde mora o detalhe (abrir só quando o assunto pedir)
| Assunto | Arquivo |
|---|---|
| Estado atual, unidades recentes e pendências | `.claude/docs/PASSAGEM_PARA_CLAUDE_CODE.md` |
| Incidentes e invariantes desde jul/2026 (índice de uma linha por regra) | `AGENTS.md` |
| Texto completo e histórico | `.claude/docs/historico/` |
| Jornadas e regras do ensaio | `ensaio/README.md` |
| Caminhos da operação, mês liberado, estado do mês | `.claude/docs/MAPA_DA_OPERACAO.md`, `MATRIZ_MES_LIBERADO.md`, `F5_ESTADO_DO_MES.md` |
| Cada unidade | `fichas/` |
| Passo a passo de cada fase (árvore, mudança, prova, publicação, guardião) | `.claude/skills/get-*` |

@.claude/docs/CATALOGO_DE_ERROS.md
