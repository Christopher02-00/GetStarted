# c1-sino-so-com-aba-visivel — o sino de avisos só chama o servidor com a aba visível, a cada 5 min
Pedido original (literal): "nunca mais esse erro de valores pode acontecer, precisamos fazer tudo que for necessário para diminuir todos os custos" (Chris, 29/11/2026)
Unidade: C1 de N (plano de custo) · Tipo: ajuste (custo)
Sintoma: cobrança de novembro R$ 714 (Functions R$ 488); a callable `programacaoIndependenteGetI165` recebeu ~41,6 mil chamadas em 7 dias (~6 mil/dia), quase todas de navegadores da equipe.
Causa-raiz (auditoria do código, 29/11): `gs-avisos-canal-i165.mjs:439` — `setInterval(consultar,60000)` sem olhar a visibilidade da aba; cada rodada faz 2 chamadas (`config_avisos` + `listar_avisos`, esta com 50–400 leituras e 15–20 s). 8 pessoas × 10 h ≈ 9.600 chamadas/dia teóricas.
Árvore:
RAIZ: relógio do sino (montarAvisosCanalI165)
├─ ESCRITORES  : nenhum (só leitura no servidor)
├─ LEITORES    : sino de todos os papéis; fila de publicações da Cecília (`atualizarPublicacoes` no mesmo relógio)
├─ PAPÉIS      : todos; a Cecília passa a ver a fila de publicações atualizada a cada 5 min ou ao voltar para a aba
├─ RULES/FUNCTIONS: sem mudança
├─ AUTOMAÇÕES  : push no aparelho (FCM) não depende deste relógio — continua imediato
└─ EFEITO      : a lista do sino pode ficar até 5 min sem atualizar com a aba aberta e visível; ao voltar para a aba, atualiza na hora
Mudança: `gs-avisos-canal-i165.mjs` — `INTERVALO_AVISOS_C1=300000`; rodada só com `visibilityState!=='hidden'`; `visibilitychange` confere se passou ≥ 1 min; `destroy()` remove a escuta. `?v=` atualizado no escritorio.html.
O que NÃO muda: conteúdo dos avisos, push, "Conferir" manual (reconferir), abrir aviso, servidor.
Testes: J140 nova (5 casos). Mac: verde 5/5 no código novo; contraprova no main 2/5 (relógio 60 s; chama com a aba escondida; não confere ao voltar). Bateria inteira no CI do PR.
Risco residual: quem deixa a aba visível o tempo todo vê a lista com até 5 min de atraso (o push avisa na hora).
Medição depois de publicar: comparar chamadas/dia da callable (Cloud Run → Métricas) antes (≈6 mil) e depois.
