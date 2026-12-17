[AGENTS.md](https://github.com/user-attachments/files/31149714/AGENTS.md)
# Get Started — regra de trabalho para mudanças no sistema

Este repositório é um sistema operacional em produção, baseado principalmente em HTML/JavaScript e Firestore. Trate cada pedido como engenharia de manutenção: entender a causa, limitar o impacto e provar o resultado.

## REGRA Nº 1 — DE PONTA A PONTA, PARA TODOS, PARA SEMPRE (Chris, 12/12/2026) — acima de todas as outras, sem exceção

Vale para todo pedido, correção, ajuste, dúvida ou comando, do menor ao maior. Nada aqui dispensa, encurta ou adia esta regra.

1. **O catálogo vem antes.** `.claude/docs/CATALOGO_DE_ERROS.md` é consultado antes de começar, a cada passo novo e antes de entregar. Diga quais famílias o pedido toca e o que elas preveem.
2. **De uma ponta à outra.** Siga o dado desde onde nasce até o último lugar que o lê: quem grava, quem lê, cada papel, cada tela, celular, Portal, servidor, regras, rotinas, avisos, vigias, dados antigos. Nunca pare no lugar onde o erro apareceu.
3. **Para todos os clientes.** Um caso é amostra de uma classe. Procure os outros clientes, meses e papéis no mesmo estado e corrija a classe. Nunca pelo nome do cliente.
4. **Para não voltar.** Toda correção deixa teste vermelho antes e verde depois, e vigia quando pode travar em produção. Se acontecer de novo, a pessoa resolve por um botão do site, sem chamar ninguém. Sem botão possível: o servidor resolve sozinho, ou a lacuna fica escrita no catálogo com o próximo passo.
5. **O catálogo vem depois.** Todo pedido atualiza o catálogo: erro corrigido, erro visto de passagem e erro previsto. Pedido sem catálogo atualizado não está concluído.
6. **Só termina conferido.** A verificação completa é feita e mostrada ao Chris: o que foi olhado, o que foi achado, o que ficou de fora e por quê.

Como convive com o resto: amplo é o que se verifica e se protege. A mudança continua pequena, na raiz, uma por PR; a amplitude vira mais unidades, não um PR gigante. Esta regra nunca dispensa o ok do Chris onde ele é exigido, nem os testes verdes.
No GitHub, o teste `regra-principal` barra o PR de código sem ficha com o bloco "Regra nº 1" preenchido ou sem o catálogo atualizado.

## Processo vigente (decisão do Chris, 08–09/11/2026)

A manutenção passou ao Claude (Claude Code no Mac do Chris). O processo detalhado está em `CLAUDE.md`, `.claude/docs/REGRAS_VIGENTES.md` e nas skills de `.claude/skills/`. Onde este arquivo falava em pacote ZIP, upload manual ou `scripts/preflight.mjs`/`regression-critical.mjs`, vale o que está abaixo. Os invariantes e incidentes deste arquivo continuam sendo lei.

## Autonomia e padrão de confirmação

- Um relato de erro, ajuste ou atualização autoriza investigar e implementar imediatamente as mudanças locais necessárias, sem pedir uma nova confirmação para continuar.
- Valide cada etapa antes de avançar: reprodução do incidente (jornada vermelha), teste dirigido do fluxo alterado, portão de jornadas `node ensaio/rodar.mjs` (e `--movel` quando houver interface), revisão de diff e verificação visual quando houver interface.
- Só declare `corrigido + validado` quando o comportamento anterior falhar na reprodução e o mesmo cenário passar depois da mudança. Teste parcial, sintaxe ou marcador de versão não autorizam certeza maior que a evidência.
- Código (HTML/módulos/ensaio/docs): Claude faz branch → PR → CI → merge → conferência no ar sem pedir confirmação a cada passo. Publicar `firestore.rules` (o merge publica sozinho pelo workflow), deploy de `functions-get/` e qualquer escrita em dados de produção exigem ok nominal do Chris para aquela operação.
- Toda entrega é um PR por assunto no GitHub (`Christopher02-00/GetStarted`), com os cinco blocos de entrega. Não há mais pacote ZIP nem pasta em `/Users/christopherbrito/site Get — atualizado`; essa pasta passa a ser só histórico do Codex.

## Antes de editar

1. Leia o pedido atual e os requisitos anteriores relacionados. Só faça pergunta quando a resposta mudar materialmente o resultado; nos demais casos, investigue o código e avance.
2. Localize todos os leitores e escritores dos dados ou estados afetados. Mapeie, no mínimo: telas, navegação, listeners/timers, coleções Firestore, regras, papéis de usuário e arquivos duplicados por compatibilidade.
3. Registre os invariantes que a mudança não pode quebrar: login e `etapaSegura()`, autorização por papel, privacidade do cliente, isolamento financeiro, soft-delete e preservação de dados existentes.
4. Compare a cópia de trabalho, a pasta usada no upload e a versão publicada quando houver acesso seguro. Nunca suponha que um arquivo local foi commitado, enviado ou publicado.

## Ao implementar

- Corrija a causa-raiz com a menor mudança reversível que resolva o fluxo inteiro.
- Evite refatoração ampla, novas funcionalidades e substituições globais fora do pedido.
- Preserve dados legados por leitura compatível; migrações e gravações em produção exigem autorização e validação específicas.
- Centralize regras de negócio compartilhadas. Remova a lógica antiga quando ela for substituída, inclusive listeners, timers, chamadas e variáveis residuais.
- Itens exclusivos por papel não podem existir no DOM de outros papéis; esconder com CSS não é isolamento.
- `navAcompCampanhas` e `view-campanhas` só existem no DOM de Chris, Amanda, Cecília e Gabrielle. Luís, Nathan, editores e demais papéis não recebem esses nós; teste a ausência real depois de cada troca de papel.
- Exclusões de dados operacionais são soft-delete. Não use exclusão física salvo para registros temporários explicitamente aprovados.

### Invariantes da cadeia de calendários

- A cadeia é única: Gabi grava e envia o mês, Amanda revisa pela mesma fonte de estado e Luís/Nathan consultam o conteúdo de gravação. Alterar qualquer elo exige testar os três papéis.
- Falha, cota ou timeout do Firestore nunca pode ser convertido em lista vazia, contador zero ou “calendário apagado”. Mostre estado indisponível e preserve o último retrato confirmado quando existir.
- O modo do filmmaker não deve listar a coleção inteira para abrir um cliente: mostre a carteira autorizada e leia somente o documento escolhido. A atualização daquele documento continua em tempo real.
- A carteira e os calendários de Luís/Nathan ficam disponíveis durante todo o dia. Data e hora da gravação servem apenas para ordenar e destacar o trabalho; nunca são condição de autorização. O papel continua limitado ao modo de campo e às próprias sessões/clientes operacionais, sem herdar telas de Gabi ou gestão.
- Um fluxo de papel operacional nunca pode consultar contratos, mensalidades, financeiro ou outra coleção que suas regras não permitem. Classificação gerencial e carteira operacional são fontes diferentes quando a privacidade exige.
- A fila e o contador da Amanda usam `linhasCalendariosAguardandoRevisao`; não crie filtro paralelo para `aprovacaoInterna`/`aprovacaoMeses`.
- `aprovado_interno` ainda não foi enviado ao cliente: Gabi pode reabrir para melhorar, o estado volta a `rascunho` e exige nova aprovação. Essa transição relê e grava o estado na mesma transação. `liberado` já foi entregue e fica bloqueado no editor; nunca permitir que uma reabertura concorrente sobrescreva o envio da Amanda.
- `calendario.html` e `calendarios.html` são endereços compatíveis do mesmo produto e devem permanecer byte a byte idênticos.
- Calendários não têm exclusão física. Antes de concluir que algo sumiu, confira o documento primário, `calendarios_versoes` e os backups disponíveis, sem restaurar por cima nem duplicar dados.

#### Incidentes de 06/08 a 21/08/2026 — índice (texto completo em `.claude/docs/historico/AGENTS_DETALHE.md`)

Cada linha é uma regra viva; o porquê e o caso estão no texto completo.
- Falha, cota ou regra negada nunca vira lista vazia ou zero: vira "indisponível".
- Agenda e modo de campo do filmmaker só mostram o que tem vínculo real de gravação; "semana" visual não é vínculo.
- O login não espera a inicialização da operação. A persistência é preparada na inicialização e `signInWithPopup()` é a primeira operação assíncrona do clique (Safari); sempre mostrar o código real de `auth/*`.
- Clique duplo: trava antes do primeiro `await`; consulta seguida de `addDoc` não é unicidade (id determinístico); `addDoc` + aviso na tela não prova que a fila do destinatário recebeu.
- Registros antigos (V32): travas e descrição livre das sessões antigas continuam lidas; item sem `itemId` só ganha identidade pela migração explícita do Chris (V102), nunca ao abrir ou desenhar a tela.
- Financeiro: a cortesia nasce na conferência da ficha pela Amanda e a mensalidade já criada acompanha; saída operacional e última competência são um compromisso só (`ultimaCompetenciaPagamento`; legado sem o campo aparece `FINANCEIRO PENDENTE`, nunca inferido pela data de saída); total e composição com rótulos que não parecem somar duas vezes; "mensalidades pagas" vem de `pagamentos_mensais` com status `pago`; o caixa da agência é métrica separada; topo com no máximo quatro indicadores.
- Cofre de clientes: Chris e Amanda administram; a Cecília só lê e revela o necessário.
- Pessoa nova: todo e-mail fixo do portão Google entra na mesma entrega das rules (ou tem `usuarios_equipe` ativo); o teste compara as duas fontes.
- Central de Clientes: snapshot do cache não tem `.ref`; "ativos" e "arquivados" incluem os clientes legados.
- Unir clientes: documento, slug e nome vêm todos do canônico; todas as portas de entrada seguem a mesma regra; alias só serve para leitura, nunca cria outro cartão ou cadastro; identidade financeira antiga não substitui a operacional.
- Sessões de gravação: campos tardios não transformam sessão antiga em moderna; confirmar a gravação já cria os vídeos e os manda para a fila da Amanda; quantidade planejada não autoriza sessão nova; baixa antiga só com seleção humana igual.
- Grade editorial: `day` não é compromisso de publicação.
- Campanhas: uma aba mensal e uma fonte.
- Saída efetivada por engano: reativação explícita (soft-delete do registro de saída e reabertura pelo slug canônico), nunca "cancelar saída futura" nem cadastro novo; nunca apagar `clientes_encerrados`.
- Calendário e saída (CP324): a data de saída é o 1º dia fora da operação; o mês que começa antes dela continua do cliente (editor, quadro da Amanda, pedidos, CP307). A conta vive em 4 cópias iguais (`escritorio.html`, `gs-carteira-calendarios-i164`, `gs-processo-calendarios-i164` na raiz e em `functions-get`): mudar uma é mudar as 4. J171.
- Postagens só pelo servidor (CP303, CP325): nenhuma tela grava `postagens` com addDoc/updateDoc; todo botão novo que cria ou muda postagem chama uma ação do servidor e ganha jornada pelo clique com as rules reais (o post avulso escapou da CP303 por não ter jornada; J172).
- Tela nova tem porta no menu do papel (CP328): com a Central R87 ativa, item que ela esconde da barra (`NAVS`) só aparece se estiver em `MANTIDOS_NA_BARRA` (ou, para a gestão, em `GRAVACOES_NA_BARRA_CP328`); a linha `Amanda:[...]` é âncora do mutante `nav` do `.qa-get`, não reescrever; a jornada abre pelo clique no item, nunca por `irPara` direto (J175).
- Editor novo entra em 3 listas no mesmo PR (CP327): `EDITORES_GERAL` (tela, todos os seletores via `editoresAtuaisI53`), `EDITORES_SOMENTE_EDICAO_CP194` (servidor) e `EDITORES_RAIO_X` (vigia); o Chris é editor desde a CP327 (J174).
- Gravação do dia tem dono até subir (CP326): a demanda "Subir as gravações no Drive" nasce e fecha só no servidor (`gravacoes-subir-drive-cp326.mjs`), pela mesma conta da tela (`estadoGravacaoCp326`, cópias iguais na raiz e em `functions-get/lib`); sessão do mensalista registrada pela gestão usa a mesma função e o mesmo id da CP273 (`dadosSessaoMensalistaCp273`).
- O controle de conclusão (V101) é projeção, não segunda fonte do fluxo.
- Calendário enviado ou `liberado`: o estado gravado é o que vale; o acompanhamento editorial usa um recorte só; calendário aprovado continua consultável por quem revisa e executa.
- Stories: a identidade semanal é o slug, não o nome; o link diário gravado é o mesmo que o Portal lê; semana do formulário e datas do roteiro têm de bater.
- WhatsApp: o número de cobrança vence (V72); o WhatsApp do link de entrada é obrigatório e atravessa a ativação.
- Cobrança agrupada (09/11), retirada sem publicação (10/11), uma postagem por vídeo, referências do cliente lidas direto pelo Hub.
- Mudança visual só é "concluída" com prova na versão publicada; código antigo ou marcador de outro bloco não é prova (caso de 10/08).

Antes de entregar qualquer mudança, faça também a checagem curta do catálogo: confirme a base mais recente, procure substituições globais e prefixos `async` alterados, compare contagens/escopo das ocorrências, valide variáveis no escopo que as declara, normalize apenas o formato de linha esperado e carregue a versão nova em documento/iframe limpo. Essa checagem complementa, não substitui, o portão de jornadas (`ensaio/`).

## Depois de editar

1. Inspecione o diff/arquivos tocados e procure mudanças fora do escopo.
2. Busque implementações duplicadas, chamadas residuais, handlers órfãos, variáveis fora de escopo e caminhos de escrita não atualizados.
3. Execute o portão de jornadas `node ensaio/rodar.mjs` (navegador real + emuladores com as rules e Functions do checkout), além dos testes específicos do fluxo alterado, com funções nomeadas próprias. Bug novo vira jornada nova no mesmo PR, vermelha antes e verde depois. Não chame uma função nua já carregada na página para provar código novo.
4. Para UI, valide carregamento, erro/vazio, desktop e mobile e, quando possível, o DOM real. Para dados, diferencie teste local, leitura de produção e gravação de produção.
5. Segurança, papéis, Firestore, login, financeiro e privacidade são sempre regressões obrigatórias, mesmo quando não forem o tema principal.

### Invariante de alteração de contratos

- Mudança de valor de mensalidade nunca reescreve a competência já aberta nem um pagamento confirmado. Ela é registrada no contrato com valor, competência de início, motivo, autoria e histórico; o gerador e o Financeiro calculam o valor pela competência consultada.
- A ficha geral do cliente não é um segundo escritor de valor financeiro. Alterações comerciais ficam em `Contratos`; a ficha pode atualizar dados cadastrais, vencimento e cortesia sem substituir `valorVigente` ou `valorDevido`.
- Cobrança futura já criada pode ser sincronizada somente se estiver aberta ou isenta. Pagamentos `pago` e `cancelado` permanecem históricos e imutáveis.
- Na ativação inicial e na reativação, Amanda precisa conferir valor, vencimento e competência antes da escrita. O primeiro clique nunca confirma automaticamente. Reativação reutiliza ficha, slug e Portal existentes; contrato ausente é recuperado no mesmo ID canônico, e arquivo legado é relido na transação. Depois que o cliente está ativo, mudança de valor volta a ser exclusiva de `Contratos`.

### Invariantes V103 — financeiro por competência

- Competência contratual, quitação e caixa são dimensões diferentes. Uma mensalidade recebida depois permanece na competência original e entra no caixa pela data real; não mover nem duplicar receita para fazer os totais coincidirem.
- Contratos, Mensalidades, Financeiro e Régua de Cobrança usam a mesma projeção canônica. Total equivalente precisa derivar da mesma carteira, competência, valor e estado; nenhuma tela mantém um cálculo paralelo para o mesmo conceito.
- Renderização é somente leitura. Abrir, recarregar, trocar de competência ou projetar a próxima cobrança nunca cria `pagamentos_mensais`, contrato, saída, lançamento, contato ou evento. O primeiro documento nasce apenas de uma ação financeira explícita.
- Obrigação virtual é previsão, não documento confirmado. A interface distingue `materializada` de `derivada`; somente documento real vencido pode entrar no passivo anterior ou receber confirmação de cobrança enviada.
- `vigencias[]` é a linha temporal autoritativa quando existe e pode conter múltiplos intervalos. Saída fecha o ciclo correto; reativação abre outro sem faturar o hiato. Legado continua legível por compatibilidade direcional, mas nunca é migrado ao abrir a tela.
- Identidade financeira canônica é resolvida antes de qualquer soma ou `Map`. Alias, duplicata, vigência sobreposta, status inválido ou dois contratos concorrentes geram conflito e bloqueiam ação; nunca escolher por título, nome parecido, posição ou ordem de leitura.
- Pago, isento, cancelado, encerrado, arquivado, excluído ou finalizado são terminais conforme o contrato de origem. Writer comum não reabre nem altera valor de estado terminal. Soft-delete preserva documentos duplicados e delete físico continua proibido.
- Alteração programada de contrato exige novo valor, competência inicial, motivo, revisão monotônica, `financeiroOperationId` e evento correspondente em `clientes_ciclo_financeiro`. Mensalidade futura só acompanha quando aberta ou isenta; pago e cancelado não mudam.
- `clientes_ciclo_financeiro` é ledger mínimo, exclusivo do Chris e append-only; prova transição, não substitui contrato, mensalidade, saída ou lançamento como fonte. Retry, clique duplo e duas abas usam operação determinística e não criam segundo evento.
- `financeiro_lancamentos` separa salários, custos e ajustes das mensalidades e dos extras. Previsão pertence à competência; baixa exige data real e somente então afeta o caixa. Cancelamento preserva principal e histórico.
- Régua separa passivo anterior, competência selecionada e próxima previsão. Erro, timeout, cota, permissão, relógio inválido ou fonte parcial produzem indisponibilidade, nunca zero, ausência de cliente, atraso inventado ou mensagem de cobrança.
- Dados e DOM de Financeiro, Mensalidades, Régua, agenda financeira, lançamentos e correção dirigida pertencem somente ao Chris. Amanda conserva apenas a visão restrita de Contratos necessária ao cadastro, sem caixa, ledger, contatos privados ou totais monetários do Chris. Contato financeiro permanece em `contatos_clientes_financeiro`; não copiar telefone para código, fixture, relatório público, Central compartilhada ou Portal.
- Correção dirigida de dados reais começa por prévia zero-write, relê todos os alvos na transação e confirma recibos depois do commit. Divergência bloqueia; publicação de frontend/regra nunca executa a correção automaticamente.
- A frente financeira não toca calendário, captação, vídeo ou postagem. Em especial, não altera `sessaoPlanejamentoVersao`, `sessaoItensPlanejados`, `calendarItemId` ou `calendarItemIdx`, preservando a fronteira V100/Place.

### Invariantes V104 — cobrança real, cortesia e saída

- A Régua de Cobrança começou operacionalmente em julho de 2026. Competências anteriores não podem ser fabricadas como dívida e julho/agosto de 2026, quando confirmados como já cobrados e quitados, ficam fora da fila acionável sem inventar datas de pagamento.
- A Régua prioriza uma lista curta de ações. Contato, mês, vencimento, estado e ação ficam na própria linha; comprovantes em análise, cobranças já confirmadas hoje e previsões futuras permanecem separados e recolhíveis. Abrir WhatsApp não confirma envio.
- O contato da Zeiss é PII financeira: aparece para o Chris na Régua e é persistido somente em `contatos_clientes_financeiro/zeiss`. O número real nunca entra em HTML, módulo, teste, relatório, catálogo, manifesto, Central compartilhada ou Portal.
- Fedalto Eletro Comercial permanece cliente ativo. Setembro de 2026 é cortesia promocional da agência: a mensalidade fica `isento`, com motivo explícito e recibo; o contrato e as competências posteriores não são encerrados.
- Saída de cliente preserva mensalidade terminal do último mês. Documento pago, isento ou cancelado não é reescrito apenas para concluir a saída; cobranças posteriores ainda abertas são canceladas com histórico, nunca apagadas.
- Contrato legado com `vigencias` ausente ou array vazio usa a compatibilidade direcional segura. A prévia pode fechar o intervalo legado quando identidade e competência são inequívocas; ambiguidade ou sobreposição continua bloqueando.
- A correção dirigida V104 é composta por etapas atômicas e recibos determinísticos. Prévia e renderização fazem zero writes; clique duplo, retry e duas abas convergem; publicação do código e das regras não altera dados automaticamente.
- `config_financeiro/regua_cobranca` é configuração privada do Chris. Guarda apenas o marco operacional e competências historicamente confirmadas, sem copiar pagamentos, contatos ou contratos.

### Invariantes V105 — conciliação manual e contato de cobrança

- A correção dirigida é um reconciliador de estado canônico, não uma migração descartável. Antes de propor escrita, classifica cada alvo como `já confirmado`, `ajuste pendente`, `bloqueado` ou `indisponível`.
- Resultado canônico completo já equivalente gera no-op: não cria segundo contato, saída, vigência, pagamento, configuração, evento ou recibo. A declaração humana de reparo manual orienta a prévia, mas não substitui contrato, competência, motivo, pendências, `fichaSnapshot`, histórico e demais provas aplicáveis.
- Contato financeiro usa uma única resolução na Régua, na ação de WhatsApp e na correção dirigida. O documento canônico privado vence; legado válido somente entra quando inequívoco; fontes válidas divergentes ou valor inválido bloqueiam; leitura vazia nunca apaga contato existente.
- Contato canônico já salvo é pré-carregado como confirmado e somente leitura na operação dirigida. Se todos os alvos estiverem confirmados, não existe botão de aplicação; se restar diferença segura, somente o subconjunto pendente entra na transação.
- Abrir WhatsApp exige contato resolvido válido e usa a mesma fonte da linha exibida. A abertura da conversa não confirma envio; erro, popup bloqueado ou contato conflitante nunca pode disparar número genérico ou de outro cliente.
- Renderização e verificação fazem zero writes. Releitura transacional, operação determinística e recibo preservam idempotência em clique duplo, retry e duas abas; alteração entre prévia e commit vira no-op comprovado ou bloqueio, nunca repetição cega.
- O valor real de qualquer contato financeiro não entra em HTML, módulo público, teste, documentação, memória compartilhada, Portal ou Central. Ele permanece exclusivamente na coleção privada autorizada ao Chris.
- A V105 não amplia regras por conveniência e não altera calendários, captação, Place/Luís, vídeos, postagens, Portal ou responsabilidades de Amanda, Gabi, Cecília, Luís e Nathan.

### Invariantes V106 — escolha humana de saída canônica

- Divergência entre saídas não pode ser resolvida por nome, data parcial, ordem de leitura ou “registro mais completo”. A escolha do documento canônico exige confirmação humana explícita e IDs exatos previamente auditados.
- A porta V106 do Joaquin é independente do lote V105 e possui orçamento fechado: dois registros de `clientes_encerrados`, a ficha canônica, contrato, mensalidades posteriores e um recibo determinístico. Bloqueio de outro cliente não autoriza ampliar esse orçamento.
- Prévia é zero-write. Depois da confirmação humana, a aplicação relê o pertencimento das coleções antes de iniciar a transação e compara os hashes dos documentos protegidos dentro dela. Terceiro registro ou pagamento surgido enquanto o diálogo estava aberto falha antes de qualquer write; alteração dos documentos conhecidos, apontamento diferente ou recibo incompatível falha na transação. O SDK Web não oferece query lock transacional: uma criação manual/Admin SDK no intervalo residual entre a releitura da coleção e o commit precisa ser detectada na releitura pós-commit, sem sucesso falso nem retry cego; nunca prometa zero escrita para esse phantom externo.
- O documento canônico de saída, o contrato e as mensalidades permanecem sem escrita. Somente a ficha recebe `saidaAtivaId`, o concorrente recebe soft-delete/vínculo e o ledger recebe um evento append-only.
- Soft-delete preserva o documento concorrente. Nunca usar delete físico, sobrescrever o canônico para igualar registros ou fundir Joaquin Assados com Açougue São Joaquim.
- `operationId` determinístico, trava antes do primeiro `await`, recibo e releitura pós-commit tornam clique duplo, retry e duas abas idempotentes. Estado parcial não é repetido automaticamente.
- O painel e suas fontes existem somente para Chris. A V106 não amplia regras, não publica número de contato e não toca Calendários, captação, Place/Luís, vídeos, postagens ou Portal.

### Invariantes de workflow e arquivo operacional

- A confirmação de um workflow (enviar calendário, aprovar, devolver) não deve falhar apenas porque o eco do próprio autosave mudou `updatedAt`. Só é permitido tolerar a versão diferente quando a assinatura do conteúdo de negócio é idêntica e nenhuma decisão posterior substituiu a ação. Conteúdo concorrente continua bloqueado.
- O envio formal de calendário ocorre em duas fases: terminar e confirmar a fila serial de salvamentos de conteúdo; depois alterar somente a aprovação em transação. Nunca usar a gravação completa do calendário para mudar workflow, e nunca restaurar `pacote.data` de uma retentativa sobre o estado atual.
- Documento preservado por soft-delete ou `status=cancelado` é histórico, não trabalho ativo. Grades, contadores, régua de cobrança e seletores operacionais devem filtrar o estado central e a vigência; telas de arquivo continuam lendo o registro.
- Uma funcionalidade do Portal do Cliente só está completa quando existem, na mesma entrega, entrada visível, escritor do cliente, regra isolada pelo slug da sessão e leitor da equipe. Não anunciar no Escritório um recurso que o cliente não consegue executar.
- Se a autorização de leitura depende de `resource.data`, o primeiro uso não pode começar com `getDoc()` de um documento ainda inexistente. Valide o estado vazio com consulta que imponha a identidade da sessão (por exemplo `where('cliente','==',clienteDaSessao)`) e mantenha `list` seguro; nunca corrija ampliando leitura pontual para IDs adivinháveis.

Em 23/08/2026, a Fedalto revelou que um pagamento físico fora da vigência podia aparecer repetido nas fachadas e bloquear totais sem oferecer reparo seguro. Conflitos da mesma causa canônica (`código + cliente canônico + competência + ID físico`) podem ser deduplicados apenas na apresentação; registros incompletos ou documentos físicos distintos permanecem separados. A Régua não mostra como pendência atual um conflito explicitamente anterior ao marco operacional, mas a competência antiga continua auditável. A V108 usa somente a data civil confirmada de 15/08/2026 para agosto; preserva julho pago em 11/08/2026 e setembro isento por cortesia promocional, sem pagamento. Corrigir esse histórico exige IDs físicos exatos, prévia zero-write, contrato + mensalidade + ledger na mesma transação, preconditions byte a byte dos meses vizinhos e regra estreita para o Chris. A exceção vale apenas na transição V108 e não congela edições auditadas posteriores do contrato. Estado terminal fica verde e sem botão; retry, reload, duas abas e futura saída legítima não repetem a gravação. Nunca ampliar essa exceção para outro cliente, competência, valor, papel ou campo.

**Invariante V109 — Fedalto:** a ação V108 foi aposentada antes de aplicação porque setembro real ainda estava como `isento + cortesia manual`, e não como cortesia promocional canônica. A V109 exige um único commit de contrato + agosto + setembro + recibo determinístico, preservando julho sem escrita. Agosto torna-se pago somente em 15/08/2026; setembro continua isento, sem `pagoEm`, e recebe a cortesia promocional explícita. Recibo V108/V109 existente só produz conclusão se todo o estado final for equivalente. Escritor V108, recibo antigo isolado, duas abas, retry, campo oportunista, outro papel ou divergência de data/valor/identidade falham fechados. Place/Luís, calendário, vídeo, postagem, Portal, Joaquim e outros clientes permanecem fora do orçamento.

**Invariante V110 — fronteira de identidade:** toda troca real de papel ou UID invalida resultados assíncronos e limpa de forma síncrona caches, projeções, formulários e DOM restrito antes de atribuir a nova identidade ou aguardar rede. Renderer privilegiado captura papel + geração e abandona resposta antiga antes de publicar cache/DOM. `negocios` e reuniões continuam exclusivos do Chris; a Amanda não recebe a porta antiga de Projetos Avulsos que dependia dessa coleção, mas preserva a Central de Clientes operacional. Remoção por papel precisa ser reversível por marcador para Chris/Amanda e o filtro da Cecília não pode deixar `display:none` residual. Essa fronteira não altera regras, Portal, Financeiro, Calendários ou captação e não substitui a futura projeção pública estreita.

**Invariante V111 — proposta protegida no Portal:** o Portal nunca consulta nem lista `negocios` para mostrar ou liberar proposta. Antes do PIN, recebe somente `propostas_portal_indices`; o verificador permanece privado e a projeção pública só admite point-get depois de uma liberação válida da mesma sessão, cliente, proposta, nonce e janela de doze horas. Resposta e comprovante atualizam `negocios` e `propostas_portal_publicas` no mesmo commit, com revisão monotônica, operação idempotente, allowlist exata e espelhamento validado por regra. Proposta preparada ou legada sem projeção fica invisível; somente ação explícita do Chris materializa a projeção, e renderização nunca escreve. Não reabrir leitura de `negocios` para cliente/Amanda nem copiar WhatsApp, notas, responsável, origem ou histórico interno para a projeção.

**Invariante V112 — navegação segura por papel:** todo roteador valida a autorização e a existência física da view/painel antes de desmontar a tela atual ou invocar renderer. Nó ausente por isolamento de papel é uma negação legítima, nunca motivo para `null.style`/`null.classList`; chamada antiga falha fechada e explica indisponibilidade. Amanda mantém Gerência, Agora, Extras e todas as subabas operacionais autorizadas, mas não recebe Projetos Avulsos, Funil de Negócios nem `negocios`. Chris recupera os painéis exclusivos sem reload; outros funcionários continuam barrados antes de DOM, renderer e rede. A regressão obrigatória percorre todas as rotas permitidas, rotas proibidas, troca de papel, duas abas, reload e mobile.

**Invariante V113 — pedido de ajuste do cliente:** calendário `liberado` permanece bloqueado para edição até existir um pedido explícito confirmado. O botão `Enviar pedido de ajuste` relê o calendário e, numa única transação, muda somente a competência exata para `ajuste_interno` e cria o aviso determinístico da Gabi; sucesso visual só aparece depois do commit. Item moderno usa `itemId`; legado só aceita índice/dia/nome inequívocos. Comentário geral, aprovação simples, outro mês, outro cliente ou estado não liberado nunca reabrem. Clique duplo/retry convergem e erro permanece erro. Pedido anterior à V113 é recuperado apenas por ação humana da equipe, com motivo e confirmação; nenhum conteúdo é apagado. `calendario.html` e `calendarios.html` continuam byte a byte idênticos.

### Invariantes da auditoria do percurso (10/11/2026 em diante) — índice (texto completo em `.claude/docs/historico/AGENTS_DETALHE.md`)

Cada título é uma regra viva; o texto completo diz o como e o porquê.
- Limite de 1000 expressões das rules.
- Legenda.
- Avisos de aprovação do cliente
- Cliente que saiu.
- Cobrança agrupada.
- Revisão com rodada nova.
- Ficha do cliente.
- Ex-cliente.
- Exclusão física.
- O cliente só lê o que pode ver (CP200, 11/11).
- Emulador e ternário nas rules.
- Data de produção não é edição (CP201, 11/11).
- Pedido do cliente volta ao cliente (CP202, 11/11).
- Acompanhamento automático (CP205, 11/11).
- Vídeo sempre identificado (CP207, 12/11).
- Prova da entrega (CP206, 12/11).
- Ajuste interno no processo novo (CP208, 12/11, decisão do Chris sobre a CP140).
- Retirar conteúdo normal de mês liberado (CP231, 19/11, Cookiery 2026-11).
- Aba Calendários de Aprovações mostra tudo (CP232, 19/11, Juliane/Cookiery/Fedalto).
- A Amanda aprova a qualidade dos vídeos (CP230, 19/11, decisão do Chris; revoga o "só o Chris" da CP108).
- Devolução de pedido do cliente não trava os ajustes internos (CP233, 19/11, Fedalto 2026-12).
- A Cecília escolhe a data de postagem; o combinado é sugestão e fica registrado (CP269, 23/11, decisão do Chris).
- Liberar correções depois de a Amanda devolver o pedido (CP237, 19/11, Stokki 2026-12).
- Mudança direta no editor em mês publicado vai pelo checklist da Amanda (CP238, 20/11, Fedalto e Stokki 2026-12).
- Vigia diário da liberação (CP240, 20/11).
- Devolver um pedido não reabre o mês (CP241, 20/11, Fedalto e Stokki).
- Vídeo na Lixeira não deixa postagem viva (CP244, 21/11, Raio-X; Camargo's).
- Tarefa do sistema da Amanda não espera aprovação (CP245, 21/11, Raio-X).
- Avisos no celular (CP246, 21/11, Raio-X G2).
- Vigia da operação e prova contínua (Programa Estabilidade, 21/11).
- Fila diz o que não conferiu (CP247, 21/11, achado do robô J98).
- Faxina do servidor (CP248, 21/11, decisão do Chris).
- Documento nunca vai para um mês que já passou (CP249, 22/11, Master Chef e Divina Cantina).
- Envio da Amanda que não engana (CP251, 22/11).
- Arquivo acima de 4 MB não trava (CP252, 22/11).
- "Já postado" da Stokki responde onde a Cecília olha (CP253, 22/11).
- Agendamento automático só com a tela à vista (CP254, 22/11).
- Depois de uma ação, conferir só a demanda tocada (CP255, 22/11).
- Tela de log lê só a janela que mostra (CP257, 22/11).
- Estado local tem fim de vida (CP258, 22/11).
- Redesenho periódico não relê coleção inteira (CP259, 22/11).
- Retenção de registros técnicos: política única, cópia antes, limite por rodada (CP260/CP261, 23/11, ok nominal do Chris).
- Função NOVA não publica pela conta do workflow (CP261, 23/11).
- O filmmaker abre a sessão do mensalista na hora do envio (CP273, 24/11, decisão do Chris: "Filmmaker abre a sessão" — revoga, para este caso, o "só a gestão cria gravação" da V100).
- Pedido de mudança à Amanda com a postagem fora da operação fecha sozinho (CP272, 24/11, ok nominal do Chris).
- A faxina confirma também a Stokki, por plataforma (CP262, 23/11, autorização do Chris).
- No painel da Stokki, "terminada" é a mesma regra da fila de conferência; a lista vem por etapa (CP270, 24/11, vídeo do Chris do tablet da Cecília).
- Stokki sem "Pedir mudança à Amanda" por plataforma; a combinação com a Amanda fica no próprio retirar (CP271, 24/11, Chris: "Pode").
- Limpeza 2027: nada de página solta com senha no código (LZ1, 26/11, decisão do Chris no catálogo).
- Vendas num lugar só: a Central de Vendas (LZ6, 26/11, pedido do Chris: "deixar, melhorar, simplificar e tirar os erros").
- Comparar documento do servidor só com assinatura de ordem fixa (LZ6b, 26/11).
- Resumo Executivo e Painel da Amanda só com o que não existe em outra tela (LZ5b, 26/11, decisão do Chris: "simplificar").
- Um número, uma regra (LZ5c, 26/11, decisão do Chris: "simplificar").
- Função sem chamador sai (LZ7b, 26/11).
- "Sem dados" só depois de contar as subcoleções (27/11, volta do Acompanhamento).
- Aviso ou decisão cuja origem já acabou fecha sozinho (CP263, 23/11, autorização do Chris).
- Aprovação em lote só do que o cartão aprovaria direto e só do que foi lido (CP264, 23/11, pedido do Chris).
- Confirmação de publicação em lote só pelo botão rápido e só até a primeira que pede conferência (CP265, 23/11, pedido do Chris).
- Ajuste interno decide pelos dados do conteúdo, nunca pelo nome do cliente (CP267, 23/11, Stokki 2026-12).
- Mês liberado pode ser zerado, mas só por retirada aprovada (CP288/CP288b, 02/12, Zeiss 2026-12, ordem do Chris).
- A ZEISS também recebe conteúdo novo, sem etiqueta de empresa (CP289 + CP291, 02–03/12).
- Agendamento em lote com conferência única (CP266, 23/11, decisão do Chris na caixa de perguntas).
- Quem edita (CP242, 20/11, decisão do Chris).
- Substituição também no processo novo (CP226, 18/11, decisão do Chris; Camargo's 2026-12).
- Papéis por função num lugar só (CP225, 18/11).
- Quem legenda na fila (CP209, 12/11, decisão do Chris).
- Mês liberado antes do registro editorial (CP210, 13/11).
- "Não precisa agendar" (CP211, 13/11).
- Pedido do cliente e conteúdo retirado (CP212, 13/11).
- Vídeo sem lugar no calendário vira demanda de legenda da Amanda (CP214, 13/11, decisão do Chris).
- Texto nunca é cortado em silêncio (CP213, 13/11).
- Pedido do cliente e ajuste interno no mesmo mês (CP215, 13/11).
- Fila de ajustes da Amanda por registro (CP220, 16/11).
- "Até quando" tem uma conta só (16/11, CATALOGO §52.6).
- Aviso de cápsula (16/11, CATALOGO §52.7).
- Adiar saída já efetiva (CP217, 16/11, caso Fior).
- "Recebi" com data real (CP218, 16/11, caso Cookiery).
- Correção individual do pedido e ajuste interno no mesmo mês (CP216, 16/11).
- Retirar peça adicional já liberada (CP219, 16/11).
- Ficha mudou depois do documento confirmado: o caminho para readotar fica na tela (CP222, 17/11).
- Limpeza de duplicatas não esconde vídeo (CP223, 17/11).
- Mês já liberado: nenhuma combinação fica sem próximo passo (CP224, 18/11).
- Custo do Google: a rodada do servidor é a cada 30 min e lê a carteira uma vez (G1, 27/11).
- Motor: rotinas que liam coleções inteiras ficam pausadas (G2a, 27/11, decisão do Chris).
- Abertura da gestão sem leitura inteira repetida (G2b, 27/11).

## Evidência e entrega

- Nunca declare uma correção validada sem informar comando ou método, resultado e limite do teste.
- Classifique o resultado como `validado`, `corrigido + validado`, `não validável` ou `bloqueado`.
- Não invente arquivos para upload. Informe nome, caminho absoluto, hash, estado Git, estado de publicação e se existe ação manual.
- Uma entrega com vários arquivos só pode ser chamada de publicada depois de consultar cada caminho anunciado na branch de publicação. HTML no ar não comprova scripts, catálogo, instruções nem `firestore.rules`; regra no Firebase também não comprova que o backup equivalente está no GitHub.
- A publicação é o merge do PR no `main` (GitHub Pages). Não diga que algo está no ar sem comparar o arquivo publicado com o do commit.
- A suíte oficial é o portão de jornadas em `ensaio/` (ver `ensaio/README.md`) mais o CI `.qa-get/`. Os scripts legados (`scripts/preflight.mjs`, `scripts/regression-*.mjs`, `scripts/firebase-emulator-v*`), aposentados em 09/11/2026, foram apagados na Limpeza 2027 (LZ2, 26/11) com as pastas `rollback_v*` e os manifestos de entrega; em `scripts/` ficam só as ferramentas vivas (`papeis-cp225.mjs`, usada pelo CI das jornadas, e as de CP200/CP214). `calendario.html` e `calendarios.html` continuam sendo a exceção intencional de compatibilidade e devem permanecer byte a byte idênticos.
- Nenhum painel operacional consulta Firestore durante a avaliação inicial do módulo. `carregarClientesExtras()` e `renderFuncionarioMesInicio()` rodam somente depois de identidade, isolamento do DOM e abertura protegida da sessão; sessão anônima não gera leitura negada nem fixa dado-base como resultado definitivo.
- `negocios` é a fonte única de vendas. Pré-cadastros das três origens convergem por `origem + leadId` em documento determinístico; proposta manual e reunião não criam cliente, contrato, calendário ou receita. Mensalista só entra em produção depois que a identidade ativa já foi conferida na Entrada de Clientes.
- O endereço público `avulso.html` é pré-cadastro comercial. O endereço `avulso.html?modo=cadastro` é onboarding final e só deve ser enviado após fechamento. Formulário público reserva protocolo, relê a mesma referência e não trata abertura de WhatsApp como envio.
- Reuniões de vendas usam `reunioes_vendas`, leitura e escrita exclusivas da gerência, soft-delete e resumo preservado. Dados comerciais e follow-ups nunca são movidos para coleção operacional visível a outros papéis.
- Telefones da carteira ativa e ações de WhatsApp são montados somente para Chris, na Régua de Cobrança (LZ3a, 26/11: a tela `Contatos ativos e mensagens` saiu; corrigir um número salvo fica em "Corrigir o número do WhatsApp" no cartão da Régua, gravando `contatos_clientes_financeiro` como antes). A Central compartilhada não monta telefone de cliente ativo ou arquivado; o telefone recebido no onboarding continua visível para Amanda apenas durante a conferência da entrada. A planilha de contatos deriva da carteira ativa confirmada, reage a `clientes_encerrados` e relê o estado antes de salvar ou abrir conversa. O arquivo é uma única projeção por slug canônico e a reativação reutiliza a mesma ficha, sem criar cópia.
- O ciclo mensal trabalha com um mês de antecedência: a competência inicial das ferramentas é o mês seguinte ao relógio, mas toda leitura, aprovação, liberação e URL usa a competência explicitamente selecionada. Amanda aprova; Cecília ou a gerência libera e copia o link do mesmo mês em transação. A equipe abre por padrão no mês mais recente que possui itens, não no rótulo móvel `month`. Um mês só pode ser chamado de vazio depois de `getDoc()` confirmado; falha de leitura é indisponibilidade, não calendário não produzido.
- `Planos.pdf` é o catálogo comercial oficial e deve permanecer alinhado às opções do pré-cadastro, onboarding final, conferência e edição da Central de Clientes. O catálogo V80 possui Básico, Intermediário, Premium, Premium Presença 2x, Premium Presença 3x e Premium Conteúdos Vivos. Preços fechados podem preencher o cadastro; “sob consulta” nunca vira zero ou valor inventado. Preserve planos legados ao editar uma ficha e use parâmetro de versão nos links públicos para não servir PDF antigo em cache.
- A pasta `/Users/christopherbrito/Documents/site get` é referência histórica e não é fonte de código nem destino de novas entregas. Preserve-a sem alteração até autorização explícita para descartá-la.
- Entregue sempre em cinco blocos curtos: **Entendimento**, **Alterações**, **Provas de validação**, **Riscos/pendências**, **Próximo passo**.

O objetivo não é prometer perfeição; é tornar regressões raras, pequenas e diagnosticáveis.
