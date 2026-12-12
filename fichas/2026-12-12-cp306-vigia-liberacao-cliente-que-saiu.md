# CP306 — Vigia da liberação não acusa cliente que saiu

Pedido original (Chris, 12/12): "Pode religar" (os 3 vigias desligados desde 27/11) e, sobre o vermelho da 1ª volta, "eles saíram, não são mais clientes".
Unidade: 1 de 1 · Tipo: erro (ferramenta de vigia; site, Functions, rules e dados não mudam)

Caso real: `vigia-liberacao.yml` religado em 12/12, 1ª volta (run 48931494488) com 6 vermelhos "o editor não abre para a Amanda — O cliente não pertence à carteira desta competência": divina-cantina, fedalto-eletro-comercial, juliane-nerone, otica-hauer e zeiss 2026-12; fedalto-eletro-comercial 2027-01. A checagem prévia do mesmo dia já não lista esses clientes (carteira de dezembro e janeiro). Chris confirmou: saíram.
Causa-raiz: o vigia escolhe os meses pelos pedidos/ajustes em aberto, sem olhar a carteira. Cliente que saiu fica com pendências antigas abertas, o servidor recusa o editor por regra correta, e o vigia fica vermelho para sempre (estado sem saída no vigia, não no site).

Árvore: `.github/scripts/vigia-liberacao.mjs` é chamado só pelo `vigia-liberacao.yml` e pela J93. Não é lido pelo site, Functions ou rules.
Mudança: antes de abrir o editor, o vigia confere a carteira canônica do mês (`carteiraCanonicaI164`, a mesma do servidor e da checagem prévia). Fora da carteira → amarelo "cliente fora da carteira deste mês (saiu): pendência antiga não bloqueia", no padrão do CP240b (mês passado).
O que NÃO muda: site, Functions, rules, dados; pendências antigas dos ex-clientes continuam abertas e listadas (fechá-las é escrita em produção: só com ok do Chris).

Prova: J93 + dependências 64/64 (caso novo 3c: saída em dezembro → amarelo). Contraprova: o vigia do `main` com o mesmo teste → 3c vermelho "o editor não abre para a Amanda" (63/64), igual à produção.
Risco residual: um cliente ativo com saída registrada por engano também ficaria amarelo; a checagem prévia (mesma carteira) já o mostraria ausente.
