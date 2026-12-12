# CP309 — Saída das empresas do grupo: a cobrança agrupada conta uma vez só

Pedido original (Chris, 12/12): "apareceu o conjunto das 6 empresas da holding … são vários de 750 mais o de 4.500, que acabou aumentando o valor do faturamento de dezembro … corrija isso já para dezembro em diante, tomando como base que eles já saíram".
Unidade: 1 de 1 · Tipo: erro (só tela e cálculo do Financeiro)

## Caso real (tela no ar, conta do Chris, só leitura, 12/12)
- Dezembro: cobrança do pagador (R$ 4.500, paga) e mais 5 mensalidades de R$ 750 das empresas cobertas, todas com `ultimaCompetenciaDoContrato` e `saidaFinanceiraId`, marcadas como pagas no mesmo dia. Sobram R$ 3.750 no previsto, no quitado e no caixa.
- Janeiro: nenhuma empresa do grupo soma, mas o card diz "Conta não fecha" e há 6 avisos vermelhos de um grupo que acabou.

## Causa-raiz
Registrar a saída cria (ou marca) a mensalidade do último mês de cada cliente. O escritor não conhece a cobrança agrupada, e as rules só deixam o Chris ler esse grupo (a Amanda também registra saída). `projetarObrigacoes` só trata a empresa como coberta quando ela não tem documento próprio.

## Árvore
```
RAIZ: pagamentos_mensais de empresa coberta, nascido da saída → projetarFinanceiroCompetencia (financeiro-core.mjs)
├─ ESCRITORES : registro de saída (escritorio.html), "Recebi"/Cortesia (financeiro-ui-v104)
├─ LEITORES   : Mensalidades, Financeiro (previsto, quitado, caixa), Régua, Contratos: todos pela mesma projeção
├─ PAPÉIS     : só o Chris
├─ RULES/FUNCTIONS/DADOS : não mudam
├─ LEGADO     : novembro (isento) já era coberto; grupo antes do `desde` não muda
└─ EFEITO     : some a soma repetida; o card do grupo explica o que ficou fora
```

## Mudança
- `financeiro-core.mjs`: `separarMensalidadesRepetidasDoGrupo` tira das contas o documento que nasceu da saída de uma empresa coberta, só quando o pagador tem cobrança no mês. Vale para previsto, quitado, aberto, caixa e Régua.
- Grupo em que o pagador e todas as empresas já saíram não aparece nem gera aviso.
- `financeiro-ui-v104.mjs`: o card diz quantas mensalidades ficaram fora e o valor.

## O que NÃO muda
Nenhum registro é escrito ou alterado: pago continua imutável. Pagamento próprio que não nasceu da saída continua contando. Empresa que sai com o grupo ainda ativo segue com aviso (J46). Contratos, rules, Functions e Portal iguais.

## Prova
J165 pelo clique, como Chris. `main`: 6.750 em vez de 4.500 no previsto, no quitado e no caixa, e aviso do grupo no mês seguinte. Com a mudança: verde, com J10, J29, J44, J46 e J73.

CI (1ª volta): 1 caso vermelho na bateria de celular, J146 caso 11 (Capacidade), sem relação com esta mudança e verde no #306. O clique à força do teste se perdeu e o erro era engolido; o teste passou a usar o clique normal e a esperar o ciclo novo. A cobrança do caso é a mesma.

## Risco residual
O registro da empresa coberta continua "pago" no histórico dela. A divergência entre dois registros de saída do pagador (`SAIDA_DUPLICADA_DIVERGENTE`) já existia, não muda valores e depende de decisão do Chris.
