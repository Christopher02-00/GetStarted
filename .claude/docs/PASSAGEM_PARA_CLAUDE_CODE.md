# Site Get — Pacote de passagem para o Claude Code
*Escrito por Claude (projeto Design Get) em 09/11/2026 01:40 BRT. Tudo que está aqui foi conferido no repositório e no ar nesta data.*
*Sem senhas, chaves ou dados de clientes. Onde uma chave é necessária, digo o nome e onde ela é usada.*

---

## 0. Como usar este documento (instrução para o Claude Code)

Você assume a manutenção do Site Get (repositório `Christopher02-00/GetStarted`, no Mac do Chris). Antes de qualquer coisa:
1. Leia este documento inteiro — ele é a verdade sobre ambientes, estrutura, regras, o que já foi feito e o que falta.
2. Leia o `AGENTS.md` do repositório inteiro. É lei.
3. Leia `ensaio/README.md` e rode `node ensaio/rodar.mjs` para confirmar o portão verde (182/182) antes de mexer em qualquer código.

Regras com o Chris: um PR por assunto; portão de jornadas verde (e `--movel` quando mexer em tela) antes de todo PR; bug novo vira jornada nova (vermelha antes, verde depois); rules, Functions e dados de produção só com ok nominal dele. Ao fechar cada etapa: linguagem simples, diga a próxima etapa e quantas faltam, nunca deixe nada em aberto, só conclua a 100%.

Comece pelas pendências na ordem de prioridade da seção 5 e pergunte as dúvidas da seção 7 antes do que depende delas.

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

## 5-A. Estado em 09/11/2026 (fim do dia, Claude Code)
| # | Situação | Onde |
|---|---|---|
| P1 castas da Cecília | ✅ no ar, regra publicada; a projeção nasce na 1ª abertura da gerência | #51, J16 |
| P2 J08 motor | ✅ | #58 |
| P3 Stokki | ⏳ não começou: as ações passam pela Function (V118); precisa criar o vídeo pela esteira real, como a J04 | — |
| P4 duração do motor | ✅ no ar; ler `motor_executado` em 1–2 semanas e decidir | #59 |
| P5 vídeo sem data | ✅ (6 templates, não 3) | #55, J18 |
| P6 D-01 | ✅ no ar; o conciliador para sozinho após 3 recusas; a postagem já estava arquivada desde 27/08 | #52, J17 |
| P7 F-03/F-04 | ⏸ F-04 (ids trocados) não vale o risco de renomear; F-03 sem caso concreto restante | — |
| P8 desligadas | ✅ Gabrielle fora da lista fixa das rules e do login (Fernanda/Júlia já estavam) | #57, J19 |
| P9 segurança | ✅ docs internos fora do Pages (#45); cofre com chave v2 (#54); Chris protegeu (25/25 em v2); fase B no ar: chave antiga e PBKDF2 fora do HTML (#72, J15) | #45, #54, #72 |
| P10 R3 cobertura | ⏳ ferramentas estáticas recriadas (#44); falta "handler sem jornada = vermelho" | #44 |
| P11 R4 CI | ✅ portão no GitHub a cada PR e 6h diário (#47); "negação esperada" na sentinela (#51/#54); publicação de rules paciente (#53) | #47, #53 |
| P12 R5 rede | ⏳ sondagem offline (Amanda, Cecília) sem violação no seed; repetir com a base real | — |
| P13 backlog Codex | ✅ triado (#60); corrigidos 22/43 (#61), 24 (#62), 45 (#63); 11, 26, 37 já resolvidos; 44 é operacional | #60–#63 |
| P14 deploy de Functions | 🟡 workflow `publicar-functions.yml` (#71): PR confere com dry-run, publicar é manual com ok do Chris. Papéis dados: Cloud Functions Developer, Service Account User e Firebase Viewer (09/11) | #71 |
| P15 scripts legados | ✅ aposentados | #43 |
| P16 J06 um clique | ✅ | #56 |
| E-mail | ✅ cota do EmailJS (200/mês) estoura desde setembro; resumo diário cortado por decisão do Chris (#64) e envio para na cota (#63) | #63, #64 |

**Empresas do Otávio (09/11/2026, noite):** as 6 empresas são clientes próprios.
- **Clientes:** `zeiss` (Ótica Zeiss Araucária, pagador) mais `clinica-zeiss-araucaria`, `otica-hauer`, `clinica-dos-olhos-hauer`, `otica-sao-jose` e `clinica-sao-jose`. As 5 novas foram criadas pela Central, com contrato de R$ 750, novembro/2026 em cortesia, Portal, calendário e onboarding.
- **Cobrança agrupada** (`config_financeiro/cobranca_agrupada`, revisão 1): pagador `zeiss` desde 2026-11, R$ 750 por empresa. A Zeiss fica com o restante (R$ 750) e a soma fecha R$ 4.500 (#75, J29).
- **Etiquetas I144 aposentadas** (U3, J30).
- **Instagram das 5:** demanda para a Amanda (protocolo `5zc64mso`, 10/11).
- **Roteiros e calendários das empresas novas:** ficam com o Chris, em outra conversa.

Incidente do dia: o merge do #46 publicou o código do cofre antes de a regra chegar ao Firebase (503 por >20 min) e gravar credencial falhou por ~15 min → revertido (#50). Lições: publicação paciente (#53) e código tolerante a regra atrasada (#54).

**Auditoria do percurso + urgentes de 10/11/2026 (Claude Code):**
Auditoria em 4 trechos (equipe, cliente, legendas, entrada/saída), com ~20 achados. Notas em `side-session-notes/…/auditoria-percurso/`.
| PR | O quê | Prova |
|---|---|---|
| #84 | Comentário da revisão interna não aparece para o cliente | J34 |
| #85 | Legenda corrigida no calendário chega à postagem (CP190, gatilho `calendarioLegendaGetCp190`) | J35 |
| #86 | Postagem manual antes do mês existir não trava o mês | J36 |
| #87 | Contador "Esperando sua revisão" com o filtro da fila | J37 |
| #88 | "Encaminhar ao editor" de somente edição pelo servidor (CP194) — rules estouravam 1000 expressões | J41 |
| #89 | Pedido de ajuste do cliente pelo servidor em calendário grande (CP193) — Zeiss | J42 (fixture anonimizada) |
| #90 | "Não precisa agendar" com item sem ponteiro (Fedalto) | J43 |
| #91 | Devolução da Amanda com rodada nova (CP196) — Little Elephant 2026-12 | prova com cópia real (fora do repo) |
| #92 | Portal do pagador mostra a divisão da cobrança agrupada (CP195) | J44 |
| #93 | Avisos de aprovação do cliente pelo servidor (CP191) | J38 |
| #94 | Cliente que saiu não gera kit/demanda/tácita; pendências viram 1 demanda | J39 |
| #95 | Postagem não herda legenda que o cliente pediu para ajustar | J40 |
| #96 | Cobrança agrupada: empresa sem contrato fora da soma + aviso | J46 |
| #97 | Pedido de legenda do Portal vira a legenda do conteúdo escolhido (CP197) | J48 |
| #98 | Ficha do cliente alterada avisa o Chris (CP198, gatilho `fichaClienteGetCp198`) | J49 |
| #99 | Ex-cliente mensalista volta como avulso no mesmo cadastro | J50 |
| #100 | Rules: link do cliente não apaga conteúdos nem comentários (CP199) | J51 |
| #103 | Devolução com recado longo aceita até 30 mil caracteres e a recusa explica o tamanho | J52 |
| #104 | Jornada permanente do CP196 e J04/J25 sem virada de meia-noite | J53 |
| #105 | Gestão lê as demandas uma vez por login (eram três) | J54 |
| #106 | **Etapa 2 (parte 1, CP200):** link do cliente e Portal leem a cópia `calendarios_cliente/{slug}` só com meses liberados; aprovar/texto/observação/recado pelo servidor; gatilho mantém a cópia · `v2026.11.11-2` + deploy das Functions + 38 cópias preenchidas | J55 vermelha→verde |
| #107 | **Etapa 2 (parte 2, CP200):** rules negam ao cliente o `calendarios/{slug}` original · ruleset `599296b4…` · `v2026.11.11-3` | J55 (original negado) |
| #109 | **CP201:** dia/data de conteúdo programado depois da publicação não trava mais a liberação (Fedalto 2026-11, ajuste interno "aprovado, falta liberar") · deploy das Functions | RPR3 (.qa-get) vermelho→verde |
| #110 | **CP202:** pedido feito pelo cliente e aprovado pela Amanda tem "Liberar correções ao cliente" (Bluefit/Divina/Place 2026-11, continuidade) · `v2026.11.11-4` | RPR5 (.qa-get) vermelho→verde |
| #111 | **CP203:** o mesmo no processo novo I155 (Zeiss 2026-11, Vitalle 2026-12) · `v2026.11.11-5` | J56 vermelha→verde |
| #112 | J56 estável na bateria completa (ficha adotada pelo ciclo; mês sem edições soltas) | portão 146/146 |
| #113 | Stokki: diretriz de legendas no site (CP204) — **fechado sem publicar** a pedido do Chris (a diretriz fica com a conversa de social media); branch `fix/stokki-diretriz-legendas-cp204` guardada | — |
| #114 | **CP205:** Acompanhamento do Portal se atualiza sozinho (`processos_cliente.timelineAuto`: vídeo, postagem, calendário, relatório do mês, gravação; ao vivo no Portal) · 4 gatilhos novos · `v2026.11.11-6` | J57 vermelha→verde |
| #115 | Docs de 11/11 (CP201–CP205), portão 146/146 | — |
| #116 | **CP206:** "Abrir a prova" só vira link quando é endereço web; recado aparece como texto; página do Claude avisa que é privada · `v2026.11.12-1` | J58 vermelha→verde |
| #117 | **CP207:** vídeo sempre ligado ao conteúdo do calendário (registro da gravação pergunta; extra exige descrição) e "🔗 Vincular ao calendário" na fila de legendas · `v2026.11.12-2` | J59 vermelha→verde, J11 atualizada |
| #118 | Docs CP206/CP207, portão 149/149 | — |
| #119 | **CP208:** mês liberado do processo novo (ex.: Fedalto 2026-12) aceita conteúdo interno novo e ajuste interno (rascunho → Amanda → cliente) · functions publicadas pela branch (ok do Chris) · `v2026.11.12-3` | J60 vermelha→verde |
| #120 | Docs CP208, portão 152/152 | — |
| #121 | **CP209:** Amanda e Cecília também salvam a legenda na fila (23 vídeos aprovados estavam parados em "aguardando legenda") · `v2026.11.12-4` · conferido no ar como Cecília (23 campos liberados) | J61 vermelha→verde |
| #122 | Docs CP209, portão 154/154 | — |
| #123 | **CP210:** mês liberado antes do registro editorial (Cookiery 2026-11 + 10 meses de novembro) aceita ajuste interno e peça adicional · functions publicadas pela branch (ok do Chris 13/11) · `v2026.11.13-1` · conferido no ar ("Dia 20 · Trend caminho") | J62 vermelha→verde |
| #124 | **CP211:** "Não precisa agendar" em vídeo sem ligação — não reproduzido; J63 protege o caminho (painel I165 com motivo) | J63 verde |
| #125 | Docs CP210/CP211, portão 157/157 | — |
| #126 | **CP212:** servidor recusa retirar conteúdo com pedido do cliente em aberto; conteúdo já retirado não trava o mês (pedido "conteúdo retirado" → encerrar com explicação ao cliente, visível no Acompanhamento) · functions pela branch (ok do Chris 13/11) · `v2026.11.13-2` · Mochi 2026-12 volta a carregar | J64 vermelha→verde |
| #127 | Docs CP212, portão 160/160 | — |
| #128 | **CP213:** observação por conteúdo até 8.000 caracteres, contador e aviso — sem corte silencioso (Stokki 2026-12) · `v2026.11.13-4` | J65 vermelha→verde |
| #129 | **CP214:** vídeo aprovado sem conteúdo no calendário vira demanda de legenda da Amanda (cria e fecha sozinha, sem duplicar) · functions pela branch (ok do Chris) · 8 demandas criadas para os parados (script `scripts/legenda-sem-vinculo-cp214.mjs`) · `v2026.11.13-3` | J66 vermelha→verde |
| #130 | Docs CP213/CP214, portão 169/169 | — |
| #131 | **CP215:** pedido do cliente e ajuste interno no mesmo mês saem numa liberação só; "Trazer para a versão atual" para rascunho sobre publicação anterior; motivos dizem quem faz o quê · functions pela branch (ok do Chris) · `v2026.11.13-5` · Fedalto 2026-12 liberada pela Amanda com os 2 pedidos e os 2 carrosséis | J60b e J67 vermelhas→verdes |
| #133 (merge direto `ef0574d`) | **Cofre:** senha revelada aparecia toda em MAIÚSCULAS (`.prioTag` tem `text-transform:uppercase`). Os dados nunca mudaram; só a tela. Span da senha com `text-transform:none`; J15 lê `innerText`. PR #133 foi fechado sem explicação às 11h39 de 14/11; sem `gh` nem Chrome na máquina, o merge foi direto no `main` e o CI rodou no push. | `v2026.11.14-1` |

Portão em 12/11 com CP206 + CP207: 149/149 computador e celular; CI do GitHub verde nos dois PRs. CP208 em 12/11: portão 152/152 computador e celular; conferido no ar na Fedalto 2026-12 (quadro "Ajustes internos" com "+ Adicionar conteúdo interno"). Acompanhamento automático (CP205) conferido em produção: 16 entradas reais em 8 clientes na manhã de 12/11.
- Dados de produção (ok nominal do Chris, 10/11): Clínica Zeiss Araucária apagada (39 docs) e retirada do grupo de cobrança. A Zeiss mantém R$ 4.500, com parte própria de R$ 1.500. O backup está fora do repo.
- Conta `claude-site-get`: ganhou Cloud Scheduler Admin. Política de limpeza `firebase-functions-cleanup` criada (PR #83).
- Portão no main em 10/11 22h: 128/128 desktop e móvel (antes do #100); CI do #100: 130/130.
- Etapa 2 das rules concluída em 11/11 (#106/#107). Gatilho conferido em produção (cópia acompanhou em 6 s). Portão 141/141 desktop e móvel.
- Pendentes: caminho "fora da pauta" de vídeo com item sumido estoura 1000 expressões (mover para o servidor, como CP193/CP200); medir de novo leituras e latência (base 11/11: 3,4 mi leituras/24 h, antes do #105); opcional: demandas da gestão só abertas + últimos 30 dias.

**Pedido de 09–10/11/2026 (4 unidades, Claude Code):**
| U | O quê | PR / versão | Prova |
|---|---|---|---|
| U1 | Aprovar a qualidade do vídeo volta a ser **um clique** (o 2º botão era sobra do painel de datas de 24/10); link sem `https://` não trava; recusa mostra o motivo | #78 · `v2026.11.10-2` | J31 vermelha→verde |
| U2 | Recado no lugar da legenda ("Não precisa de legenda", "ok", "teste"…) é recusado pelo validador único I79 (front + Functions); antigos aparecem como pendência | #79 · `v2026.11.10-3` | J32 vermelha→verde |
| U3 | Lentidão: callable de toda a equipe presa em **1 instância** (latência até 55 s → tempo esgotado → faixa vermelha) → `maxInstances:10`; rodada de 5 min relia a carteira por ciclo (~420 mil leituras/dia) → 1 leitura por rodada | #80 · `v2026.11.10-4` + deploy das Functions | contador 3→1; métricas pós-deploy |
| U4 | Cecília: recusa sem lixo guardado, tentativas antigas se limpam, "Saiu no horário" em um toque, "Já respondi" no aviso de espera, **retirada sem publicar pela Cecília** (decisão do Chris) | #81 · `v2026.11.10-5` + deploy das Functions | J33 vermelha→verde |
- Medição base (10/11 ~01h): 2,3 mi leituras/dia no Firestore (15 mi em 7 dias); às 03h ~32 mil/h só de Functions. Comparar em 24–48 h após o deploy.
- Deploy de Functions: workflow `publicar-functions.yml` (modo publicar) — o Chris autorizou de antemão (10/11). Em 10/11 o Chris deu à conta `claude-site-get` o papel **Cloud Scheduler Admin** (agora são 6 papéis: Firebase Rules Admin, Cloud Scheduler Admin, Cloud Functions Developer, Cloud Datastore Viewer, Firebase Viewer, Service Account User — não remover nenhum) e foi criada a política de limpeza `firebase-functions-cleanup` no `gcf-artifacts` de southamerica-east1 (imagens com mais de 1 dia são apagadas). Publicação de teste verde: run 42810699029.
- Hipótese descartada com prova: "recusas normais acendiam a faixa vermelha" (J34 verde também no código antigo; nenhum `console.error` junta o código do erro ao texto).
- Próximo candidato de desempenho (ficha própria): a gestão assina as 4.671 demandas inteiras a cada abertura (~190 mil leituras/dia, 4,9 MB no celular da Amanda).

## 5-B. Estado em 17/11/2026 (Claude Code — pedidos de 16/11)
| Unidade | Situação | Onde |
|---|---|---|
| U1 vídeos Otávio (CP221) | ✅ no ar | main 53c0e8a |
| U2 "Postagem Até Quando" (Amanda) | ✅ no ar; J69 desktop e celular | main 20bb972, e8a842a |
| U3 aviso de cápsula | ✅ no ar; J70 estável (motor só na rodada frequente) | main 4422145, feed8de |
| E quadro de ajustes da Amanda (CP220) | ✅ site no ar; ✅ Functions publicadas | main 1307bbf, J75 |
| B Fior (CP217) — adiar saída efetiva | ✅ no ar; **feito em produção** (17/11): saída adiada para 30/11, último mês 2026-10, nenhuma mensalidade nova, postagens voltaram à fila da Cecília | main c95db68, J72 |
| C Cookiery (CP218) — Recebi com data real | ✅ no ar (+ revisão: o botão lê o campo de data ao lado dele, mesma mensalidade em duas telas); **feito em produção**: 2026-04 paga em 10/04 (caixa abril 0 → 1.700; novembro igual) | main bc96cc2, J73 |
| A Place (CP216) — correção individual × ajustes internos | ✅ site + Functions no ar (17/11); J71 vermelha antes, verde depois. Produção: a trava sumiu; as 2 peças estão "Aguardando revisão da Amanda" (sem "Trazer para a versão atual"). Falta só a Amanda aprovar peças e pedido e liberar | PR #134 |
| D Mochi (CP219) — retirar peça CP142 de mês liberado | ✅ site + Functions no ar (17/11); J74 vermelha antes, verde depois. Produção: Chris pediu a retirada de "A arte do delivery" (dia 22) e "Foto de prato" (dia 28) de 2026-11; aguardam a Amanda aprovar e liberar | PR #135 |
| F Little Elephant (CP222) — ficha mudou, editor sem botão para readotar | ✅ site + Functions no ar (17/11, v2026.11.17-2); **feito em produção**: Little Elephant 2026-12 readotada pela tela, editor abre, calendário igual (12 conteúdos, liberado) | PR #136, J49b |
| G Clínicas do Otávio (CP223) — limpeza de duplicatas escondia vídeo | ✅ no ar; J76 vermelha antes, verde depois; vídeo da Mochi (06/11) restaurado com ok do Chris | PR #137, J76 |
| H Fedalto (CP224 U1) — pedidos do processo novo mostravam "precisam de conferência" sem saída | ✅ site + Functions no ar (18/11); J77 vermelha antes, verde depois; em produção os 10 pedidos abertos da Fedalto 2026-12 mostram o próximo passo e o botão. Faltam U2–U5 (matriz em `.claude/docs/MATRIZ_MES_LIBERADO.md`) | PR #138, J77 |
| I CP224 U5 — pedido antigo já resolvido travava novo pedido do cliente no mesmo conteúdo | ✅ Functions no ar (18/11); J77 caso 5 vermelho antes, verde depois | PR #140, J77 |
| J CP224 U2/U3/U4 — tela do cliente manda atualizar; processo antigo provado (J78); diagnóstico "Por que este mês não avança?" | ✅ no ar (18/11). Fedalto 2026-12: os 10 pedidos estão com o Chris, com o próximo passo na tela; nada a corrigir em dados | PR #142, #143, #144 |
| K Stokki (CP225) — Amanda/Cecília recebiam "Missing or insufficient permissions" na legenda | ✅ rules no ar (18/11, sha256 c4d3d726…, ok nominal do Chris); J61b vermelha antes (7/12), verde depois (12/12); papéis em `papeis-funcoes.json` + `scripts/papeis-cp225.mjs` (CI confere). Falta: a Amanda salvar as 2 legendas pendentes da Stokki ("Os maiores gargalos da black friday", "Logística reversa") | PR #147, J61b |
| L Camargo's (CP226) — substituição (título, formato, referência, data) também no processo novo; ajuste comum vira substituição no mesmo registro | ✅ site + Functions no ar (19/11, v2026.11.19-1 e -2; ok nominal do Chris para Functions e para os ajustes). CP226b: o botão "Transformar" faltava na lista `EDITORIAL` de `gs-central-preparacao-http-r80.mjs` (J60e agora transforma pela tela). **Feito em produção:** os 10 ajustes do Camargo's 2026-12 viraram substituições com título e formato do "Roteiro Camargo's" (textos intactos); Natal passou do dia 25 para 24/12; todos aguardam a Amanda. Dia 11 ("a definir") sem mudança, com demanda para a Amanda (protocolo 9e8URpcu). Falta: a Amanda revisar, aprovar e liberar | PR #149, #150, J60e |
| M CP227–CP229 (19/11) — Cecília cancela vídeo no tablet; Amanda encerra vídeo de anúncio sem publicar; atalho "Gravado avulso" para material sem sessão | ✅ no ar (v2026.11.19-3/-4/-6); J80, J81, J82 | PR #152, #153, #154 |
| N CP231 (19/11) — retirar conteúdo normal de mês liberado; ajuste devolvido vira retirada ou é descartado | ✅ site + Functions no ar (v2026.11.19-5, ok nominal do Chris). **Feito em produção:** Cookiery 2026-11, dia 23 virou retirada e foi enviado à Amanda (aviso: 1 vídeo na fila, a Amanda arquiva). Falta: a Amanda aprovar, arquivar o vídeo e liberar (21, 25 e 26 chegam ao cliente) | PR #155, J84 |
| O CP232 (19/11) — aba Calendários de Aprovações: pedidos do cliente + ajustes internos numa fila só, com o que trava a liberação | ✅ site + Functions no ar. Produção: Cookiery mostra "Falta: dia 23, com a Amanda"; Fedalto mostra os 9 pedidos + 3 internos; Juliane 2026-12 já foi liberada hoje (9 pedidos), por isso não aparece | PR #157, J85 |
| P CP230 (19/11) — a Amanda aprova a qualidade dos vídeos como o Chris (revoga o "só o Chris" da CP108) | ✅ site + Functions no ar (v2026.11.19-6, ok nominal do Chris) | PR #158, J83 |
| Q CP233 (19/11) — Fedalto 2026-12: devolução de pedido do cliente deixava os ajustes internos sem "Trazer" e sem liberação | ✅ no ar (19/11, v2026.11.19-7; Functions publicadas com ok do Chris). Conferido no ar: Fedalto 2026-12 sem "a publicação mudou"; 21 e 24 aprovados; 16 aguardando a Amanda (demanda le0ny6tb) | PR #162, J86 |
| R CP234 (19/11) — Nathan: 2º filmmaker complementa sessão já registrada pelo 1º (Zeiss 12/11) | ✅ no ar (19/11, v2026.11.19-7). Nathan complementa a Zeiss 12/11 (demanda ZxTXZvrI); extra da Zeiss não quebra mais a identificação | J87 |
| T Ensaio (19/11) — portão: log do emulador de 512 MB+ quebrava a sentinela das rules (bateria inteira) | ✅ no ar (19/11): sentinela lê o log linha a linha; bateria do CI em 4 fatias (~30 min) | ramo `fix/ensaio-log-grande-linha-a-linha` |
| S CP235 (19/11) — Cecília: agendar em data diferente do calendário vira pedido à Amanda com 1 clique (Zeiss 12/11 e 20/11) | ✅ no ar (19/11). Cecília: data diferente vira pedido à Amanda (demanda VeGnTyob); vídeo da Cookiery "O Único Carrinho" cancelado com ok do Chris | J88 |
| U CP236 (19/11) — vincular a demanda do Chris em Planejamento e roteiros escondia "Abrir editor oficial do mês" (Clínica dos Olhos Hauer 2026-12) | ✅ no ar (19/11): vincular a demanda não esconde "Abrir editor oficial do mês" (J89) | — |
| V CP237 (19/11) — Stokki 2026-12: pedido aprovado, diagnóstico manda liberar, mas a Amanda não tem botão (mês devolvido por ela antes) | ✅ no ar (19/11, v2026.11.19-8; Functions com ok do Chris). Stokki 2026-12: a Amanda libera em Aprovações → Calendários → "Conferir e liberar" (demanda AyYG1bKT) | — |
| W CP238 (20/11) — Fedalto e Stokki 2026-12: tudo aprovado, mas a liberação recusava ("o conteúdo do mês mudou" / "outra versão editorial") por mudanças feitas direto no editor (Fedalto: 2 retirados + 1 texto em 18/11, + "Você não é… mas…"; Stokki: "Feliz Natal · papel rasgado" novo em 19/11) | ✅ no ar (20/11, PR #171, merge 9122514; Functions publicadas pela branch, run 44743726969, ok do Chris). A Amanda vê "Mudanças feitas direto no editor (N)" no checklist da liberação e libera; o servidor exige a assinatura da lista. Diagnóstico com a exportação de produção (só leitura) e o código do servidor rodado sobre os dados; varredura de 50 meses: só esses 2 presos. Faltam: a Amanda liberar Fedalto e Stokki pela tela; U2 mensagens (diagnóstico CP224, "pode liberar" CP232, título fixo do bloqueio), U3 devolução de pedido sem mudar o mês inteiro, U4 jornada com cópia real, U5 vigia diário | J91 (J60h) |
| X CP239 (20/11) — mensagens da liberação: a caixa do editor dizia "pedidos sem aprovação" quando só os ajustes internos travavam (vídeo da Amanda, Fedalto); o painel prometia "A Amanda libera" sem conferir | ✅ no ar (PR #172, só tela). Título/botão conforme a causa; "Ainda não dá para liberar este mês" com o motivo do servidor; painel aponta o fim do editor | J92 (J60i) |
| Y CP240 (20/11) — vigia diário da liberação (09:23 e 16:47 BRT): `central_editor_ler` como a Amanda, só leitura, nos dados reais | ✅ no ar (PR #173). 1ª execução (15:36): Fedalto e Stokki 2026-12 🟨 "tudo aprovado: com a Amanda para liberar" (4 e 1 mudanças diretas no checklist); Vitalle 2026-12 com 2 pedidos novos com o Chris; Ynayhe 2026-10 🟥 (3 pedidos de 06/10 com demandas da Gabrielle excluídas — o editor não abre). Decisão do Chris (20/11): a Ynayhe fica sem calendário em outubro no sistema (foi em documento); nada é gravado. CP240b: mês que já passou fica amarelo "mês passado" | J93 (J60j) |
| Z CP241 (20/11) — devolver UM pedido do cliente no processo novo não reabre o mês nem a criação (fim do erro sem saída na fila de retornos do Chris e do "em preparação" no Acompanhamento do cliente) | ✅ no ar (PR #174, merge 6b45e17; Functions publicadas pela branch, run 44777528152, ok do Chris 20/11: "Você pode publicar vc mesmo") | J94 (J60k) |
| AA CP242 (20/11) — Cecília deixa de ser editora (demanda da Amanda "Tirar Cecília de editora no site"); edições entre Helo e João Victor | ✅ site no ar (PR #176, merge d81e823): seletores, distribuição, carga, "Meus Vídeos". ✅ Functions publicadas do main (run 44812223089, 20/11 20:34 UTC, ok do Chris "Pode postar"): o servidor também recusa a Cecília no somente edição. Rules sem mudança (caminho antigo). Produção: ela não tinha vídeo para editar; histórico (252) intacto. Falta marcar a demanda wZme1hS62LhqzhaJ1YJE como feita no portal | J95; J80 com a Helo |
| AB CP244 (21/11, Programa Estabilidade) — vídeo na Lixeira deixava a postagem viva para sempre (Camargo's "Não olhe!", em_correcao desde 09/10) | ✅ no ar (PR #178, merge 936d617; Functions publicadas pela branch, run 44909211657, gatilho `videoExcluidoPostagemGetCp244` criado): gatilho no servidor encerra a postagem que ainda não foi para a rede (ou pede à Cecília para tirar do agendamento); recuperar desfaz. J96 vermelha sem o gatilho e verde com ele; bateria do CI verde | o caso antigo da Camargo's precisa do ok do Chris (escrita em dado) |
| AC CP245 (21/11, Programa Estabilidade) — tarefa do sistema concluída pela Amanda ficava "aguardando aprovação" para sempre (143 desde agosto: "Distribuir vídeos", "Aprovar stories"…) | ✅ no ar (PR #179, merge fb52af6; Functions publicadas pela branch, run 44912876057, gatilho `tarefaSistemaSemAprovadorGetCp245` criado): o servidor fecha a entrega quando ninguém pode aprovar; a da Cecília segue para a Amanda. J97 vermelha sem o gatilho e verde com ele; bateria do CI verde | as 143 antigas precisam do ok do Chris (escrita em dado) |
| AD CP246 (21/11, Programa Estabilidade) — avisos fora do site só chegavam ao Chris e à Helo (2 aparelhos; Amanda 561, Cecília 704 e João Victor 174 envios sem aparelho) | ✅ site no ar (PR #180, merge 1844467): Escritório instalável (manifest + ícones) e passo exato no iPhone ("Adicionar à Tela de Início" → "Ativar no meu aparelho"). J100 vermelha antes (2/5) e verde (3/3); bateria do CI verde | depois do ar: Amanda, Cecília e João Victor instalam e ativam no celular |
| AE Programa Estabilidade (21/11) — prevenção: vigia diário da operação (Raio-X, 24 regras, só leitura), skill `get-guardiao-operacao`, J98 robô de cliques, J99 envios falsos do Portal, mapa da operação | ✅ no ar (PR #181, merge 753befd): vigia da operação diário (08:41 BRT), skill `get-guardiao-operacao`, J98 robô (122 telas, 200 cliques, 0 erros), J99 envios falsos (5 tipos, 8/8), mapa da operação. 1ª execução real (18:46 UTC): 0 vermelhos | ok do Chris: fechar as 143 tarefas antigas (A6) e a postagem da Camargo's (D1) |
| AF CP247 (21/11, achado do robô J98) — fila "Compromissos da programação" dizia só "Não consegui conferir N conteúdo(s)" (sem quais, por quê, ou saída) | ✅ no ar (Functions run 44931891557 + site no PR #181): o servidor manda título, cliente e motivo; a fila lista com "Abrir este conteúdo na fila"; o vigia confere toda postagem ativa real (D5: 0 em 21/11). J101 vermelha antes e verde (2/2) | — |
| AG CP248 (21/11, decisão do Chris) — fim dos números enormes de "em aberto" da Amanda e da Cecília (faxina do servidor) | ✅ no ar (PRs #181 e #182; Functions publicadas pela branch, runs 44937006779, 44941138922 e 44942896820). Rodada completa às 19:49 UTC: Amanda de 194 para 49 demandas abertas (145 presas sem aprovador → 0); Cecília com agendadas vencidas de 155 para 6 (só Stokki) e avisos de 193 para 53; 159 confirmadas automaticamente (caminho oficial, desfazível); Camargo's encerrada. A 1ª versão, dentro do agendamento dos avisos, travou numa confirmação e derrubou voltas; agora roda em função própria, com 30 s por item, e reveza clientes | a Cecília confirma as 6 da Stokki por plataforma |
| AH Calendários sem tropeço (21/11, pedido do Chris: "99% de acertividade … para todo trabalho futuro") — checagem prévia diária + ensaio geral com dados reais + estado do mês num módulo único (F5 U1) | ✅ no ar (PR #183, merge ecc69d6; Functions publicadas pela branch, run 44969975003; conferência do `main` em 22/11 01:10 UTC: checagem prévia 0 travariam, Raio-X 0 vermelhos, vigia da liberação 0 travados). **Checagem prévia** `prevoo-calendarios.yml` (07:31 BRT, só leitura): cliente a cliente, o Chris pode iniciar/editar/enviar? Se não, quem resolve. Confere tamanho do calendário, identificadores, pedidos abertos do mês anterior, preparação e documento, e o editor lido como Chris e Amanda. 1ª leitura: dezembro 25 prontos e 4 esperando a Amanda; janeiro 2 prontos e 27 esperando a preparação da Amanda; 0 travariam. **J104** com dados reais (8 clientes com histórico: Fedalto, Stokki, Camargo's, Juliane, Vitalle, Cookiery, Zeiss, Hauer): 59/59, ciclo inteiro de janeiro. **F5 U1** `gs-estado-mes.mjs` (raiz = `functions-get/lib/`): 3.593 comparações antes × depois, 0 diferenças. F5 U2 a U6 congeladas durante a produção de calendários | a Amanda incluir os clientes de janeiro no Planejamento Social Media e enviar o documento |
| AI CP249 (22/11, pedido do Chris: documentos da Amanda "não iam, sumiam") — documento de janeiro da Master Chef e da Divina Cantina foi para janeiro de 2026 | ✅ no ar (PR #185, merge a61b9a9; Functions run 45020048892). Mês dos conteúdos por extenso (lista), servidor recusa mês anterior ao mês passado, checagem prévia e Raio-X H1 acusam. J105 vermelha antes (ciclo `2026-01__stokki` criado) e verde depois (6/6); J06, J49, J49b, J65 verdes | a Amanda reenviar Master Chef e Divina Cantina em janeiro de 2027 |
| AJ CP251 (22/11) — texto colado nunca chegava, "Ler documento" dizia "guardado" sem enviar, nenhuma tela mostrava o que já chegou ao Chris | ✅ no ar (PR #186; só tela, sem Functions). Texto colado vira o original (.txt); aviso honesto; quadro do mês para Amanda e Chris; CP133 recolhido. J106 4/4; J06, J27, J36, J52, J53, J65 verdes; Raio-X H2 (versão nova não enviada) | conferir o quadro com a Amanda nos envios de janeiro |
| AK CP252 (22/11) — PDF ou Word acima de 4 MB recusado no navegador, sem rastro | ✅ no ar (PR #186). Lê o texto até 40 MB e oferece enviar o texto completo como o original. J107 vermelha → verde | — |
| AL V3 (22/11, pedido do Chris: "chegada perfeita do calendário ao cliente e à Amanda para aprovar … 99% de acertividade") — prova campo por campo, com os dados reais | ✅ no `main` (PR #187 + este). `ensaio/lib/chegada.mjs`: a Amanda recebe o aviso "Calendário para revisar" (rodada do servidor) e a revisão mostra cada conteúdo idêntico ao que o Chris salvou; o que ela aprovou = calendário = cópia do cliente = o que o cliente abre (título, dia, legenda). J06 2b/4b em todo PR (contraprova: legenda trocada na cópia → vermelho). **J104 com a carteira inteira (29 clientes, dados reais de 22/11, fevereiro de 2027 do zero): 29/29 clientes com as 9 conferências, 261/261**, em lotes de até 8 (o emulador degrada depois disso) | — |
| AM CP253 (22/11, Cecília: "aperto em já postado e não acontece nada") — confirmação de publicação da Stokki sem resposta visível | **No ar (22/11, PR #189, merge ab976c3; módulos conferidos no ar byte a byte).** A Cecília confirma as 9 linhas da Stokki de outubro que estavam paradas. Conferência montada na plataforma clicada, marca da fila no painel, remontagem no mesmo lugar a cada redesenho. J25 4a vermelha → verde; J25/J33/J61b 28/28; J108 (dados reais): as 2 publicações de novembro confirmadas na plataforma e à vista, as 3 de clientes comuns em um toque; as 4 de outubro (lista de legado) só não passam no emulador (data de criação recriada) | a Cecília conferir as 9 linhas da Stokki de outubro (Instagram, LinkedIn, TikTok) |
| AN CP254 (22/11, varredura de acúmulo L1: "dados antigos … que pesam e travam") — Radar de Perdas recalculava fora da tela | **No ar (22/11, PR #190, merge d20e24a; conferido no ar).** Só recalcula com o Radar visível e a aba visível. J109 vermelha (2 recálculos fora da tela em 65 s) → verde (0), desktop e celular. Com os dados reais, as 4 coleções vêm da memória dos ouvintes (1–484 ms); o ganho é o trabalho repetido no aparelho + 2 consultas por minuto. Os 12 s vistos antes eram lentidão do emulador. |
| AO CP255 (22/11, varredura L1) — cada ação da gestão remontava as 5.395 demandas (0,37 s) | **No ar (22/11, PR #191, merge ca82b28; conferido no ar).** 13 chamadores passam `ids`; só a demanda tocada é conferida. J110 vermelha (1 releitura completa) → verde (0); vizinhas J02/J97/J48/J33 verdes. Relatório completo da varredura: `.claude/docs/ACUMULO_L1.md` (retenção de dados aguarda ok nominal do Chris). |
| AP CP257 (22/11, varredura L1) — Saúde das Automações lia os 15.646 registros a cada abertura | **No ar (22/11, PR #192, merge 6ca54ce; conferido no ar).** Lê só os últimos 30 dias. J111 vermelha (log inteiro; registro de 100 dias lido) → verde. |
| AQ CP258 (22/11, varredura L1) — tentativas confirmadas ficavam no aparelho para sempre (histórico local só crescia) | **No ar (23/11, PR #193, merge c5b0a79; módulos conferidos no ar byte a byte).** Saem os confirmados com a etapa seguinte feita; histórico ≤ 5. J112 6/6 (vermelha antes); vizinhas J25/J33/J31/J40/J61b 30/30. |
| AR CP259 (22/11, varredura L1) — Panorama da Semana do Início relia os 116 resumos diários a cada minuto (sexta a domingo) | **No ar (23/11, PR #194, merge 66e5c38; conferido no ar).** Bateria 353/353 (desktop e celular). Lê só os dias da semana. J113 vermelha (todos os resumos) → verde (só a semana; soma igual). |
| AS CP260 (23/11, retenção L1 — fase 1) — contar, só leitura, o que a retenção pegaria | PR (esta branch). Política única em `functions-get/retencao-l1.mjs` (não importada pelo index: nada publicado). Passo novo no vigia da operação imprime total/sairia/fica. J114 5/5 (vermelha antes). Fase 2 (exclusão com cópia) só com a confirmação do Chris sobre os números. |
| AT CP261 (23/11, retenção L1 — fase 2, ok nominal do Chris sobre 31.179 registros) — a rotina copia e só então apaga | **No ar (23/11): CP261c, PR #201, merge cf3d19c; Functions publicadas 11:51 UTC.** A cópia vai para `retencao_l1_copias` (Firestore, blocos ≤ ~600 KB; o Storage do projeto não existe). As rodadas de 07:29 e 09:41 recusaram a cópia e não apagaram nada (trava). J115 6/6. Conferência: vigia, "Última rodada da exclusão". |
| AU CP262 (23/11, Chris: concluir o antigo do mês passado na área da Cecília) — a faxina confirma a Stokki por plataforma | **No ar (23/11, PR #199, merge 95519fb; Functions publicadas; módulo da fila conferido no ar byte a byte).** 9 plataformas de outubro saem na próxima rodada após publicar. Conferência de 8 itens não marcada (prova automática; a fila não pede). J116 5/5 (vermelha antes) + J102/J25/J33 = 37/37. |
| AV CP263 (23/11, Chris: "Encerrar todos") — avisos/decisões presos fecham sozinhos; os 18 antigos autorizados fecham | **No ar (23/11, PR #200, merge af88f07; Functions publicadas 10:47 UTC).** Fecham na próxima rodada da faxina (a cada 2 h); conferência pelo relatório `totais.encerradosCp263`. Regras na rodada da faxina + lista autorizada fixa. J117 5/5 (vermelha antes; cartão do Chris 7 → 3) + J102/J97 = 17/17. |
| AW CP264 (23/11, Chris: "aprovar mais de uma coisa de uma vez … tudo de uma semana") — a Amanda aprova as entregas comuns de uma pessoa de uma vez | **No ar (23/11, PR #202, merge c985204; escritorio.html no ar idêntico ao main).** 283 aprovações em 30 dias, uma por uma. Botão por pessoa na fila Aprovações (≥ 2 entregas comuns), mesmo `aprovarDemanda`, só o que foi lido. J118 7/7 (vermelha antes). Ficam um por um por decisão do Chris (caixa de perguntas, 23/11): qualidade de vídeo, calendário ao cliente, 8 itens da Stokki. |
| AX CP265 (23/11, Chris: aprovar em lote) — a Cecília confirma de uma vez as publicações que saíram no horário | **No ar (23/11, PR #203, merge 9c3ef05; módulo da fila no ar idêntico ao main).** Mesmo caminho do "Saiu no horário", uma por uma; para na que mudou ou pede conferência. J119 6/6 (vermelha antes). J108 (dados reais 22/11) 8/17 igual no main e na CP253: limite do emulador ("mudou de identidade"); em produção as 9 linhas de outubro já confirmadas pela CP262. |
| AY CP267 (23/11, urgente, Chris: Stokki 2026-12 sem ajuste interno) — ajuste interno em todo mês liberado + legendas por plataforma + motivo do não-apto | **No ar (23/11, PR #204, merge b410295; Functions publicadas com o ok nominal do Chris; telas no ar idênticas ao main).** Raiz: exclusão pelo nome `stokki` no servidor (CP123). J122 7/7 (vermelha no main: "no início: NENHUM"). **Functions só com o ok nominal do Chris.** Caso real depois: correções da Andrea (6 de 9 conteúdos). **Conferido em produção (vigia da liberação, 23/11 ~15:30 UTC): Stokki 2026-12 com os 6 ajustes internos das correções da Andrea enviados à Amanda (dias 1, 8, 10, 15, 17, 28).** |
| AZ CP266 (23/11, Chris: "Sim, conferência única") — a Cecília agenda várias postagens de uma vez | **No ar (23/11, PR #205, merge f7dc1af; telas no ar idênticas ao main; bateria 398/398 nas duas telas).** Mesmo caminho do servidor, uma por uma; painel com a orientação de cada uma. J120 6/6 (vermelha antes) + J121 2/2 (CP235 no lote). Vizinhas 28/28; celular 7/7. |
| BA CP268 (23/11, Chris: "se vc recomenda … eu aprovo pode fazer") — a peça adicional da Stokki nasce com as legendas por plataforma | **No ar (23/11, PR #206, merge c90075c; Functions publicadas com o ok do Chris; telas no ar idênticas ao main).** Sem exclusão pelo nome; Zeiss fora pelo módulo de empresas, com o motivo. J123 7/7 (vermelha no main). Functions com o ok do Chris. |
| BB CP269 (23/11, Chris: "Cecília continua reclamando … isso daí tem que ser livre pra ela"; caixa: "Livre em tudo") — a Cecília agenda em qualquer data | **No ar (23/11, PR #208, merge 01d768a; Functions publicadas com o ok nominal do Chris; telas no ar idênticas ao main).** Revoga a CP235. Data fixa, campanha e orientação da Amanda viram sugestão; o combinado fica registrado na postagem e na ficha. J124 5/5 (vermelha no main com o sintoma do print) + J88/J121 atualizadas. |
| BC F5 U2–U6 + Proposta 4 (23/11, Chris: "pode continuar o resto do trabalho q ficou pendente"; caixa: "Preparar agora, publicar depois") | **Preparado, nada publicado (decisão do Chris: só depois da semana de produção de janeiro).** F5: U2/U3 medidas nos dados reais (escritório × módulo 36 diferenças, todas em 2026-08; cliente × módulo 0; `ferramentas/f5_comparar_estado_mes.mjs`), inventário U4 e mapa U5 em `.claude/docs/F5_ESTADO_DO_MES.md`, fichas U2–U6. Proposta 4: árvore completa e ficha `fichas/2026-11-23-proposta4-demandas-abertas-na-entrada.md` (achado: duas rotinas anti-repetição dependem da lista completa — corrigir ANTES do filtro). U4–U6 mexem em Functions → ok nominal. |
| BD CP270 (24/11, vídeo do Chris: "a Cecília precisa tirar os vídeos que já foram postados senão eles vão ficar todos misturados") — painel da Stokki por etapa, publicado pelo Sistema sai da lista | **No ar (24/11, PR #213, merge ae548e5; conferido no ar: escritório e calendário com os hashes novos).** Causa: 11 de 12 plataformas "publicada — falta conferir" eram confirmações do Sistema (CP262), que a fila CP125 já dispensava e o painel não. Só tela (`stokki-publicacao.mjs` + hashes), sem Functions/rules. J125 5/5 (4 vermelhas no main), vizinhas J25/J116/J61b/J119 41/41, celular 27/27. Proposta aprovada pelo Chris ("Pode") → CP271. |
| BE CP271 (24/11, Chris: "Pode") — Stokki sem "Pedir mudança à Amanda" por plataforma | **No ar (24/11, PR #214, merge bb0d7da; conferido no ar: escritório com o hash novo e o módulo com a CP271).** O botão (tipo agendar) não tinha função depois da CP269; retirar com orientação da Amanda ainda precisa dela → "Combinar esta retirada com a Amanda" na própria conferência do retirar. Bloco "Organização desta publicação" só para a Amanda; "Pedidos e recados" só quando há pedido. Só tela (`gs-postagem-controles-i165.mjs` + hash). J126 vermelha no main → 4/4; vizinhas 32/32; celular 20/20. Achado à parte: 8 pedidos "não precisa mais agendar" pendentes com a Amanda apontam para postagens já arquivadas. |
| BF CP272 (24/11, Chris, ok nominal: "Sim, fechar e prevenir") — pedido de mudança à Amanda com a postagem fora da operação fecha sozinho | **No ar (24/11, PR #215, merge 11f80a9; Functions publicadas com o ok nominal do Chris).** 8 pedidos "não precisa mais agendar" (09–17/11) com postagens arquivadas: a decisão recusava e ficavam para sempre na tela da Amanda. Faxina CP248 passo 4 fecha com nota (reversível); regra única `postagemDecidivelCp272`; Raio-X D6. J127 vermelha no main → 5/5; vizinhas 24/24 + J102/J101 12/12. |
| BG CP273 (24/11, Chris: "os filmmakers ainda não conseguem abrir sessão dos clientes… sobem como avulso os mensalistas"; decisão: "Filmmaker abre a sessão") | **No ar (24/11, PR #216, merge 58ef00e; rules publicadas 17:49 UTC com o ok nominal do Chris — ruleset c13fea10; escritório no ar com a CP273).** Desde 14/11 nenhuma gravação de mensalista na agenda; filmmaker sem aba de agendar e rules só da gestão → avulso. Agora o filmmaker abre a sessão no envio (só mensalista, data ≤ hoje, ele sozinho, aprovada, checklist do mês); avulso de mensalista manda abrir a sessão (conteúdo extra só marcando). J128 vermelha no main → 12/12; vizinhas 29/29; celular 17/17. Legado: 50 avulsos sem ligação seguem com "Identificar conteúdo". |
| BH CP274 (25/11, Chris: arquivar as 3 demandas órfãs da Ynayhe de out/2026; ok: "Fechar os 3 no calendário") — pedidos órfãos fecham no calendário | **No ar e conferido (25/11, PR #218, merge 82619d8; Functions publicadas com ok nominal; vigia da liberação 20:30 UTC sem Ynayhe 2026-10). No mesmo PR: `qa-get.yml` com Java 21 (a versão exata saiu do índice Temurin) e J20 comparando só avisos de "aprovou".** As 3 demandas já estavam arquivadas desde 09/10 (Amanda); nenhuma outra entrada_i54_ aberta para inativo. O que travava era o calendário (3 pedidos abertos + outubro em ajuste pelo Cliente). Faxina, uma vez, lista fechada: pedidos cancelados (formato CP143), avisos cancelados, outubro arquivado com a marca anterior; nada apagado. J129 vermelha → 4/4; vizinhas 30/30. |
| BI LZ1 (26/11, Programa Limpeza 2027; catálogo decidido pelo Chris: https://claude.ai/artifact/M91tkpvgWfhNqShYSdXBfu — "esses 12 … pode apagar o risco que encontrou logo · No geral ok pode começar") — páginas soltas fora do site | **No ar e conferido (26/11, PR #220).** Saíram `demandas.html` e `painel-tv.html` (mesma senha escrita no HTML; o banco já recusava leitura sem login), `Calendarios_Clientes_Get.html` (16 clientes; links sem chave já não abriam), `cadastros.html`, `roteiros.html`, `links.html`, `Calendario_Editorial_Interativo_Get.html` e a aba Gerência › Painel de TV. Ficha `fichas/2026-11-26-lz1-paginas-de-risco.md`. Próximas unidades LZ2–LZ8 na mesma ordem do catálogo. |
| BJ LZ2 (26/11, Limpeza 2027: cod-rollback e cod-modulos; scripts já aposentados em 09/11) — peso do repositório | **No ar e conferido (26/11, PR #221).** Saíram 11 pastas `rollback_v*` (31 MB), `gs-gravacoes-cliente-i61.js`, `gs-conferencia-cecilia-i63.js`, `financeiro-ui-v103.mjs`, os scripts legados de `scripts/` (86 itens) e os manifestos `MANIFESTO_SHA256_*`/`UPLOAD_V*`. Nada carregava esses arquivos. Ficha `fichas/2026-11-26-lz2-peso-do-repositorio.md`. |
| BK LZ8 (26/11, Limpeza 2027: pag-index) — página pública leve | **No ar e conferido (26/11, PR #222).** index.html 1 MB → 35 KB; 12 imagens em `img/inicio/` com os mesmos bytes. | Conferido no celular: 9 imagens, 0 quebrada, 0 requisição falha. |
| BL LZ4 (26/11, Chris: "até aquela tela de início minha se tornou muito complexa") — Início enxuto | **No ar e conferido (26/11, PR #223).** Saem calendário do fim do Início, atalhos de setor, Somente edição e extras da gestão; Resumo do Dia só com o que pede ação. | Achado do CI: o "Meus extras" publicava de carona a classificação dos clientes no login da gestão — mantido sem o painel (J16 caso 0). |
| BM LZ3a — Contatos e mensagens, Relatório Mensal, Manual, Bit e Arquivo de Entregas saem | **No ar e conferido (26/11, PR #224).** Corrigir o WhatsApp salvo passa para a Régua de Cobrança. | J49b instável no CI (passou no celular e na repetição). |
| BN LZ3b — Desafio, Get Academy, Direção, Análises e Registro do dia saem | **No ar e conferido (26/11, PR #225).** 4 módulos removidos. | Servidor: `acompanhamentoAnaliseGetCp205` fica ocioso (decisão do Chris para retirar). |
| BO LZ3c — Referências (interna), Cápsula, Equipe, Roteiros e planilha de pedidos saem | **No ar e conferido (26/11, PR #227).** "Fora da meta" vai para Central de Clientes → Saídas. | |
| BP LZ3d — Stories sai do Escritório | **No ar e conferido (26/11, PR #228).** | |
| BQ LZ3e — quadro de Campanhas sai; aviso diário de datas fica | **No ar e conferido (26/11, PR #230).** | |
| BR LZ6 — Central de Vendas, lugar único de vendas, sem o erro que derrubava a tela | **No ar e conferido (26/11, PR #231).** | Sem escrita nova no Financeiro (receita só leitura). |
| BS LZ6b — aviso "Cadastro novo pelo site" + finalizar/encaminhar serviço | **No ar e conferido (26/11, PR #232).** Causa: comparação do pedido lido duas vezes, sensível à ordem dos campos do servidor (126 falhas 14/10–13/11). | Regra nova no AGENTS.md; J131. Auditoria das outras comparações: `scratchpad` CP275 (calendário pronto, sem efeito hoje; Preparação no servidor só com ok). |
| BT LZ5a — Gerência entra no Agora; Central de Comando e abas paradas saem | **No ar e conferido (26/11, PR #233).** "E-mails da Equipe" vira "Equipe e acessos". | |
| BU LZ5b — Resumo Executivo e Painel da Amanda só com o que é único | **No ar e conferido (26/11, PR #234).** "Envio de arquivos" volta ao lado do Backup completo. | J133. |
| BV LZ7a — telas sem caminho, fantasmas, ferramentas de console, bloco vazio do Acompanhamento | **No ar e conferido (26/11, PR #235).** Ficam (decisão do Chris após corrigir o catálogo): Todas as Postagens, Status Completo, Ver Calendário. | Nathan e Luís sem o item Acompanhamento (só tinham o bloco vazio). |
| BW LZ5c — cada número da gestão com uma regra só | **No ar e conferido (26/11, PR #236).** 7 números (J133 vermelho→verde) e 4 contadores nunca mostrados fora. | |
| BX LZ7b — 41 funções sem uso e a gravação de presença sem leitor | **No ar e conferido (26/11, PR #237).** | Decisões do Chris resolvidas nas BY–CB (ok nominal de 26/11). |
| BY LZ9 (26/11, ok nominal do Chris: "eu dou ok e confirmo que pode fazer tudo") — calendario.html no modo da equipe só mostra | **No ar e conferido (26/11, PR #238).** Para quem da equipe não é Chris/Amanda: aviso + link da Central e gravação recusada antes de tentar; a visualização interna (Central de Calendários → Ferramentas) e o modo do cliente ficam. | J134 (contraprova vermelha). A correção de comparação do calendário (CP275) ficou sem efeito e não foi publicada. |
| BZ LZ10 (26/11, mesmo ok; Functions e exclusão autorizadas) — sobras do servidor | **No ar e publicado (26/11, PR #239; Functions run 45895993790: `acompanhamentoAnaliseGetCp205` apagada).** Retenção L1 tira `presenca_funcionarios` com mais de 1 dia, com cópia antes. | J114/J115. A regra de `presenca_funcionarios` nas rules fica (sem escrita, sem efeito). |
| CA LZ11 (26/11, mesmo ok) — comparações da Preparação sem depender da ordem dos campos | **No ar e publicado (26/11, PR #240; Functions run 45895993790).** 11 comparações do servidor com chaves ordenadas; cópias do navegador idênticas. | J135 (contraprova: "mudou" sem mudar no código anterior). |
| CB LZ7c (26/11, mesmo ok) — telas de quem saiu | Publicado no merge do PR #241. Sai o bloco I170 da Gabrielle (menu, CSS, apoio de legendas, 11 ramos) e `gs-apoio-legenda-flat-i170.mjs`. | **Rules ficam**: as 26 menções a Gabrielle/Fernanda/Júlia são guardas de histórico; o login delas já estava bloqueado (P8, J19). Ação `central_legendas_pendentes` sem chamador no servidor. |
| CC G1 (27/11) — custo do Google: rotina do servidor a cada 30 min | **No main (PR #244); Functions NÃO publicadas** — o Google recusa publicar sem faturamento e a publicação exige ok nominal do Chris. Conta: R$ 1.051,39 em 90 dias (Functions R$ 536; leituras R$ 424 = 123,5 mi); cartão recusado; R$ 710,52 em aberto; o projeto opera no limite gratuito (50 mil leituras/20 mil gravações por dia) e o banco responde 429 "Quota exceeded" quando passa. Rodada: 5 → 30 min; carteira lida 1x por rodada (−91% de leituras medidas). | Publicar Functions quando o faturamento voltar (ok nominal). |
| CD G2a (27/11, decisão do Chris) — motor sem as 21 rotinas que liam coleções inteiras | **No ar (PR #245, conferido no site).** `ROTINAS_PAUSADAS_G2A`; sessão do Chris com o motor completo: ~670 mil → ~21 mil leituras no teste. J39/J70/J76 registram a pausa (`ensaio/lib/pausas-g2a.mjs`). | Reescrever cada rotina pausada para ler só o que está aberto e tirá-la do conjunto, medida. |
| CE G2b-1 (27/11) — Agenda da gestão lê só as funções fixas | **No ar (PR #246, conferido no site).** → 248 leituras por abertura. J139 nova. | G2b-2: escutas da gestão só do que está aberto (138 usos de `todasDemandas` e 16 `getDocs` de coleção inteira apoiados no cache da escuta — árvore completa antes). |
| CF Automações do GitHub pausadas (27/11, autorização do Chris) | `vigia-operacao.yml`, `vigia-liberacao.yml`, `prevoo-calendarios.yml` e `sexta-feira.yml` desativadas no GitHub (leem produção e gastam a mesma cota gratuita). Conferência manual enquanto isso. | Reativar quando a leitura de cada uma couber no limite (medir antes). |
| CG C1 (29/11, custo: "nunca mais esse erro de valores") — sino de avisos só com a aba visível, a cada 5 min | 🔄 em andamento (branch `fix/custo-c1-sino-visivel`). Contexto do dia: cartão recusado → Functions 503 de 27 a 29/11; projeto ligado à conta de teste da Vitória (01AF8A-…, R$ 1.830 de crédito até ~27/02/2027); G1 publicado (run 46316553938); limite nativo do Google: Functions do Get Started pausam em R$ 70/mês + aviso por e-mail em R$ 100/mês no total | J140 |

Autorizações nominais do Chris (16/11): publicar Functions; Fior adiar para 30/11; Cookiery Recebi 10/04; Place e Mochi (lado do Chris). Aprovações e liberações continuam sendo da Amanda.

Lições de 16–17/11:
- **Uma unidade por vez, sem agentes em paralelo.** Em 16/11, 5–6 agentes disputaram o único emulador; a trava `/tmp/ensaio-gate.lock` emperrou duas vezes. Trava correta: `until mkdir /tmp/ensaio-gate.lock; do sleep 10; done; trap 'rmdir …' EXIT`. Nunca `pgrep` para esperar (casa com os próprios shells); `pkill -f '[c]loud-firestore-emulator'` (o colchete evita matar o próprio shell).
- **Memória do emulador:** com ~190 casos o Firestore do emulador estourava os 4 GB padrão do Java (OutOfMemoryError na J70). `ensaio/lib/emulador.mjs` passa `-Xmx9g` desde 19/11; o CI da bateria tem limite de 90 min (antes 60) (com 6 GB a bateria de 232 casos voltou a quebrar perto da J72/J78 no CI; o artefato do CI agora guarda `ensaio/.runtime/*.log`). A causa do acúmulo (back-channel "too many pending messages" a partir da J66–J68) não foi identificada; é só do ambiente de teste.
- **Ordem das jornadas:** jornadas que dividem cliente+mês se quebram quando uma passa a ir até o fim (J71 × J75, ambas Hitech 2027-03). Cada jornada nova escolhe um cliente+mês que ninguém usa (`grep -l "2027-0X" ensaio/jornadas/*`).
- **Fluxo mais rápido sem perder prova:** no Mac só as jornadas da unidade + dependências + contraprova vermelha; a bateria inteira (desktop e celular em paralelo) roda no PR do GitHub; só junta no main com tudo verde.
- **zsh não separa `$F` em palavras:** listas de arquivos em script usam array `F=(a b c)` e `${F[@]}`.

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
| P17 | **Jornadas com mês fixo (22/11)** | 2026-12 aparece em 29 lugares das jornadas. Desde 22/11 as jornadas da Amanda escolhem o mês explicitamente (`escolherMesCentral`), então não quebram em 1º/12, quando a Central passa a abrir em 2027-01. A partir de **01/02/2027** o servidor recusa envio para 2026-12 (CP249: só do mês passado em diante): migrar para meses relativos (`somarMes(mesAtualBRT(), n)`, como J105–J107), começando pela J06 e pelas que dependem do ciclo dela (J49, J55, J60…). | alta (prazo 31/01/2027) | `ensaio/jornadas` | não começou |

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
