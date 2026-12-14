# CP323 — Padrão 2.0, etapa 5 de 6: PASSAGEM e AGENTS.md enxutos

Pedido original (Chris, 14/12): versão 2.0; regras e passo a passo que não dependam de leitura.
Unidade: 5 de 6 da 2.0 · Tipo: documento · Não muda o site.

## Caso
A PASSAGEM tinha 101 KB e o AGENTS.md 119 KB, e os dois pediam para ser lidos "inteiros" antes de qualquer mudança. A regra viva ficava misturada com o histórico de cada caso: lida em parte, uma regra no meio passava despercebida.

## Árvore
```
RAIZ: regra viva e história no mesmo texto longo
├─ PASSAGEM   : fica o estado atual (ambientes, estrutura, combinados, feito, unidades da CP309 em diante, pendências, bugs, dúvidas)
│               → histórico byte a byte: seção 0 antiga, estado de 09/11, unidades de 17/11 até a CP308, lições de 16–17/11
├─ AGENTS.md  : fica tudo o que já era curto; os dois blocos longos (incidentes de agosto, 33 KB; auditoria do percurso, 53 KB) viram índice de uma linha por regra
│               → texto completo byte a byte em .claude/docs/historico/AGENTS_DETALHE.md
├─ LEITORES   : nenhum código lê esses textos (grep); _config.yml já tira AGENTS.md do site; nenhum documento aponta para as seções movidas
└─ RAIZ       : o CLAUDE.md (etapa 4) já não manda ler os dois inteiros
```

## Prova
- Conferência por máquina: toda linha não vazia do original está no arquivo novo ou no histórico (PASSAGEM: 0 perdidas; AGENTS: 0 perdidas).
- Índice da auditoria: os 85 títulos, um por item, extraídos do próprio texto.
- Índice dos incidentes: 20 linhas escritas a partir do texto inteiro; as mais delicadas (login no Safari, e-mail novo nas rules, saída por engano, caixa, entrega sem prova) conferidas parágrafo a parágrafo.
- Tamanho: PASSAGEM 101 → 34 KB; AGENTS.md 119 → 40 KB.

## Risco
O índice resume; quem precisar do como e do porquê abre o texto completo, indicado no próprio título de cada bloco. Rollback: `git revert`.

## Regra nº 1
- Catálogo: T16 nova (regra perdida no meio de documento longo)
- Ponta a ponta: PASSAGEM, AGENTS.md, histórico e raiz; nenhum código ou documento apontava para as seções movidas
- Todos os clientes: não depende de cliente
- Não volta: a conferência "nenhuma linha perdida" roda de novo a cada mudança destes arquivos por quem mexer (comando na ficha); a PASSAGEM só recebe a linha da unidade
- Saída pelo site: não se aplica (documento)
