# CP292 — Financeiro: o grupo do Otávio numa linha só

Pedido (Chris, 03/12): "2 Zeiss e todas as clínicas e óticas aparecendo com valor zerado … o grupo completo de R$ 4.500 … organizar mexendo apenas no financeiro".

## Diagnóstico (só leitura, 03/12)
- `config_financeiro/cobranca_agrupada`: grupo "Empresas do Otávio" (pagador `zeiss`, desde 2026-11) com 4 empresas. A **Clínica Zeiss Araucária** (contrato ativo, R$ 750) estava fora do grupo: era a "segunda Zeiss".
- Mensalidades: as empresas cobertas apareciam soltas na lista do dia, além de aparecerem no card do grupo. Em novembro elas estão "isento · cortesia" e por isso aparecem zeradas.
- Contrato `zeiss`: `valorVigente` 1.700 e `valorProgramado` 4.500 desde 2026-10.
  - O cabeçalho do contrato já mostra o valor do mês (R$ 4.500).
  - Trocar o `valorVigente` sem um `valorInicial` reescreveria agosto e setembro (o valor base vale para os meses anteriores), por isso não foi trocado.

## Feito
1. Dados (ok do Chris 03/12, pelo mesmo `tx.set` de "Salvar grupo"): a Clínica Zeiss Araucária entrou no grupo com R$ 750.
   - Partes: 5 × 750 = 3.750; restante da Zeiss = 750; total 4.500.
   - Revisão 4, com `versaoAnterior` guardada.
2. Tela (`financeiro-ui-v104.mjs`, Mensalidades):
   - as empresas cobertas aparecem só dentro do card "Cobrança agrupada", sem se repetir soltas na lista;
   - a linha do pagador diz "Zeiss · Empresas do Otávio (grupo · N empresas)".
3. Novembro: nada mudou; é histórico pago.

## O que NÃO muda
Calendários, conteúdos, Portal, cadastro das empresas, contratos, pagamentos, Régua e totais (previsto, quitado e em aberto).

## Prova
- J29 (caso novo):
  - main: vermelho;
  - com a mudança: J10, J29, J44 e J46 deram 39/39;
  - celular: J29 e J46 deram 11/11.
