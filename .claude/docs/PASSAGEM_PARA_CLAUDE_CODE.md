# Site Get — Pacote de passagem para o Claude Code
*Escrito por Claude (projeto Design Get) em 09/11/2026 01:40 BRT. Tudo que está aqui foi conferido no repositório e no ar nesta data.*
*Sem senhas, chaves ou dados de clientes. Onde uma chave é necessária, digo o nome e onde ela é usada.*

---

## 0. Como usar este documento

A raiz (`CLAUDE.md`) carrega sozinha em toda mensagem e tem todas as regras. Este arquivo é consulta, aberto só quando o assunto pede: ambientes (1), estrutura (2), combinados antigos (3), o que já foi feito (4), unidades recentes (5-C), pendências (5), bugs (6) e dúvidas (7).

O histórico (estado de 09/11, unidades de 17/11 até a CP308 e as lições de 16–17/11) está em `.claude/docs/historico/PASSAGEM_HISTORICO.md`, sem nada apagado. Cada unidade nova acrescenta uma linha na tabela 5-C **no próprio PR**.

---

## 1. Repositório e ambientes

**Repositório:** `https://github.com/Christopher02-00/GetStarted` — branch principal `main`. Último commit publicado: **`d3e4e76`** (Merge PR #41, 09/11/2026 ~01:35 BRT).

**Publicação:** GitHub Pages direto da branch `main` (raiz do repo; `CNAME` = `get-started.agency`). Cada merge no `main` publica em 1–3 minutos. **Não existe ambiente de testes publicado** — o "teste" é o ensaio local com emulador (abaixo). `_config.yml` exclui do Pages as pastas `rollback_v*` e o `AGENTS.md`.
- Produção: `https://get-started.agency` (`index.html` institucional; `escritorio.html` sistema interno da equipe; `portal-cliente.html` portal do cliente; `calendario.html`/`calendarios.html` calendário por link; `avulso.html` pré-cadastro; `pedido-cliente.html`, `cadastro.html`, `plano-acao.html`). Limpeza 2027 (LZ1, 26/11/2026): `demandas.html`, `painel-tv.html`, `Calendarios_Clientes_Get.html`, `cadastros.html`, `roteiros.html`, `links.html` e `Calendario_Editorial_Interativo_Get.html` saíram do site e do repositório (o histórico do Git guarda).

**Firebase — projeto `get-started-4956d`:**
- **Firestore** (banco principal; ~120 coleções, ~61 mil documentos em 09/11).
- **Auth** — login Google (`signInWithPopup`), e-mail da pessoa é a identidade da equipe; clientes entram no Portal por token/slug (`clientes_portal_tokens`, `sessoes_cliente`), não por Google.
- **Cloud Functions** (Node 22, `functions-get/`, região `southamerica-east1`): `programacaoIndependenteGetI165` (callable — todas as ações do backend passam por ela, despachadas por `acao`), `videoOperacionalGetI165` (gatilho em `videos_producao/{id}`), `postagemOperacionalGetI165` (gatilho em `postagens/{id}`), `acompanhamentoOperacionalGetI165` (agendada a cada 5 min). Deploy das Functions em produção: **não sei** como foi feito da última vez (não há workflow; presumo `firebase deploy` manual pelo Chris/Codex).
- **Rules:** `firestore.rules` (4.828 linhas, 122 KB; perto do teto de 256 KB compilado). Publicação **automática**: workflow `.github/workflows/publicar-rules.yml` roda em push no `main` que toque `firestore.rules` (ou manual) e usa a API REST de Rules com o secret **`FIREBASE_SERVICE_ACCOUNT`** (conta de serviço `claude-site-get@get-started-4956d.iam.gserviceaccount.com`, papéis Firebase Rules Admin + Cloud Datastore Viewer). Rules vigentes em produção = R11 (ruleset `3e9acba6-…`, SHA da fonte `4af247e5…`, igual ao `main`).
- **Storage:** não sei se é usado (não encontrei uso no código do escritório; uploads de vídeo vão por links do Drive).
- E-mails das automações: Functions com secret de e-mail (`emailDeployAtivoI165`/`secrets:[chave…]` em `functions-get/index.mjs`) — nome exato da chave: ver `functions-get/runtime.example.env`.

**Rodar localmente / emulador (já usamos, é o portão obrigatório):**
```bash
git clone https://github.com/Christopher02-00/GetStarted.git && cd GetStarted
npm i -g firebase-tools@15 && firebase setup:emulators:firestore   # Java 21 obrigatório
(cd functions-get && npm i --no-package-lock)   # não há lockfile: npm ci falha
(cd ensaio && npm i && node montar-cdn.mjs)                           # SDK Firebase local, sem CDN
(cd ensaio && npx playwright install chromium)                      # navegador das jornadas
node ensaio/rodar.mjs                 # bateria inteira (desktop) → ensaio/saida/resultado.json + fotos
node ensaio/rodar.mjs --movel         # mesma bateria como celular 390×844 — obrigatória quando mexe em interface
node ensaio/rodar.mjs --jornadas J04  # só uma jornada
node ensaio/explorar.mjs Cecília      # abre o site como a pessoa e tira foto (debug)
```
O ensaio sobe Firestore + Auth + **Functions** emulators com as rules e as Functions do próprio checkout, serve o site em `127.0.0.1`, popula um seed consistente e percorre jornadas por papel no Chromium (Playwright). O gancho no site só liga em `127.0.0.1?ensaio=1` (inerte em produção). Nunca aponta para o projeto real. Detalhes e regras aprendidas: `ensaio/README.md`.
Base real anonimizada (R2): workflow manual `exportar-firestore.yml` gera o artefato `firestore-anonimizado` (3 dias); descompactar em uma pasta local e rodar `ENSAIO_DADOS_REAIS=<pasta> node ensaio/rodar.mjs --jornadas J12`. **Nunca commitar a exportação.**

**CI no GitHub:** `.github/workflows/qa-get.yml` (`.qa-get/`: 4 caminhos reais + 5 mutantes contra o emulador Firestore, Node 24, Java 21) roda em todo PR e push no `main`. É o único check do PR. O portão de jornadas (`ensaio/`) roda **localmente** antes do PR — ainda não está no CI (pendência R4).

---

## 2. Como o site é construído

**Linguagens/libs:** HTML + JavaScript puro (ES modules), CSS inline nas páginas. Firebase Web SDK v10 modular (Firestore, Auth, Functions) carregado por CDN em produção e por cópia local no ensaio. Sem framework, sem bundler, sem TypeScript. `vendor-planejamento/` tem mammoth e pdf.js (leitura de documentos). Functions: `firebase-admin` 14.5, `firebase-functions` 7.4, Node 22.

**Estrutura (517 arquivos):**
| Caminho | O que é |
|---|---|
| `escritorio.html` | Sistema interno da equipe: **52.8 mil linhas / 3,9 MB**, 2 módulos inline + 59 imports locais com `?v=<sha256 do arquivo>` (cache-busting — ao mudar um módulo, atualize o hash no import). Tudo de operação vive aqui: Início, Minhas Demandas, Demandas, Gerência, Central de Clientes, Calendários, Gravações, Vídeos, Postagens, Financeiro, motores de automação (`motorAutomacoes`), roteador `irPara()`. |
| `portal-cliente.html` | Portal do cliente (3.3 mil linhas, 11 módulos): vídeos para aprovar, calendário, referências, pedidos, Stories, propostas. |
| `calendario.html` = `calendarios.html` | Editor/visualizador de calendário por link (`?cliente&t=token&mes=AAAA-MM`). **Devem ser byte a byte idênticos** (duplicata intencional). |
| `gs-*.mjs`, `financeiro-*.mjs`, `stokki-publicacao.mjs`, `codec-central-r80.mjs`, `leitura/*.mjs`, `sessao-publica-i39.mjs` | ~80 módulos de front, nomeados por ticket (`I` = set/out, `CP` = out/nov, `V` = ago/set, `R` = Central). 15 deles duplicados byte a byte em `functions-get/` (contratos compartilhados cliente/servidor, ex.: `gs-providencias-gravacao-cp140.mjs`). |
| `functions-get/` | Cloud Functions: `index.mjs` (4 exports), `central/` (ações da Central/Operação 4.0: agenda, providências, documentos, pedidos do cliente…), `lib/` (validadores compartilhados), `tests/`. 92 módulos. |
| `firestore.rules` | Regras; funções curtas ofuscadas por tamanho (`aa()`, `ae()`, `x6()`…). Mapa útil: `aa()` = membro da equipe ativo; `ae()` = gerência (Chris/Amanda); `ab()` = Chris; `af()/aE()` = sessão de cliente/portal; `x6(d)` = demanda de pedido de ajuste do cliente (imutável). |
| `ensaio/` | Portão de jornadas (abaixo). `rodar.mjs`, `explorar.mjs`, `lib/{emulador,seed,navegador}.mjs`, `jornadas/J01…J14`, `README.md`. |
| `scripts/` | `preflight.mjs`, `regression-critical.mjs` + 60 `regression-v*` — **já falham no `main`** (49 FAIL / falha imediata); não servem de portão hoje. |
| `.qa-get/` | Suíte do CI (única que roda no GitHub). |
| `.github/workflows/` | `qa-get.yml` (CI), `publicar-rules.yml` (rules → Firebase), `exportar-firestore.yml` (R2). `.github/scripts/` tem os dois scripts Node correspondentes. |
| `AGENTS.md` (58 KB) | **Leia inteiro.** Regras de engenharia e todos os incidentes/invariantes acumulados desde julho (Codex). É lei. |
| `CATALOGO_DE_ERROS.md` (269 KB), `RELATORIO_V*.md`, `LEIA-ME_*`, `DIAGNOSTICO_*` | Histórico do Codex (fora do Pages). As pastas `rollback_v*`, os `MANIFESTO_SHA256_*`/`UPLOAD_V*` e os scripts legados de `scripts/` saíram na Limpeza 2027 (LZ2, 26/11); o histórico do Git guarda. |
| `videos/` (32 MB), `Planos.pdf` (catálogo comercial oficial, V80), `vendor-planejamento/` | Mídia e libs. |

**Coleções principais e campos que importam:**
- `demandas` — tarefas. `destinatario` (nome da pessoa), `remetente`/`origem` (`chris`, `sistema`, `cliente`), `status` (`pendente` → `concluida_aguardando_aprovacao` → `aprovada`; `cancelada*`), `prazoData` (`AAAA-MM-DD`), `prazoHora`, `titulo`, `descricao`, `clienteNome`/`clienteSlug`, `tipoEspecial` (`confirmacao_publicacao_v135`, `analise_perfil_cp150`, providências CP140…), `excluido` (soft-delete), `historico[]`, `nivelEscalonamentoDemanda`, `lembretePrazoHojeEm`, `avisoRetaFinalEm`, `emailEnviado`. Demandas `entrada_i54_*` com `tipoPedidoCliente='ajuste_calendario'` são **imutáveis pelo site** (só `emailEnviado`).
- `videos_producao` — vídeos. `cliente`, `clienteNome`, `titulo`, `status` (`aguardando_edicao` → `aguardando_aprovacao` → `aguardando_cliente` → `aprovado` → … `finalizado`), `editorAtribuido` + `editorAtribuidoEm/Por`, `data` (dia da gravação — todo vídeo real tem), `postagemId` (ponteiro canônico), `correcao`/`correcaoSolicitadaEm`, `agendamentoId`, `calendarItemId`.
- `postagens` — uma por vídeo (`id` determinístico `video_<videoId>`). `videoId` (ponteiro de volta — Functions rejeitam ponteiro só de um lado), `status` (`aguardando_legenda` → `aguardando_agendamento` → `agendado` → `postado`; `cancelada_*`, `arquivada_sem_postagem`), `legenda`, `dataAgendada`/`horaAgendada`, `postadoEm`, `legendaPendenteAoAgendarI90`, `confirmacaoPostagemCriada`. Stokki: `textosPorPlataformaI164`/`legendaInstagram|Tiktok|Youtube|Linkedin`.
- `agendamentos` — gravações. `cliente`, `data`, `hora`, `equipe[]`/`filmmaker`, `qtdVideosPlanejados`, `sessaoPlanejamentoVersao` (1 = sessão moderna) + `sessaoItensPlanejados[]`, `mesCalendario`, `sessaoOrdem`, `status` (`agendado` → `realizado`), `aprovacao`.
- `calendarios` (+ `calendarios_versoes` backup, `calendarios_envios_cecilia_i92`, `calendarios_ajustes_internos_cp123`, `continuidade_calendarios_i164`) — id `<slug>__<AAAA-MM>` ou por cliente; `items[]` (`itemId`, `name`, `day` = só posição visual, `desc`, `legenda`, `fmt`, `dataPostagem`), `aprovacaoMeses[AAAA-MM]` (`rascunho` → `aguardando_interna` → `aprovado_interno` → `liberado`; `ajuste_interno`), `comments`.
- `planejamento_social_i155/{MES__cliente}` — ciclo da Operação 4.0 (Central): `incluido`, revisão, documento recebido; `processo_calendarios_i164/ativo` liga o processo (muda o menu da Cecília).
- Clientes: `clientes_config/{slug}` (`tipoCliente`, `clienteInativo`, `whatsappCobranca`, cortesias, `semConteudoRecorrente`), `clientes_extras` (carteira operacional), `clientes_acesso` + `clientes_portal_tokens/{token}` (Portal), `clientes_encerrados` (saídas; soft), `contratos_cliente` (financeiro: `vigencias[]`, `valorVigente`, `primeiraCompetencia`), `pagamentos_mensais/{slug_AAAA-MM}` (`status` canônico `pago|isento|cancelado|aberto`), `financeiro_lancamentos`, `clientes_ciclo_financeiro` (ledger, só Chris), `contatos_clientes_financeiro` (PII, só Chris), `negocios` (funil, só Chris), `reunioes_vendas`, `propostas_portal_*`.
- Equipe: `usuarios_equipe/{email}` (`pessoa`, `email`, `ativo`, `excluido`, `uid`), `emails_equipe`, `ausencias`, `sessoes_equipe`, `sessoes_gerencia`.
- Outros: `providencias_gravacao_cp140` (id `prov140_<hash>`, campo `id` tem de ser igual ao caminho), `demandas_cliente`/`avisos_do_cliente`/`referencias_cliente` (vindos do Portal), `campanhas`, `stories_semanais`/`stories_clientes`/`stories_diarios_execucoes` (cadeia parada desde 02/10), `checklist_execucoes`, `log_automacoes` (14 mil docs — `motor_executado`, `postagem_orfa_bloqueada`…), `sistema/*` (`motor_lock` com `ultimaExecucao`, marcadores diários), `config_*`, `get_academy`.
- Datas são strings `AAAA-MM-DD`; carimbos são Timestamp ou ISO string conforme a idade do documento (leitura deve aceitar os dois).

**Papéis (identificados pelo e-mail Google → `EMAIL_PARA_PESSOA_EQUIPE` no `escritorio.html` + `usuarios_equipe` ativo + lista fixa nas rules):**
- **Chris** — CEO/admin: tudo; exclusivos: Financeiro, Mensalidades, Régua, Contratos (valor), Negócios, Reuniões, ledger, "Operar perfil da equipe" (age como outro papel com recibo), legendas (desde CP183), aprovação de qualidade de vídeo, análise de perfil (CP126/CP150).
- **Amanda** — Social Media chefe / gerência: revisa e libera calendários, distribui vídeos, Central de Clientes operacional, entrada/saída de clientes, referências e documentos, preparação; **sem** Financeiro/Negócios/Projetos Avulsos.
- **Cecília** — produção/coordenação: agenda gravações, confirma gravação (cria vídeos), agenda/publica/confirma postagens, Stories, cofre (só leitura), conferência de calendários, providências de gravação (coordena). Rules negam a ela contratos/mensalidades/encerrados.
- **Helo, João Victor** — editores (fila "Vídeos em Edição", enviar link, corrigir). **Nathan** — editor + filmmaker. **Luís** — filmmaker (só as próprias sessões; modo de campo; envia materiais V100). **Yas** — artes.
- **Cliente** — Portal por token/slug: aprova vídeos, lê calendário liberado, envia referências/pedidos, Stories liberados, propostas (PIN).
- Desligadas (não reativar): Gabrielle (04/11), Fernanda, Júlia. Ainda aparecem em listas do código (pendência de saneamento).
- Itens de um papel **não existem no DOM** dos outros (isolamento real, não CSS). Troca de papel limpa caches/listeners/DOM (V110).

**Rules e Functions — o que existe:** rules por coleção com helpers por papel; demandas/calendários/postagens com contratos de transição; coleções financeiras só gerência/Chris; Portal por sessão de cliente (`sessoes_cliente/{uid}`); bloco genérico `match/{AC}/{AE}` no fim para coleções simples. Functions: uma callable única com dezenas de `acao` (providências, vínculos, documentos, pedidos, entrada de perfil, agenda, canais, transmissões, planejamento social, central/preparação…), dois gatilhos de sincronização vídeo↔postagem (rejeitam seed/ponteiros inconsistentes com códigos `i165/ponteiros`, `i165/fato-futuro`), e um agendador de 5 min. Todas devolvem erros `FAILED_PRECONDITION` com `details.codigo` (`i165/…`) — a UI mostra a mensagem.

---

## 3. Regras e combinados

**Processo (vigente desde 08/11/2026, decidido pelo Chris):**
1. Todo pedido vira **árvore de impacto + 1 ficha por unidade** (escritores, leitores, papéis, rules, legado). Skill `get-arvore-do-pedido`.
2. **Um PR por unidade**, branch própria, menor diff que resolve a causa-raiz. Skill `get-mudanca-segura`.
3. **Portão obrigatório antes do PR:** `node ensaio/rodar.mjs` verde (hoje 182/182) e, quando toca interface, também `--movel`. Bug novo → jornada nova no mesmo PR, **vermelha antes e verde depois** (contraprova). Skill `get-prova-de-jornada`.
4. PR com 5 blocos: **Entendimento / Alterações / Provas de validação / Riscos-pendências / Próximo passo**. Esperar o CI, merge, conferir no ar (`fetch` do arquivo em get-started.agency), atualizar os docs do projeto no mesmo dia. Rollback = `git revert`. Skill `get-publicacao-e-rollback`.
5. Chris autorizou Claude a fazer branch → PR → CI → merge → conferência **sozinho** ("eu autorizo tudo, siga em frente"). O que ainda **pede aviso antes**: publicar **rules** no Firebase (hoje automático via workflow, então avisar no PR), deploy de **Functions**, qualquer **escrita em dados de produção** (migração/correção) — essas exigem ok nominal.
6. Sempre que um pedido contrariar `AGENTS.md`/invariantes, **dizer qual é a regra vigente e esperar a decisão**, em vez de executar.
7. Comunicação com o Chris: português, linguagem simples ao fechar etapas, dizer sempre a próxima etapa e quantas faltam, nunca deixar nada em aberto, só dar por concluído a 100%.

**Padrões de código:** JavaScript puro no estilo do arquivo (funções nomeadas por ticket, ex.: `demandaImutavelPorRegraV113`, `abrirFilaMinhasCp179`); comentário curto no ponto da mudança citando a ficha (F-xx) e o motivo; sem bibliotecas novas; sem globais novos; módulo novo só quando for domínio novo; atualizar o hash `?v=` do import ao mudar um `.mjs`; `calendario.html` e `calendarios.html` sempre iguais; `escAttr()` em atributos HTML; soft-delete sempre (`excluido:true`); falha de leitura **nunca** vira lista vazia/zero (mostrar indisponível e manter o último retrato); trava de clique duplo antes do primeiro `await`; releitura pós-commit antes de dizer "sucesso".

**Não mexer sem autorização do Chris:** `firestore.rules` (publica sozinho ao fazer merge — então o PR já é a publicação), `functions-get/` em produção, dados de produção (nenhuma migração/correção sem prévia zero-write + ok nominal), coleções financeiras e `negocios` (privacidade do Chris), identidade canônica de clientes (Zeiss/Zeens, Master Chef, Hitech≠Rodrigo, Emanuelle), reativar pessoas desligadas, apagar fisicamente qualquer coisa, a pasta histórica `~/Documents/site get`, e os `rollback_v*`.

**Decisões importantes e motivos:**
- Manutenção passou 100% para Claude em 08/11 (antes ChatGPT/Codex); meta de confiabilidade **99,9%**: nada chega ao `main` sem o portão verde; toda regressão vira jornada.
- O ensaio roda as **Functions reais** no emulador (não mocks) porque muitos contratos vivem no servidor (ponteiros, assinaturas, ordem do fluxo).
- Rules publicam por workflow com conta de serviço só-leitura+rules (criada pelo Chris em 08/11) para não depender de `firebase deploy` manual.
- A sentinela de rules mede **escritas negadas** (o site tentou gravar onde a regra proíbe). As frases "maximum of 1000 expressions"/"evaluation error" no log do emulador são diagnóstico verboso de pedido já negado — **não** acontecem em produção (provado por bisseção em 09/11). Não "corrigir" rules por causa delas.
- Stories (J07) ficou fora da bateria: cadeia parada desde 02/10 (Gabrielle inativa).
- Os scripts legados de `scripts/` (preflight, regression-*) foram apagados na LZ2 (26/11); o portão real é `ensaio/` + `.qa-get/`.

**Legado/frágil (cuidado):**
- `escritorio.html` é um arquivo só de 3,9 MB; ferramentas de busca precisam de `grep -n -o` com janelas (linhas de 100 KB). Nunca fazer substituição global.
- Documentos antigos sem campos novos (`excluido`, `data`, `itemId`, `sessaoPlanejamentoVersao`): toda leitura precisa de default; rules usam `.get(campo, default)`.
- `castaDosClientes()` (classificação mensalista/avulso/encerrado) lê coleções financeiras — para Cecília as rules negam e a casta fica vazia (F-12, aberta).
- Motores de login (`motorAutomacoes`: ~40 varreduras, lock em `sistema/motor_lock` de 60 min, manutenção diária): escrevem em `demandas`, `postagens`, `sistema`; qualquer mudança neles precisa da J12 com base real.
- Itens de calendário legados sem `itemId` (índice + nome como identidade) — migração V102 só por ação explícita do Chris.
- Fusões de clientes com aliases (Zeiss, Master Chef) — leitura por alias, nunca cópia.

---

## 4. O que já foi feito

**Tudo abaixo está no GitHub (`main`) e no ar. Não existe código passado nesta conversa que não tenha sido commitado** — a única coisa que vive só na minha máquina é a exportação anonimizada do banco (`~/.dados-ensaio/exportacao/`), que **não pode** ir para o repo; gere a sua pelo workflow.

| Quando (BRT) | O quê | Onde |
|---|---|---|
| 08/11 00h–04h | Diagnóstico: por que toda correção quebrava outras (sem portão, scripts vermelhos, arquivo gigante). Docs `SITE_GET_00/01/02` + 4 skills no projeto Design Get. | projeto |
| 08/11 manhã | Gancho de ensaio inerte em `escritorio.html`/`portal-cliente.html`/`calendario(s).html` (`127.0.0.1?ensaio=1`); harness `ensaio/` com emuladores Firestore+Auth+Functions, seed consistente, login Google sintético, Chromium. | PR #28, #29 |
| 08/11 12h | Jornadas J01 (login por papel), J02 (demanda), J03 (gravação/filmmaker), J04 (vídeo ponta a ponta com Functions), J05 (Portal A≠B), J09 (troca de papel), J10 (Financeiro só Chris). | PR #29 |
| 08/11 | J11 (Luís envia materiais V100 → fila da Amanda) + sentinela de rules. | PR #30 |
| 08/11 | J06 Calendário 4.0 completo (Amanda inclui ciclo + documento → Chris edita e envia → Amanda libera → cliente lê → Luís modo gravação), 8 casos. | PR #31 |
| 08/11 | **F-02 rules**: `aA()/dZ()/XJ()/QcE()` liam `excluido` sem default — cadastro antigo derrubava toda leitura da pessoa. + workflow `publicar-rules.yml`. | PR #32 |
| 08/11 | **F-07**: `console.error` de agenda de reuniões para Luís/Nathan a cada carga. **F-08**: placeholder com `\n` literal. | PR #33, #34 |
| 08/11 | Bateria em celular 390×844 (`--movel`). | PR #35 |
| 08/11 20h–21h | Publicação de rules via API REST (não `firebase deploy`), retry em 5xx; conta de serviço + secret `FIREBASE_SERVICE_ACCOUNT` (Chris pelo Chrome). **R11 publicada no Firebase.** | PR #36, commit `9c666ef` |
| 08/11 22h | Workflow `exportar-firestore.yml` (export anonimizado só-leitura) + 3 correções do próprio export (`__id`, hashes, paginação, e-mails da equipe). | `b24b181`, `9dae979`, `c8ca6cc`, `867060f` |
| 09/11 00h | **F-16**: varreduras de demandas (escalonamento, lembrete de prazo, reta final) abortavam ao tentar gravar em pedido de ajuste do cliente (imutável por regra); e-mail repetiria. Helper `demandaImutavelPorRegraV113` + try/catch por item. | PR #37 |
| 09/11 00h | **F-18**: aviso falso "Não consegui atualizar as ausências" (validar da conferência I55 chamado após conclusão). | PR #38 |
| 09/11 00h | Ensaio R2: `seedReal` (base anonimizada), **J12** tour por papel (todas as telas), sentinela reescrita, limpeza de emuladores órfãos, seed de vídeos com `data`. | PR #39 |
| 09/11 01h | **F-01**: faixa do filtro escolhido abre sempre em Minhas Demandas (+ J13). | PR #40 |
| 09/11 01h | **F-09**: leitura da Entrada de perfil (CP126) não trava a navegação; clique em "Calendários e conteúdos" não é mais ignorado (+ J14). Hash do import atualizado. | PR #41 |

Portão atual: **47/47 casos** (J01–J06, J09–J14 + 2 sentinelas), desktop e celular, sobre `main d3e4e76`.

---

## 5-C. Unidades recentes (da CP309 em diante; as anteriores estão no histórico)
| Unidade | Situação | Onde |
|---|---|---|
| DI CP309 (12/12, Chris) — Financeiro: a saída das empresas do grupo criou mensalidades que somavam de novo a cobrança agrupada (dezembro inflado) | ✅ no ar 12/12 (PR #307, squash 2f46794; CI 4 baterias verdes; arquivos no ar conferidos por hash; dezembro e janeiro conferidos na tela do Chris, com os valores esperados). Só cálculo e tela: `financeiro-core.mjs`, `financeiro-ui-v104.mjs`. Nenhum registro alterado. J165. |
| DJ CP310 (12/12, Chris) — Financeiro acusava dois registros de saída da Zeiss; o segundo é a marca da unificação antiga | ✅ no ar 12/12 (PR #308, squash b12bedb; CI 4 baterias verdes; arquivos no ar conferidos por hash). Só leitura da tela: `financeiro-ui-v104.mjs` usa a regra R4 da Central. Nenhum dado muda. J166. |
| DK CP311 (12/12, Chris) — no Windows, o ensaio desistia na primeira carga das Functions (espera de 10 s do firebase-tools) | ✅ no main 12/12 (PR #309; CI 4 baterias verdes). Só ferramenta de teste: `ensaio/lib/emulador.mjs` define a espera em 90 s. |
| DL CP312 (12/12, Chris) — P17: jornadas com mês fixo parariam o portão em 01/02/2027 | ✅ no ar (#311, `c719c9b`, 12/12). Só ensaio: meses relativos (`mesEnsaio`) e relógio adiantado para provar a virada. Nada do site muda. |
| DM CP313 (12/12, Chris) — regra nº 1 na raiz (de ponta a ponta, para todos os clientes, para não voltar) e catálogo único de erros | ✅ no ar (#310, `5243cd3`, 12/12). Documentos, skills e o teste `regra-principal` no GitHub. Nada do site muda. |
| DN CP314 (12/12, Chris) — a correção da saída duplicada falsa (CP310) só cobria a Zeiss; agora vale para qualquer cliente | ✅ no ar (#312, `61654f5`, 12/12), hash conferido no ar. Só leitura no núcleo do Financeiro. Nenhum dado muda. J167. |
| DO CP315 (12/12, Chris: "Pode criar") — botão "Escolher a saída correta" no aviso do Financeiro, para qualquer cliente | ✅ no ar (#313, `1786931`, 13/12), hashes conferidos no ar. Grava só `saidaAtivaId` na ficha e soft-delete das outras saídas, pelo clique do Chris. Contrato e mensalidades não mudam. J168. |
| DP CP316 (13/12) — a lista «Escolher a saída correta» fechava sozinha quando o Financeiro se redesenhava (achado pela J168, que falhou no CI do PR 314) | ✅ no ar (#315, `4bd5ed2`, 13/12), hashes conferidos no ar. Só tela: guarda a lista aberta. Nada grava, nenhum dado muda. J168 caso 1b. |
| DQ CP317 (13/12, Chris: "Sim, corrija") — «Editar grupo» em Mensalidades fechava e perdia o que foi digitado quando a tela se redesenhava | ✅ no ar 14/12 (#316, merge 012aa5b; hashes iguais; vigias 0 vermelhos, 0 travados). Só tela: guarda a lista aberta e os campos mudados. Nada grava. J169. |
| DR CP318 (14/12, Chris: "Sim, troque") — «Editar grupo» trazia nomes de cliente escritos no código (exemplos e nome do grupo preenchido) | ✅ no ar 14/12 (#318, merge 002cb23; hashes iguais). Só tela: exemplos neutros, nome só do servidor. J170. |
| DS CP319 (14/12, Chris: padrão 2.0, etapa 1 de 6) — regras de commit conferidas pela máquina, não pela leitura | ✅ vale com o merge (só repositório: `.githooks` + passo no qa-get). 18 controles no autoteste. |
| DT CP320 (14/12, Chris: padrão 2.0, etapa 2 de 6) — um PR por correção: PR só de documento não roda a bateria; a linha da PASSAGEM entra no próprio PR | ✅ vale com o merge (só rotina do GitHub). |
| DU CP321 (14/12, Chris: padrão 2.0, etapa 3 de 6) — publicação em um comando: `node .github/scripts/publicar-pr.mjs <PR>` espera o CI, faz o merge, confere o hash no ar e roda os vigias | ✅ vale com o merge (só repositório). |
| DV CP322 (14/12, Chris: padrão 2.0, etapa 4 de 6) — raiz única e curta no `CLAUDE.md` (com "terminou, para"); o `CLAUDE.local.md` só guarda o privado | ✅ vale com o merge (só documento). |
| DW CP323 (14/12, Chris: padrão 2.0, etapa 5 de 6) — PASSAGEM 101 → 34 KB e AGENTS.md 119 → 40 KB; histórico byte a byte em `.claude/docs/historico/` | ✅ vale com o merge (só documento). |
| DX CP324 (14/12, Chris: "Sim, e publique tudo") — o mês da saída continua sendo do cliente (Divina 2026-12 "não pertence à carteira") | ✅ no ar 14/12 (#325, merge 4cacdb6; Functions 14/14 "Successful update"). Vigia da liberação: Divina e Fedalto 2026-12 voltaram a ser avaliadas; Divina 2026-12 abre para a Amanda sem o aviso. Pendente: descartar os 2 ajustes internos (Amanda devolve, Chris descarta). J171, J163. |
| DY CP325 (14/12, Amanda: "não consigo subir arte para a Cecília") — post avulso grava pelo servidor (ficou de fora da CP294–CP303) | ✅ no ar 15/12 (#327, merge b9c54c9; Functions 14/14 "Successful update"; vigias verdes). Prova na operação: a próxima arte real da Amanda (Chris escolheu: sem post de teste). J172, J154. |
| DZ CP326 (16/12, Amanda: "não sei o que os filmmakers já subiram"; Chris: "Registro rápido da Cecília") — registro rápido de gravações, demanda "Subir as gravações no Drive" pelo servidor e acompanhamento da Amanda | ✅ no ar 16/12 (#329, merge bfede6b; Functions 14/14; tela conferida no ar: 24 subiram, 1 hoje, 0 atrasadas; vigias 0 vermelhos, 0 travados) |
| EA CP327 (16/12, Chris: "coloque eu como opção de editor") — o Chris entra na lista de editores (tela, servidor e Raio-X); a Amanda direciona vídeos para ele | ✅ no ar 16/12 (#331, merge e52d70d; Functions 14/14; no ar a Gerência mostra «Escolher editor...» com Helo, João Victor e Chris; vigias 0 vermelhos, 0 travados) |
| EB CP328 (17/12, Amanda: "não está aparecendo aqui essa aba de gravações") — «Gravações» fica na barra de Chris e Amanda com a Central ativa e abre direto «📋 Gravações dos filmmakers»; Captação e Cecília sem mudança; J175 | ✅ no ar 17/12 (#333, merge 1f9bc32; no ar como Chris: «Gravações» na barra abre a aba com 31 gravações, 30 subiram; vigias 0 vermelhos, 0 travados) |

## 5. Pendências

| # | Título | O que fazer e por quê | Prioridade | Afeta | Situação |
|---|---|---|---|---|---|
| P1 | **F-12 — casta da Cecília** | `castaDosClientes()` lê `contratos_cliente`/`pagamentos_mensais`/`clientes_encerrados`, negados à Cecília; casta vazia em 12 telas (comportamento permissivo, console com erro a cada carga). Caminho recomendado: projeção `castas_operacionais/{slug}` mantida por Function + regra de leitura para a equipe + J13-bis "Cecília classifica igual à Amanda". Precisa de ok nominal (rules + Function + migração zero-write). Ficha completa em `fichas/2026-11-08-achados-do-ensaio-r2.md`. | média | `escritorio.html` (castaDosClientes, clientesForaDoConteudo, mapaTipoCliente), rules, Functions; papel Cecília | não começou (bloqueada por decisão do Chris sobre Function+rules) |
| P2 | **J08 — jornada do motor** | Provar que `motorAutomacoes` completa a rodada no login de Chris/Amanda sem "falha em …" e grava `log_automacoes` `motor_executado`; hoje só é coberto indiretamente pela J12. | média | `escritorio.html` motores; Chris, Amanda | não começou |
| P3 | **Stokki multi-plataforma** | Jornada: vídeo da Stokki → legendas por plataforma (`textosPorPlataformaI164`, IG/TikTok/YouTube/LinkedIn) → Cecília agenda → publicação (`stokki-publicacao.mjs`). Cliente ativo, últimas postagens 14/10. | média | `escritorio.html`, `stokki-publicacao.mjs`, `postagens`; Chris, Cecília | não começou |
| P4 | **F-14 — duração dos motores no login** | No emulador o motor `postagensEsquecidas` passa dos 8 s de `etapaSegura` e sofre "Transaction lock timeout" (artefato do emulador). Medir em produção (gravar duração em `log_automacoes`) antes de decidir mover para Function agendada. | baixa | motores; Chris, Cecília | não começou |
| P5 | **F-17 — `undefined` em vídeo sem `data`** | `<div class="meta">${v.data}</div>` (3 templates em "Meus Vídeos") → `esc(v.data||'')`. Só legado/seed; produção tem o campo em 1101/1101. | baixa | `escritorio.html` lista do editor; Helo/JV/Nathan | não começou |
| P6 | **D-01 — vídeo órfão em laço (dado)** | Vídeo `A4RgTS8ElTE961tJQjfe` (Juliane Nerone — story para reels, aprovado 04/08): o conciliador V118 tenta a cada rodada e falha; 196 `postagem_orfa_bloqueada` desde 31/08. Decisão humana (arquivar ou corrigir estado) + código: parar de tentar após N recusas do mesmo id. | média | dados de produção; motor V118 | bloqueada (decisão do Chris) |
| P7 | **F-03/F-04 — saneamento** | Negações legítimas logadas como `console.error` (classificar por papel → `console.info`); ids trocados `navMinhasDemandas` (Anotações) × `navMinhasDemandasAtribuidas` (Minhas Demandas). | baixa | `escritorio.html` | não começou |
| P8 | **Pessoas desligadas no código** | Remover Gabrielle/Fernanda/Júlia de `FUNCIONARIOS`, `EMAIL_PARA_PESSOA_EQUIPE`, `EMAILS_EQUIPE_SEMENTE` e listas de rules (`emailDaEquipeSemente()`), preservando autoria/histórico. Rules + site juntos na mesma entrega (regra da Yas, `AGENTS.md`). | média | `escritorio.html`, `firestore.rules` | não começou |
| P9 | **Segurança de superfície** | `SENHA_GERENCIA_COFRE` e um literal de senha em texto puro no `escritorio.html` (~l. 19670 e ~3433); `CATALOGO_DE_ERROS.md` e relatórios públicos no Pages. Mover segredo para Function/claims; excluir docs internos do Pages via `_config.yml`. | alta | `escritorio.html`, `_config.yml` | não começou (precisa de decisão: onde guardar a senha do cofre) |
| P10 | **R3 — cobertura de cliques** | `claude/ferramentas/verificar_caminhos.py` já mapeia cliques/rotas/ids (baseline 0 quebrados); evoluir para "handler sem jornada = vermelho" + mutação automática. | média | ensaio | não começou |
| P11 | **R4 — portão no CI + rules nas duas direções** | Rodar `ensaio/rodar.mjs` no GitHub Actions a cada PR (precisa Java 21, Chromium, ~12 min) e rodada diária contra o `main`; jornada de rules permitido/negado por papel e coleção. | alta | `.github/workflows`, ensaio | não começou |
| P12 | **R5 — concorrência e rede** | Duas abas, falha de rede no meio da escrita ("erro nunca vira zero"), tempo até tela utilizável. | média | ensaio | não começou |
| P13 | **Backlog do Codex** | `~/site Get — atualizado/07_PENDENCIAS_E_RETOMADA/PENDENCIAS.json` (47 itens, 20/10): P37 aviso soma meses, P38 observações públicas com instrução interna, P39 e-mail individual falha, P15 lentidão, P11 celular real. Triar um a um com ficha. | média | vários | não começou |
| P14 | **Deploy das Functions por workflow** | Hoje não sei como as Functions chegam à produção; criar workflow (`firebase deploy --only functions`) com a conta de serviço (precisa de papel extra: Cloud Functions Developer + Service Account User) — só com ok do Chris. | média | `functions-get/`, workflows | bloqueada (papéis IAM) |
| P15 | **Scripts legados vermelhos** | Resolvida em 09/11/2026: Chris decidiu aposentar `scripts/preflight.mjs`/`regression-critical.mjs`; o `ensaio/` é a suíte oficial e o `AGENTS.md` foi atualizado. | — | `AGENTS.md` | concluída |
| P16 | **Simplificar `abrirCentral` na J06** | Com F-09 publicado, o laço de 5 tentativas da J06 pode cair para 1 clique. | baixa | `ensaio/jornadas/J06` | não começou |
| P17 | **Jornadas com mês fixo (22/11)** | 2026-12 aparece em 29 lugares das jornadas. Desde 22/11 as jornadas da Amanda escolhem o mês explicitamente (`escolherMesCentral`), então não quebram em 1º/12, quando a Central passa a abrir em 2027-01. A partir de **01/02/2027** o servidor recusa envio para 2026-12 (CP249: só do mês passado em diante): migrar para meses relativos (`somarMes(mesAtualBRT(), n)`, como J105–J107), começando pela J06 e pelas que dependem do ciclo dela (J49, J55, J60…). | alta (prazo 31/01/2027) | `ensaio/jornadas` | ✅ resolvido na CP312 (linha DL) |

---

## 6. Bugs e problemas conhecidos

- **F-12 (Cecília, casta vazia)** — reproduzir: entrar como Cecília, abrir Início; console mostra "Não consegui classificar as castas: … false for 'list'". Causa e caminho em P1. Tentado: nada ainda (só diagnóstico; não ampliar regras financeiras).
- **D-01 (vídeo órfão em laço)** — reproduzir: entrar como Chris com base real; console "V118: órfão preservado para conferência … A4RgTS8ElTE961tJQjfe". Ver P6.
- **F-14 (motor no emulador)** — reproduzir: `ENSAIO_DADOS_REAIS=<pasta> node ensaio/rodar.mjs --jornadas J12` com `ENSAIO_PAPEIS=Chris,Cecília`: "postagensEsquecidas Transaction lock timeout" / "tempo limite de 8000 ms". É carga do emulador (transações seriais + Functions nos gatilhos); produção registra "rodada completa". Não tratar como bug do site sem medir.
- **F-17** — reproduzir: vídeo sem `data` na fila do editor → texto `undefined`. Só seed/legado.
- **Scripts `scripts/*.mjs` falham no `main`** (pré-existente; 49 FAIL idênticas antes e depois de qualquer PR nosso). Não é regressão nossa.
- **Emuladores java órfãos** — se o Chromium "Target crashed" no ensaio, `pkill -f cloud-firestore-emulator; pkill -f functionsEmulatorRuntime` (o `parar()` já faz; só acontece se o processo for morto no meio).
- **Transaction lock timeout no ensaio** — nunca listar coleção por REST durante uma transação do app; esperar o sinal da UI (regra 1 do `ensaio/README.md`).
- **Chamadas 400 `i165/*` com base real** — a maioria é anonimização ou base incompleta; conferir `ensaio/.runtime/functions-chamadas.log` antes de abrir ficha contra o site.
- **14/11: Homebrew sumiu do Mac do Chris** (`/opt/homebrew` vazio): sem `node`, `gh`, `firebase-tools` nem Java. O portão local não roda; o CI do GitHub roda. Há um node 22 em `~/site Get — atualizado/.../RUNTIME_PERSISTENTE/node-v22.23.4-darwin-arm64/bin/node` para scripts avulsos. Reinstalar: Homebrew + `brew install node gh openjdk` + `npm i -g firebase-tools` + `gh auth login`.
- **No Mac do Chris** o shell remoto do Claude não sobe por falta de disco (< 17 GB livres) — irrelevante para o Claude Code local, mas explica por que downloads passaram pelo Chrome.

---

## 7. Dúvidas em aberto (dependem do Chris)

1. **D-01** — vídeo *Juliane Nerone — story para reels*: arquivar vídeo+postagem ou corrigir o estado?
2. **P9** — onde guardar a senha do cofre (Function com claim? Secret Manager?) para tirá-la do HTML.
3. **P14** — autorizar papéis IAM extras na conta `claude-site-get` para deploy de Functions por workflow? (Hoje: só rules + leitura.)
4. **P15** — aposentar `scripts/preflight.mjs`/`regression-critical.mjs` em favor do `ensaio/`?
5. **P1** — ok para criar a projeção `castas_operacionais` (Function + regra + migração zero-write)?
6. **Stories** — confirmar que a cadeia de Stories está mesmo desativada (sem J07), ou se volta com outra pessoa.
7. **R2 como rotina** — rodar a exportação anonimizada toda semana (workflow + download) e a J12 sobre ela?
8. Como as **Functions** foram publicadas da última vez (`firebase deploy` manual? por quem?) — não sei.
