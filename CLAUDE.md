# Site Get — como o Claude Code trabalha neste repositório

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

@.claude/docs/CATALOGO_DE_ERROS.md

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
