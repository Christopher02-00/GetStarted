# CP293 — Capacidade: erro "Não entregou o checklist do dia"

Pedido (Amanda, aprovado pelo Chris, 03/12): incluir "Não entregou o checklist" na lista de erros da aba Capacidade; registrar sozinho se der, senão a Amanda e o Chris marcam à mão; não mudar os erros nem os dados antigos.

## Mudança
- `gs-capacidade-cp279.mjs`: item `er_checklist`, "Não entregou o checklist do dia", 5%, no grupo **Todos** (vale para qualquer pessoa), ao lado de "Faltou sem avisar" e "Não respondeu a equipe no dia".
- `?v=` atualizado em `escritorio.html` e `capacidade.html`.
- As regras já aceitam qualquer item de erro com valor da tabela: nada muda nas regras.

## Automático: não agora
O "Meu Checklist" é marcado item a item (`checklist_execucoes`), sem um "entregar". Detectar "não entregou" exige ler o modelo de cada pessoa, a agenda (dias que não abre) e as ausências, e o lançamento desconta dinheiro do bônus. Por isso ficou manual (Amanda e Chris), como o pedido permite. A detecção automática, com uma sugestão "lançar?" para a gestão confirmar, fica como próxima unidade se o Chris quiser.

## O que NÃO muda
Erros e acertos existentes, valores, lançamentos antigos, regras.

## Prova
- J153 (nova):
  - main: vermelho;
  - com a mudança: J146 e J153 deram 19/19;
  - celular: 5/5.
