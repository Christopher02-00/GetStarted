# Ensaio Get — portão de jornadas em navegador real
Sobe Firestore + Auth + **Functions** emulators (rules e `functions-get/` do próprio checkout), serve o site, popula dados representativos e percorre jornadas por papel no Chromium (Playwright), do clique ao destinatário.
```bash
cd ensaio && npm i && node montar-cdn.mjs        # uma vez: SDK Firebase local (sem CDN)
(cd functions-get && npm i --no-package-lock)    # uma vez: dependências das Cloud Functions (não há lockfile; npm ci falha)
(cd ensaio && npx playwright install chromium)  # uma vez: navegador das jornadas
node ensaio/rodar.mjs                            # bateria inteira → ensaio/saida/resultado.json + screenshots
node ensaio/rodar.mjs --jornadas J04             # só uma jornada
node ensaio/rodar.mjs --movel                    # bateria inteira como celular (390x844, touch) — obrigatória antes de publicar mudança de interface
node ensaio/explorar.mjs Cecília                 # abre o site como a pessoa e tira foto (debug)
ENSAIO_CONSOLE=1 ENSAIO_LOG_FN=1 node ensaio/rodar.mjs --jornadas J03   # console completo + todas as chamadas do callable em ensaio/.runtime/
```
No GitHub: o workflow `.github/workflows/ensaio-jornadas.yml` roda esta mesma bateria (desktop e `--movel`) em todo PR, em todo push no `main` e todo dia às 6h (BRT); fotos e logs ficam no artefato `ensaio-desktop`/`ensaio-movel` por 7 dias.
Requisitos: Node ≥ 20, Java 21, firebase-tools 15 (`npm i -g firebase-tools@15`), jar do Firestore emulator em `~/.cache/firebase/emulators/` (baixado por `firebase setup:emulators:firestore`). Variáveis `*proxy*` são removidas do ambiente dos emuladores.
Nunca aponta para `get-started-4956d`; o gancho no `escritorio.html`/`portal-cliente.html` só liga em `127.0.0.1?ensaio=1`. Login = credencial Google sintética no Auth emulator (mesmo provedor e claims que a produção exige).

## Jornadas (R1/R1.1/R1.2 — 08/11/2026)
| Id | Prova | Papéis |
|---|---|---|
| J01 | Login por papel: menu certo, itens dos outros fora do DOM | 8 |
| J02 | Demanda: Chris cria → Cecília encontra e prova → Chris aprova | Chris, Cecília |
| J03 | Gravação: Cecília agenda → Luís vê só a dele → Nathan não vê a do Luís | Cecília, Luís, Nathan |
| J04 | Vídeo ponta a ponta: distribuir → editar → aprovar → cliente → postagem nasce (Function) → legenda → agendar → publicado → Portal | Amanda, Helo, Chris, Cecília, cliente |
| J05 | Portal: cliente A não vê conteúdo de B (token/slug) | clientes |
| J06 | Calendário 4.0: Amanda inclui ciclo + documento → Chris cria no editor oficial e envia → Amanda conclui revisão (libera) → cliente lê pelo link → Luís vê em modo gravação | Amanda, Chris, cliente, Luís |
| J08 | Motor: Chris e Amanda entram com a trava liberada e a manutenção diária forçada → `motor_executado`, sem "falha em…", sem `erro_verificacao` novo, dia carimbado (P2). Mutante: uma rotina que lança erro deixa a J08 vermelha | Chris, Amanda |
| J09 | Troca de papel na mesma aba: DOM do papel anterior some | Chris↔Cecília |
| J10 | Financeiro: só Chris tem DOM e acesso; senha pessoal | Chris, Amanda |
| J11 | Filmmaker envia materiais da sessão (V100) → vídeos sem editor na fila da Amanda → sessão realizada | Luís, Amanda |
| J12 | Tour: cada papel abre todas as telas do próprio menu; vermelho em erro grave no console, tela vazia ou texto de indisponibilidade ("Não consegui…", "undefined", "NaN") — pensado para a cópia anonimizada do banco real (`ENSAIO_DADOS_REAIS=<pasta da exportação>`, `ENSAIO_PAPEIS=Chris,Amanda`) | 8 |
| J13 | Minhas Demandas: o chip de filtro escolhido abre a faixa de mesmo nome, acima do estado guardado no navegador (F-01) | Helo |
| J14 | Central R80 abre mesmo com a listagem da Entrada de perfil (CP126) em voo — leitura não trava navegação (F-09) | Chris |
| J15 | Cofre só com a chave nova (P9 fase B): rules (só Chris cria a chave; Helo não lê) → Cecília revela registro v2 e o HTML não tem a chave antiga, o PBKDF2 nem a chave nova → prévia do Chris aponta a sobra v1 sem gravar → credencial nova nasce v2 → sobra v1 não abre | Cecília, Helo, Amanda, Chris |
| J16 | Casta: Amanda classifica e publica `castas_operacionais` → Cecília vê a mesma classificação sem ler o financeiro → Cecília não grava a projeção → mudança da gerência chega à Cecília (P1/F-12) | Amanda, Cecília |
| J17 | Conciliador V118: vídeo aprovado com postagem arquivada → 5 rodadas da manutenção diária → tenta 3 vezes, avisa `postagem_orfa_suspensa` 1 vez e para (P6/D-01) | Chris |
| J18 | Vídeo legado sem `data` atribuído à Helo → tela de vídeos sem "undefined" (P5/F-17) | Helo |
| J20 | Cliente aprova um conteúdo de dezembro num calendário com outro mês → o aviso para Chris/Amanda diz "1 de 2" (o mês), não "2 de 3" (backlog Codex P16/P37). Usa o calendário criado pela J06 | cliente |
| J19 | Desligada (Gabrielle) sem cadastro tenta entrar → o site não reconhece e as rules negam a leitura (P8) | Gabrielle |
| J21 | Cecília cancela duas sessões da Mochi (Luís) → o Luís recebe dois avisos, um por sessão (backlog Codex P18) | Cecília, Luís |
| J22 | E-mail com EmailJS sem cota (dublê) e fila com pessoa desligada → 1 tentativa só, nenhuma para a Gabrielle, 1 aviso `email_cota_esgotada` (backlog P39) | Chris |
| J23 | Resumo por e-mail desligado (decisão do Chris, 09/11): com fila pendente e EmailJS dublê, o motor não envia resumo e a fila fica intacta | Chris |
| J24 | Sem rede: a Cecília abre o cofre e as Demandas → as telas avisam indisponível em vez de "Nenhum…" (P12/R5) | Cecília |
| J25 | Stokki por plataforma: vídeo da edição ao cliente (como a J04) → Chris escreve legendas de Instagram e TikTok → Cecília agenda cada rede (conferência do servidor no cartão) → confirma cada publicação pela fila "Publicações para conferir" → "agendado" com 1 rede, "postado" com as 2 (P3) | Amanda, Helo, Chris, Cecília |
| J26 | Menu: "Registro do dia" da Júlia (conta Fernanda, desligada) não aparece para Amanda e Chris; o registro salvo em `diario_equipe_i118` continua lá | Amanda, Chris |
| J27 | Calendário com item antigo sem `itemId`: salvar no editor I172 é recusado e a mensagem aponta cliente, mês, dia e item e o caminho → Chris aplica "Corrigir identidades" (V102) com backup e recibo, sem mudar título nem estado → o salvar grava | Amanda, Chris |
| J28 | Agendar postagem manual (servidor) grava `itemId` no calendário: item novo nasce `calitem_post_*` e item antigo sem ID ganha o ID sem duplicar | Cecília |
| J29 | Cobrança agrupada (empresas do Otávio): Chris monta o grupo em Mensalidades (`config_financeiro/cobranca_agrupada`) → as empresas cobertas mostram a parte e ficam sem cobrança própria → a conta fecha (4.500 − partes = parte da Zeiss) → a Régua só cobra o pagador | Chris |
| J30 | Empresas do Otávio como clientes próprios: o Portal da Zeiss não mostra mais as abas "Óticas do Otávio"; o escritório não pede empresa em conteúdo novo; a etiqueta antiga (`empresaOtavio`) continua só para leitura e nenhum filtro esconde conteúdo da Zeiss | Zeiss (Portal), Amanda |
| J31 | Chris aprova a qualidade do vídeo com UM clique (conferência do servidor + aprovação na sequência); link do editor sem `https://` não trava (U1, 10/11) | Chris |
| J32 | Recado no lugar da legenda ("Não precisa de legenda!!!!") é recusado ao salvar; postagem antiga com recado aparece como legenda pendente e o agendamento fica travado (U2, 10/11) | Chris, Cecília |
| J33 | Telas da Cecília: recusa do servidor não deixa vermelho nem "Tentativa anterior" guardados; "✔ Saiu no horário" confirma em um toque; Cecília retira sem publicar com motivo (decisão do Chris); aviso de espera tem "Já respondi" (U4, 10/11) | Amanda, Chris, Cecília |
| J39 | Cliente que saiu com gravação marcada e postagem vencida: sem "Confirmar publicação" nem kit; 1 demanda de pendências para a Cecília e 1 para a Amanda; a 2ª rodada do motor não repete | Chris (motor) |
| J40 | Aprovação do cliente: com o mês em ajuste e pedido do cliente neste conteúdo, a postagem nasce sem a legenda recusada (vai para a fila de legendas) | Chris, Amanda |
| J34 | Comentário da revisão interna (Amanda) não aparece para o cliente em "Sugestões e comentários"; o recado do próprio cliente continua visível. Usa o calendário da J06 | cliente |
| J35 | Legenda corrigida no calendário chega à postagem (CP190): A) cliente corrige pelo link → postagem não agendada recebe o texto e o Chris recebe "Cliente alterou o texto"; B) postagem agendada não muda e a Cecília recebe "Legenda mudou depois de agendada" em Minhas Demandas; C) correção feita direto na postagem não é sobrescrita → Chris recebe "Duas legendas diferentes". Usa o calendário da J06 | cliente, Cecília, Chris |
| J36 | Postagem manual agendada (Cecília) num mês ainda não montado não deixa o mês "liberado": o Chris abre o editor do mês em criação | Amanda, Chris |
| J37 | Contador "Esperando sua revisão" do Painel de controle não conta cliente fora da carteira (mesmo filtro da fila) | Amanda |
| J38 | Avisos da aprovação do cliente saem do servidor (CP191): aprovar o último conteúdo do mês → 1 aviso para Chris e 1 para Amanda (sem repetir) e "aprovou o calendário de … inteiro" para a Cecília (vira demanda); remover a aprovação → aviso para Chris e Amanda. Usa o calendário da J06 | cliente |
| J41 | "Encaminhar ao editor" de vídeo somente edição (takes avulsos, sem gravação): vai para o editor (CP194, servidor) | Amanda |
| J42 | Cliente pede ajuste num calendário grande (cópia anonimizada da Zeiss, 36 conteúdos): o servidor grava o pedido e o aviso para o Chris (CP193) | cliente |
| J43 | "Não precisa agendar" com item do calendário sem ponteiro para a postagem: a Cecília retira com motivo e a pauta fica intacta | Cecília |
| J44 | Portal do pagador de cobrança agrupada (Zeiss) mostra "Como se divide este valor": parte da Zeiss e de cada empresa, a mesma conta do escritório (CP195) | cliente |
| J46 | Cobrança agrupada com empresa que saiu (contrato encerrado): a parte dela fica fora da conta (Zeiss R$ 3.700) e Mensalidades avisa para revisar o grupo | Chris |
| J48 | Pedido de legenda pelo Portal: o cliente pede → o Chris entrega escolhendo o conteúdo → legenda do calendário trocada e a postagem não agendada recebe o texto (CP197 + CP190) | cliente, Chris |
| J49 | Ficha do cliente alterada depois do documento confirmado: o Chris recebe "Ficha do cliente mudou · cliente · mês" em Minhas Demandas (CP198). Usa o ciclo da J06 | Chris |
| J50 | Ex-cliente mensalista (arquivado) volta para trabalho avulso no mesmo cadastro: config avulso, datas de saída limpas, lead convertido | Amanda |
| J51 | Link do cliente não apaga conteúdos nem zera comentários do calendário pelo console (rules CP199); calendário intacto. Usa o calendário da J06 | cliente |
| J52 | Devolução com recado longo (12 mil caracteres, recado + observações): aceita até 30 mil e o mês volta para o Chris em ajuste (fluxo da J06 com a Zeiss) | Amanda, Chris |
| J53 | Devolução da Amanda com a rodada nova já iniciada (CP196, caso Little Elephant): Chris reenvia → Amanda envia documento novo → Chris confirma a nova base → Amanda devolve e o mês volta para o Chris na base nova. Continua a J52 | Amanda, Chris |
| J54 | Login da gestão usa o ouvinte em tempo real para as demandas (sem as 2 leituras completas repetidas da coleção); as demandas aparecem na tela | Chris |
| J68 | Gravado avulso com nome genérico ("Vídeo") identificado a um conteúdo: nasce com o título do conteúdo e a ligação nativa do calendário (+ ocupação I28); a Amanda não vê "Identificar conteúdo"; a Cecília usa "Agendar a mesma saída para outro cliente" e o formulário vem preenchido com o cliente vazio (CP221) | Luís, Amanda, Cecília |
| J75 | Quadro "Alterações de calendário para revisar" da Amanda (CP220): peça adicional do processo novo (Bluefit 2026-12) e peça sobre versão anterior (Hitech 2027-03) aparecem juntas no Início, sem "Não consegui confirmar"; cada "Revisar este conteúdo" abre o editor do cliente e mês certos; um registro que não confere aparece com cliente · mês, motivo e quem faz, e os outros continuam | Chris, Amanda |
| J69 | "Postagem Até Quando" com a Central ativa: Amanda e Cecília abrem pela barra lateral, Chris pela Central; o cliente semeado mostra a data das postagens agendadas (não a anotação), a lista de agendados, o que falta agendar do calendário (mês atual e seguinte) e a frequência planejada/real; tela antiga e resumo do painel dão a mesma resposta; Helo sem porta nem tela | Amanda, Cecília, Chris, Helo |
| J70 | Aviso de cápsula: cliente com calendário e sem nenhuma postagem → 1 alerta para a Amanda com "avaliar conteúdo cápsula" e o botão que abre o painel manual; 2ª rodada do motor não duplica; postagem agendada encerra o alerta (soft-delete); nada gravado em `capsulas_clientes` | Amanda (motor) |
| J72 | Saída já efetiva adiada (CP217, caso Fior): Amanda adia no Arquivo para nova data → mesmo registro de saída com histórico do adiamento, mesma competência final, contrato com as mesmas vigências, nenhuma mensalidade nova/reaberta, Portal canônico volta → as postagens voltam para a fila da Cecília | Amanda, Cecília |
| J73 | "Recebi" de mensalidade antiga com a data real (CP218, caso Cookiery): data no futuro recusada; `pagoEm` = data informada, competência original; caixa do mês do pagamento +R$ 1.700 e mês atual igual | Chris |
| J71 | Pedido do cliente em correção individual (CP115) e peça adicional CP142 feita antes da última publicação no mesmo mês (caso Place 2026-11, CP216): a peça é trazida para a versão atual com o mesmo texto, a Amanda aprova pedido e peça, e UMA liberação leva os dois | cliente, Chris, Amanda |
| J74 | (arquivo `J60c-…`, roda logo depois da J60/J60B e antes da J64, que deixa dezembro da Bluefit em ajuste) Peça adicional CP142 já liberada (continua a J60, Bluefit 2026-12 processo novo; caso Mochi 2026-11, CP219): Chris pede a retirada pela tela, a Amanda aprova e libera; a peça sai do retrato e da cópia do cliente e fica `excluido` com o texto intacto | Chris, Amanda |
| J146 | Gráfico de Capacidade (CP279): Amanda lança acerto para a Cecília (+5%), "Cancelar" nos 5 s não grava, erro só grava segurando o botão (com motivo) e avisa o Chris; Chris muda o valor do erro da Amanda; Cecília vê só o seu (sem painel de lançar), no Escritório e no link `capacidade.html`; rules negam lançar sem ser gestão, mudar/apagar erro, outro valor pela Amanda, lançar para si e no ciclo passado; Helo não lê o da Cecília | Amanda, Chris, Cecília, Helo |
| J164 | Calendários arquivados (CP308): o mês arquivado de cliente que saiu aparece com "Abrir para conferência" e a orientação, sem "Reabrir por 30 dias"; cliente da carteira segue reabrível; mês não arquivado de quem saiu e cliente excluído ficam fora | Chris, Amanda |
| J165 | Saída das empresas do grupo (CP309): a mensalidade criada pela saída de uma empresa coberta não soma com a cobrança do grupo (previsto, quitado, caixa); no mês seguinte o grupo some sem aviso; nenhum registro muda | Chris |
| J166 | Saída da Zeiss (CP310): a marca da unificação antiga não vira registro de saída divergente no Financeiro, e a Zeiss aparece entre as saídas do mês; duas saídas reais diferentes continuam acusadas | Chris |
| J167 | Saída sem data (CP314): em clientes sem regra própria, a marca de arquivo sem data não vira registro de saída divergente, e a saída aparece no mês; duas saídas datadas diferentes continuam acusadas | Chris |
| J168 | Escolher a saída correta (CP315): cliente com duas saídas datadas; a lista não grava, desistir não grava, a escolhida fica e a outra vai para o histórico, recusa se algo mudou, leva a "Revisar saída" quando a ficha difere; a Amanda não tem o botão | Chris, Amanda |
| RULES | Sentinela: nenhuma **escrita** negada pelas rules durante as jornadas (leituras negadas por papel são só informativas). As frases "maximum of 1000 expressions"/"evaluation error" no log são diagnóstico verboso do emulador para pedidos **já negados** — não acontecem em produção | — |

**Cobertura de cliques (P10):** `ENSAIO_COBERTURA=1 node ensaio/rodar.mjs` grava `ensaio/saida/cobertura.json` (funções do site que rodaram, pela cobertura do Chromium) e `python3 ferramentas/cobertura_handlers.py escritorio.html` cruza com todos os `onclick`. Linha de base de 09/11: 80/593 handlers do escritório com jornada, 2/25 do portal, 5/42 do calendário. O CI (desktop) falha quando entra um handler novo sem jornada.

**Negação esperada:** uma jornada que prova o lado "negado" de uma regra chama `esperarNegacao(id, metodo, [linhaIni, linhaFim], vezes)`. A sentinela desconta só essas negações (método + faixa de linhas do `firestore.rules` + quantidade exata) e mostra cada uma como caso próprio. Sobra ou falta é vermelho. Qualquer outra escrita negada continua vermelha.

## Regras do próprio ensaio (aprendidas a duras penas)
- **"Hoje" e "mês atual" nas jornadas = fuso de São Paulo** (`Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'})`), igual ao navegador do ensaio. O CI roda em UTC: com `new Date().getDate()`, J08 e J22 ficavam vermelhas entre 21h e 0h de Brasília (09/11/2026).
1. **Nunca listar uma coleção pelo REST enquanto a transação do app está em voo.** O emulador aborta o commit ("Transaction lock timeout"). Espere o sinal da UI (botão volta ao normal, toast) e só então leia o banco; polling ≥ 1 s.
2. **Seed tem de ser consistente com as Functions.** Postagem sem vídeo, vídeo com editor sem `editorAtribuidoEm`, correção sem `correcaoSolicitadaEm` → a Function do gatilho morre, o worker morto não desfaz a transação e os locks ficam presos. `rodar.mjs` espera as Functions ficarem ociosas depois do seed (`aguardarFunctionsOciosas`).
3. **O que o backend liga muda a UI.** Com `processo_calendarios_i164/ativo` a Central R87 tira "Gravações" da barra da Cecília e põe os atalhos amarelos. As expectativas seguem o estado do backend (R2 vai copiar o estado real).
4. Falhou → corrigir a **causa** (no site ou no ensaio), nunca afrouxar o teste. Uma escrita negada pelas rules é sempre causa (o site tentou gravar onde não pode) — descubra o escritor pelo console (`motorAutomacoes: falha em …`, toast) e corrija o escritor ou a regra, nunca ignore. Bug novo do site → jornada nova no mesmo PR. Negação legítima logada como erro (F-03/F-07) entra em `RUIDO` com o achado anotado — e vira ficha.
5. Botões sob o rodapé fixo do editor (I172) não recebem clique: centralize com `scrollIntoView({block:'center'})` antes. Conteúdo novo nasce com `day:1` e vai para o topo da lista — identifique pelo título vazio, nunca pela posição.
6. Depois de rodar, confira que não ficaram emuladores órfãos (`pgrep -f firebase-tools/lib/emulator`); o `subir()` mata os anteriores e `parar()` mata também `cloud-firestore-emulator`/`functionsEmulatorRuntime` (órfãos em java já comeram 4,5 GB e derrubaram o Chromium — "Target crashed").
7. **R2 — dados reais.** `ENSAIO_DADOS_REAIS=~/.dados-ensaio/exportacao` carrega a exportação anonimizada (artefato `firestore-anonimizado` do workflow `exportar-firestore.yml`, descompactado em `~/.dados-ensaio/exportacao/`). O caminho do documento vem em `__id`; o campo de dados `id`, quando existe, é preservado — contratos do servidor (CP140) exigem `d.id === caminho`. **Nunca** comitar a exportação. Erros com dados reais podem vir da anonimização (texto/URL trocados) — confira o `functions-chamadas.log` antes de abrir ficha contra o site.
8. **Um portão por vez no Mac (17/11).** Trava: `until mkdir /tmp/ensaio-gate.lock 2>/dev/null; do sleep 10; done; trap 'rmdir /tmp/ensaio-gate.lock' EXIT`. Nunca `pgrep` para esperar (casa com os próprios shells); `pkill -f '[c]loud-firestore-emulator'` (o colchete evita matar o próprio shell). Nada de agentes rodando o portão em paralelo.
9. **Fluxo rápido sem perder prova (17/11).** No Mac: só as jornadas da unidade + as dependências (ex.: J06,J55,J56,J60 antes das que usam dezembro da Bluefit) + a contraprova vermelha com o código antigo. A bateria inteira (desktop e celular em paralelo, ~38 min) roda no PR do GitHub; só junta no `main` com o PR todo verde.
10. **Cada jornada nova usa um cliente+mês que nenhuma outra usa** (`grep -l "2027-0X" ensaio/jornadas/*`). J71 e J75 dividiam Hitech 2027-03 e uma quebrava a outra quando a primeira passou a ir até o fim.
11. **Memória do emulador:** `ensaio/lib/emulador.mjs` sobe o Firestore com `-Xmx9g` (o CI público tem 16 GB); com 4 GB a bateria inteira estourava (OutOfMemoryError na J70) e com 6 GB voltou a estourar perto da J72 quando a bateria passou de 227 casos (CP226, 19/11).
12. **zsh não separa `$VAR` em palavras:** listas de arquivos em script usam array (`F=(a b); git checkout X -- ${F[@]}`).
13. **Ensaio geral com dados reais (J104, 21/11).** `ENSAIO_DADOS_REAIS=<exportação> node ensaio/rodar.mjs --jornadas J104` (opcionais `ENSAIO_MES=2027-01`, `ENSAIO_CLIENTES=slug1,slug2`; padrão = os 8 clientes com histórico de problema). Lições:
    - o seed real enfileira ~12.400 execuções de gatilho (~8 min), e a jornada espera 30 s sem execução nova antes de começar; sem isso, a cópia do cliente atrasa e parece bug;
    - escolha cliente pelo identificador (`selectOption(slug)`, `onclick^="abrirCampoDoCliente('slug',"`), nunca pelo nome: "Zeiss" casa com "Clínica Zeiss Araucária", e o texto do cartão do filmmaker muda (nº de conteúdos, HOJE);
    - no Linux, `PLAYWRIGHT_BROWSERS_PATH` tem de apontar para o Chromium da versão instalada.
    - **V3 (22/11):** a J104 confere também a chegada à Amanda (aviso "Calendário para revisar" gerado pela rodada do servidor + revisão idêntica ao salvo) e ao cliente (aprovado = calendário = cópia do cliente = o que ele abre), com `ensaio/lib/chegada.mjs` (o mesmo da J06);
    - `ENSAIO_CLIENTES=carteira` roda a carteira inteira do mês, mas o emulador degrada depois de ~8 clientes ("tempo limite de 8000 ms", páginas que não carregam): rode em **lotes de até 8 clientes**, um emulador novo por lote, com um mês sem pastas (ex.: `ENSAIO_MES=2027-02`);
    - escolha o cliente sempre pelo identificador também na tela do Chris (`selectOption(slug)`): o nome do calendário pode vir com outra grafia ("VIP" × "Vip").
