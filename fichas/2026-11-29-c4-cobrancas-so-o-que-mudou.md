# c4-cobrancas-so-o-que-mudou — projeção das cobranças antigas só pergunta ao servidor o que mudou
Pedido original (literal): "nunca mais esse erro de valores pode acontecer, precisamos fazer tudo que for necessário para diminuir todos os custos" (Chris, 29/11/2026)
Unidade: C4 de N (plano de custo) · Tipo: ajuste (custo)
Sintoma: `projetar_dispensas_retroativas_i118` recebia TODAS as postagens agendadas a cada snapshot de `postagens` (gestão: escritorio.html listener V135) e a cada rodada da fila da Cecília; 2 leituras por postagem sem marcador e ~12 com marcador.
Causa-raiz: `gs-regularizacao-retroativa-i118.mjs` `projetar()` sem memória: reenviava a lista inteira a cada chamada.
Árvore:
RAIZ: projetar() (criarUiRegularizacaoRetroativaI118)
├─ ESCRITORES  : nenhum (o servidor responde readOnly)
├─ LEITORES    : listener de postagens da gestão (cachePostagens), fila de publicações da Cecília (CP125), Agendar Postagens (CP119), indicadores, painel de regularização
├─ PAPÉIS      : Chris, Amanda, Cecília
├─ RULES/FUNCTIONS: sem mudança
├─ AUTOMAÇÕES  : encerrar cobranças (dispensar) limpa a memória → próxima leitura confere tudo
└─ EFEITO      : uma dispensa feita por OUTRA pessoa aparece em até 10 min (antes: na próxima mudança de postagens)
Mudança: memória por postagem (impressão digital canônica do documento + dono = identidade e sessão), validade `VALIDADE_PROJECAO_C4=600000`; só novas, alteradas ou vencidas vão ao servidor; erro de aplicação limpa a memória. `?v=` atualizado.
O que NÃO muda: validação de assinatura da agenda (aplicarProjecoesDispensaI118), contrato do servidor, lotes de 60.
Testes: J142 nova (6 casos). Mac: 6/6; contraprova no main 3/6 (repete tudo). Vizinhas J04/J25/J26/J33/J102/J116/J119/J125 + J142: 62/62.
Risco residual: dispensa feita em outra aba/pessoa leva até 10 min para refletir.
