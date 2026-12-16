# Catálogo de erros — lido antes, durante e depois de todo pedido (CP313, 12/12/2026)

Carrega sozinho em toda conversa (importado pelo `CLAUDE.md`). **Antes** de mexer: ache aqui as famílias do pedido. **Durante**: volte a cada passo novo. **Depois**: registre o que apareceu, inclusive erro visto e não corrigido.
Uma linha por família; o detalhe fica na ficha e no `AGENTS.md`. Sem valor, telefone ou dado de cliente (repositório público). Botão entre «aspas angulares» existe no site: o CI confere. "Lacuna" = ainda depende de código; é o próximo alvo.

## 1. Famílias de erro do site
| # | O que acontece | Causa | Onde mais olhar | O que impede a volta | Saída pelo site |
|---|---|---|---|---|---|
| E01 | Item parado, ninguém consegue tirar dali | estado de espera sem dono ou sem botão | quem mais grava aquele estado; cada papel | Raio-X A5, A6, B3, D1, D6; faxina do servidor (CP244, CP245, CP248, CP263, CP272); gravação feita e não subida não existia no site: agora a Cecília registra e o servidor cria e fecha a demanda de subir no Drive (CP326; J173) | fecha sozinho no servidor; postagem fora da fila: «Encerrar sem publicação»; gravação: «📋 Gravações dos filmmakers», «📤 Enviar os materiais desta gravação» |
| E02 | Corrigido numa tela, continua na outra | caminho novo sem fechar o antigo; duas contas do mesmo número | badge, contador, filtro, Portal, vigia, celular | uma regra, um lugar (LZ5c, CP237); jornada em todas as telas que leem; post avulso gravava direto depois que a CP303 fechou `postagens` no navegador: agora pelo servidor (CP325; J172) | — |
| E03 | Mensagem manda usar botão que não aparece | texto escrito sem ver a condição do botão | a mesma mensagem nos outros papéis e estados | jornada clica o botão citado; CP224, CP239 | a própria mensagem leva ao botão |
| E04 | Lista vazia ou zero, e os dados existem | falha, cota ou regra negada virou "vazio" | toda leitura com `catch`; linha do tempo de postagem (`registrarHistorico('postagens', …)`, 5 lugares) falha em silêncio desde a CP303 — anotado na CP325, lacuna | falha vira "indisponível" (AGENTS, 06/08) | recarregar; nada se perde |
| E05 | Corrigido para um cliente, outro quebra | condição pelo nome do cliente | `grep` do slug; clientes de grupo, avulsos e que saíram | decidir pelo dado, nunca pelo nome (CP267, CP289); texto de exemplo neutro no «Editar grupo» (CP318; J170 confere contra todos os clientes) | — |
| E06 | Cliente que saiu some, trava ou volta a cobrar | a carteira não tem o cliente depois da saída e cada tela trata de um jeito | calendário, arquivados, pedidos, Financeiro, vigias, Portal | CP217, CP306, CP307, CP308, CP309; J163, J164, J165. Mês da saída sumia inteiro (saída 30/12 tirava dezembro: Divina, Fedalto, Juliane): a data é o 1º dia fora; o mês que começa antes dela fica, nas 4 cópias da regra e na CP307 (CP324; J171) | «Programar saída», «Revisar saída», «Adiar a saída», «Cancelar saída programada» |
| E07 | O mesmo dinheiro contado duas vezes | saída de empresa de grupo criou mensalidade além da cobrança agrupada | previsto, quitado, caixa, Régua e Portal; todo grupo, todo mês | `separarMensalidadesRepetidasDoGrupo` vale para qualquer grupo (CP309); J29, J165 | o grupo se edita no Financeiro (cobrança agrupada) |
| E08 | Financeiro acusa saída duplicada falsa e esconde a verdadeira | marca de unificação antiga, sem data nenhuma, lida como saída | todo leitor de `clientes_encerrados`; os outros já exigem data | qualquer cliente: registro sem data não disputa com saída datada (CP314, no núcleo do Financeiro); J166, J167 | automático: a tela ignora a marca |
| E09 | Mesmo cliente em dois cadastros | identidade criada pelo nome, não pelo slug canônico | contrato, configuração, Portal, calendário, ficha, saída | `diagnosticarIdentidadeCliente`, `slugClienteCanonico` | a Central recusa o cadastro repetido; unir exige ok do Chris |
| E10 | Conteúdo antigo trava o mês | item sem identidade ou com identidade repetida | todos os meses do mesmo calendário | Raio-X E1; J27 | «Corrigir identidades de calendários antigos» |
| E11 | Mês liberado não avança | pedido do cliente, ajuste interno e edição direta no mesmo mês | `MATRIZ_MES_LIBERADO.md` inteira | vigia da liberação; CP224, CP237, CP238; J60 a J60k | o painel diz com quem está; «Trazer para a versão atual» |
| E12 | Ficha mudou e o editor não abre | a base confirmada é de outra versão da ficha | todo mês em preparação do cliente | CP198, CP222; J49, J49b | «Conferir e readotar a base com a ficha atual» |
| E13 | Pedido do cliente preso a conteúdo retirado | a retirada não fechou o dependente | vídeo, postagem, demanda e aviso ligados | CP143, CP212; J64 | «Encerrar pedido — conteúdo retirado» |
| E14 | Documento no mês errado | mês deduzido do campo ou do ano do navegador | toda tela que escolhe mês | o servidor só aceita do mês passado em diante (CP249); J105 | a tela pede a troca do mês |
| E15 | Mês arquivado não aparece | a lista só via quem está na carteira | toda lista que parte da carteira ativa | CP308; J164 | «Abrir para conferência»; cliente ativo: «Reabrir por 30 dias» |
| E16 | Gravação recusada sem motivo | documento grande passa de 1000 expressões nas rules | calendário, vídeo com histórico | gravar pela callable (CP193, CP200) | — |
| E17 | "Mudou em outra aba" sem ninguém mudar | comparação pela ordem dos campos | toda conferência antes de gravar | assinatura de chaves ordenadas (LZ6b); J135 | — |
| E18 | Clique duplo cria dois | `addDoc` por clique; trava depois do `await` | todo botão que grava | id determinístico, trava antes do primeiro `await`, releitura | — |
| E19 | Texto colado chega cortado | limite silencioso no campo | toda caixa onde se cola texto | contador e aviso, nunca corte (CP213); J65 | o botão fica desligado e mostra o limite |
| E20 | Site parado por cota ou custo | leitura inteira repetida por relógio, foco ou rodada | toda rotina e tela automática | medir leituras × rodadas por dia antes do merge (G1, G2, C1 a C4) | — |
| E21 | Pessoa desligada ou papel errado recebe trabalho | lista de pessoas escrita em vários lugares | filas, avisos, rules, Functions | `papeis-funcoes.json`, `editoresAtuaisI53`; Raio-X A1, A2, B2, C2, F2, G1 | — |
| E22 | Cliente vê o que não devia | original lido no lugar da cópia filtrada | Portal, link do calendário, avisos | `calendarios_cliente` (CP200); J05, J34, J55 | — |
| E23 | Item de um papel aparece para outro | escondido por CSS em vez de ausente do DOM | troca de papel, celular | J01, J09, J10, J19, J26 | — |
| E24 | Aviso vermelho do Financeiro sem botão para resolver | o aviso só explicava; a conciliação existia para um cliente (V106) | Financeiro, Mensalidades, Régua e Contratos mostram o mesmo aviso | botão no próprio aviso, para qualquer cliente (CP315); J168 | duas saídas: «Escolher a saída correta»; ficha diferente: «Revisar saída». Lacuna: mensalidade ou contrato em dobro e pagamento sem contrato |
| E25 | Lista ou formulário aberto fecha sozinho no meio do uso | dado novo redesenha a tela inteira e o HTML novo não guarda o que estava aberto | toda lista `<details>` e todo formulário dentro de tela que se redesenha (Financeiro, Mensalidades, Régua, Contratos) | a lista guarda o que está aberto e redesenha aberta (CP316, «Escolher a saída correta»; J168 caso 1b); o formulário guarda só o campo mudado e devolve depois do redesenho (CP317, «Editar grupo»; J169) | — · Lacuna: comprovantes, cobrados hoje, próxima competência e recebidos do mês ainda fecham (só leitura, nada se perde) |

## 2. Erros de teste e publicação
| # | O que acontece | Causa | O que impede a volta |
|---|---|---|---|
| T01 | Jornada falha só na bateria inteira | outra deixou dado aberto no emulador | quem semeia, fecha ao terminar (J16, CP310); cliente+mês próprio |
| T02 | Bateria quebra quando o mês vira | mês fixo na jornada | `mesEnsaio(n)` em 53 jornadas e relógio adiantado no ensaio, provado em 03/02/2027 (CP312) |
| T03 | Registro novo "não existe" no fim da bateria | leitura do emulador parava em 300 documentos | `listar` lê todas as páginas (CP312; J17 e J22) |
| T04 | Clique que não pega | clique forçado antes de o botão estar pronto | clique normal e espera do estado (J146); J168 (CP316): falhava 1 vez em 4 porque a tela redesenhou e fechou a lista, era defeito do site (E25) |
| T05 | Ensaio não começa no Windows | 10 s para carregar as Functions | espera de 90 s (CP311) |
| T06 | Tela antiga depois de publicar | cache do navegador | conferir o hash no ar (o `publicar-pr.mjs` confere sozinho, CP321); abrir com Ctrl+F5 |
| T07 | Conflito de documentos entre PRs | PRs empilhados e squash | trazer o `main` por merge, manter todas as linhas; antes do commit, `git grep` das marcas de conflito e `node --check` nos módulos (12/12: um conflito quase passou); portão do commit barra (CP319) |
| T08 | Arquivo alheio no commit | `git add -A` | `git add` com os nomes dos arquivos; portão do commit barra (CP319) |
| T09 | Nome de modelo em commit | texto padrão da ferramenta | conferir a mensagem antes do push; portão do commit barra (CP319) |
| T10 | Simulação de outra data acusa erro que não existe | o banco do emulador continua na hora real | com `ENSAIO_ADIANTAR_DIAS`, J16, J114, J133, J146 e J153 falham por isso; conferir essas na data de hoje |
| T11 | Documento esvaziado no commit | o shell do Windows (Git Bash) troca `origin/main:caminho` por um caminho local e o `git show` falha em silêncio | ler versão de outro ramo pelo Python (`subprocess`) e conferir o `--stat` antes de commitar; nunca redirecionar `git show` direto para o arquivo |
| T12 | Regra de commit esquecida (`?v=` velho, conflito, nome de modelo, calendários diferentes, `window.*` novo, arquivo proibido) | a regra só existia no texto e dependia de leitura | `.github/scripts/portao-commit.mjs` em todo commit (`.githooks`, ligado pelo ensaio) e em todo PR (qa-get), com 18 controles (CP319) |
| T13 | Correção pronta espera 1 h a mais | PR só de documento (marcar "no ar") rodava a bateria inteira de jornadas | job "o que mudou" no `ensaio-jornadas.yml`: só documento passa na hora; a linha da PASSAGEM vai no próprio PR (CP320). Nenhum código pode ler `.md` sem tirar o `.md` dessa lista |
| T14 | Passo da publicação esquecido (CI pendente, hash no ar não conferido, vigia não rodado) | publicação feita à mão, de memória | `node .github/scripts/publicar-pr.mjs <PR>` faz tudo e para com o motivo; rules só com `--ok-rules` (CP321) |
| T15 | Jornada "vermelha" sem nada errado no código | a máquina do GitHub falhou no preparo (14/12: repositório da Microsoft respondeu 403 ao baixar o navegador) | o `publicar-pr.mjs` vê em qual passo falhou: preparo repete sozinho uma vez; falha nas jornadas para na hora (CP321) |
| T16 | Regra lida pela metade | PASSAGEM (101 KB) e AGENTS.md (119 KB) misturavam regra viva e história e pediam leitura inteira | índice de uma linha por regra; texto completo byte a byte em `.claude/docs/historico/` (CP323) |
| T17 | Regra seguida numa conversa e esquecida na outra | duas raízes quase iguais (`CLAUDE.md` local fora do git e `CLAUDE.local.md`), ~32 KB por mensagem, e "leia inteiro" de três documentos longos | uma raiz só, commitada, com o que a máquina confere; a parte local só guarda o privado (CP322) |
| T18 | Publicação para no meio (merge feito, Pages e vigias não conferidos) | o `publicar-pr.mjs` procura o Pages pelo nome "pages build and deployment", mas o workflow se chama `pages-build-deployment`; e, rodado logo depois do push, acha "no checks reported" | visto na CP324, conferido à mão (hash no ar e os dois vigias). Lacuna: corrigir o nome no script e esperar as verificações aparecerem antes de desistir |

## 3. Aberto (visto, ainda sem correção definitiva)
- E08: fechado na CP314, para qualquer cliente.
- E25: a lista da saída foi corrigida na CP316 e o «Editar grupo» na CP317. Faltam quatro listas só de leitura (comprovantes, cobrados hoje, próxima competência e recebidos do mês): fecham, mas nada se perde.
- E05: o texto do «Editar grupo» foi corrigido na CP318. Visto de passagem (CP318): o painel antigo de correção V103 (WhatsApp de cobrança, em `financeiro-ui-v104.mjs`) cita quatro clientes pelo nome. Próximo passo: conferir se o painel ainda é usado; se não, retirar; se sim, decidir pelo dado.
- E04 (visto na CP325): outras 5 chamadas de `registrarHistorico('postagens', …)` gravam a linha do tempo pelo navegador e as rules recusam desde a CP303. O histórico não é gravado; a ação em si funciona. Próximo passo: gravar o histórico junto na ação do servidor de cada uma.
- E01 (visto na CP326): a demanda de subir vai só para o filmmaker principal; numa sessão com 2 filmmakers (CP234) o segundo não recebe demanda própria. Concluída à mão fora da ficha, espera aprovação até a sessão ser enviada.
- E24: falta botão para mensalidade em dobro, contrato em dobro e pagamento sem contrato do mês. Em 12/12, dezembro e janeiro não tinham nenhum desses avisos.
- As 1ª e 2ª tabelas reúnem o que está no `AGENTS.md`, no Raio-X e nas fichas até 12/12/2026. Erro antigo que não estiver aqui entra na primeira vez que aparecer.

## 4. Como registrar
Família conhecida: acrescente o caso (CP e jornada) na linha dela. Família nova: próximo número, com as seis colunas. Nunca apague linha; corrigida de vez, diga qual CP e qual vigia seguram.
