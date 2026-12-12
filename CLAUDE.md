# Site Get — como o Claude Code trabalha neste repositório

Leia nesta ordem, antes de qualquer mudança:
1. `.claude/docs/PASSAGEM_PARA_CLAUDE_CODE.md` — ambientes, estrutura, regras, o que já foi feito, pendências, bugs, dúvidas (seção 0 diz por onde começar).
2. `AGENTS.md` — regras de engenharia e todos os incidentes/invariantes desde julho/2026. É lei.
3. `ensaio/README.md` — o portão de jornadas (emulador + navegador real) e as regras aprendidas.

## Processo obrigatório (skills em `.claude/skills/`)
- **get-arvore-do-pedido** — todo pedido vira unidades + árvore de impacto + 1 ficha por unidade, antes de tocar código.
- **get-mudanca-segura** — uma unidade = uma branch = um PR; menor diff na raiz; sem globais novos; PR em 5 blocos (Entendimento / Alterações / Provas de validação / Riscos-pendências / Próximo passo).
- **get-prova-de-jornada** — `node ensaio/rodar.mjs` verde (hoje 406/406: 219 + 187 por modo) antes de todo merge — no Mac as jornadas da unidade + dependências + contraprova vermelha, a bateria inteira (desktop e celular) no CI do PR (`ensaio/README.md` regra 9); `--movel` quando mexer em interface; bug novo vira jornada nova, vermelha antes e verde depois.
- **get-publicacao-e-rollback** — CI verde → merge → conferir no ar (`https://get-started.agency`) → atualizar docs. Rollback = `git revert`.
- **get-guardiao-operacao** — todo dia e depois de toda publicação: ler a checagem prévia dos calendários (`prevoo-calendarios.yml`, 07:31), o vigia da operação (`vigia-operacao.yml`, Raio-X com 31 regras, A1–I3) e o da liberação. Vermelho = estado sem saída: corrigir o CAMINHO (servidor, idempotente, reversível), provar vermelho/verde e virar regra nova do Raio-X. O dado antigo só muda com ok do Chris (`.github/raio-x-conhecidos.json` até lá). Mapa dos caminhos: `.claude/docs/MAPA_DA_OPERACAO.md`.

## O que só o Chris autoriza (ok nominal)
`firestore.rules` (merge no `main` já publica no Firebase pelo workflow), deploy de `functions-get/`, qualquer escrita em dados de produção, coleções financeiras e `negocios`, identidade canônica de clientes, reativar pessoas desligadas, exclusão física.
Quando um pedido contraria `AGENTS.md`: diga a regra vigente e espere a decisão.

## Como falar com o Chris
Português, linguagem simples ao fechar etapas, dizer sempre qual é a próxima etapa e quantas faltam, nunca deixar nada em aberto, só dar por concluído a 100%.

## Atalhos
- `escritorio.html` tem 3,9 MB: buscar com `grep -n -o` e janelas; nunca substituição global.
- Ao mudar um `.mjs` importado pelo `escritorio.html`, atualizar o `?v=<sha256 do arquivo>` no import.
- `calendario.html` e `calendarios.html` precisam continuar byte a byte iguais.
- Emulador: `pkill -f cloud-firestore-emulator; pkill -f functionsEmulatorRuntime` se sobrar processo órfão.

 D) ONDE MORA O RESTO DO CONHECIMENTO
Tudo isto está no repositório, então o projeto novo já tem acesso depois do `git pull`:
- `CLAUDE.md`, `AGENTS.md` e `ensaio/README.md`.
- `.claude/docs/`:
  - PASSAGEM_PARA_CLAUDE_CODE.md;
  - MAPA_DA_OPERACAO.md;
  - REGRAS_VIGENTES.md;
  - F5_ESTADO_DO_MES.md;
  - MATRIZ_MES_LIBERADO.md;
  - ACUMULO_L1.md;
  - RETROSPECTIVA_2026-11-19.md;
  - fichas-achados-r1.md e fichas-achados-r2.md;
  - triagem-backlog-codex.md.
- `.claude/skills/`: get-arvore-do-pedido, get-mudanca-segura, get-prova-de-jornada, get-publicacao-e-rollback e get-guardiao-operacao.
- `fichas/`: uma ficha por unidade, com todo o histórico.
- As skills da sua conta (social-media-get, ganchos-get, clientes etc.) ficam na conta do Claude, não neste projeto. Elas aparecem em qualquer conversa sua.

