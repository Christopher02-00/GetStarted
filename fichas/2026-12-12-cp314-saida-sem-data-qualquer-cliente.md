# CP314 — Marca de arquivo sem data não disputa com a saída verdadeira, em qualquer cliente

Pedido original (Chris, 12/12): "nunca algo localizado, específico, e sim trazendo para todos os clientes"; "pode continuar até finalizar tudo 100%".
Unidade: 1 de 1 · Tipo: erro (a correção CP310 só cobria a família da Zeiss)

## Causa-raiz
`deduplicarSaidas` comparava todo registro de `clientes_encerrados` do cliente. Uma marca de unificação, sem data nenhuma, virava "registro de saída diferente": a saída real sumia do mês e o Financeiro acusava conflito. A CP310 filtrou só a Zeiss (regra R4).

## Árvore
```
RAIZ: clientes_encerrados sem dataSaida, saidaProgramadaPara, ultimaCompetenciaPagamento e competenciaMovimento
├─ ESCRITORES : unificações antigas (o site atual não grava registro assim)
├─ LEITORES   : Central, casta, carteira, saídas programadas, efetivação, relatório mensal e servidor (saidaEfetivaI165) já exigem data, para qualquer cliente
│               diagnóstico de identidade conta como "arquivado" de propósito: impede recadastrar em dobro
│               Financeiro e Contratos (deduplicarSaidas) não exigiam → corrigido aqui
├─ PAPÉIS     : Chris (Financeiro); Amanda (Contratos, mesma conta)
├─ RULES/FUNCTIONS/DADOS : não mudam
└─ EFEITO     : a marca vai para o histórico; a saída aparece no mês
```

## Mudança
`financeiro-core.mjs`: havendo saída datada, o registro sem nenhuma data vai para o histórico. Sozinho, continua como antes. Nenhum nome de cliente na regra.

## O que NÃO muda
Saídas datadas diferentes continuam acusadas; o sistema não escolhe por ninguém. Valores iguais. Nenhum registro é gravado.

## Prova
J167, com clientes sem regra própria: vermelha no `main`, verde com a mudança, com J166, J165 e as vizinhas do Financeiro.

## Regra nº 1
- Catálogo: E05 (correção por nome de cliente), E06 (cliente que saiu), E08 (este erro) e E09 (cadastro repetido)
- Ponta a ponta: os 13 pontos do Escritório que leem `clientes_encerrados`, o Financeiro e o servidor foram conferidos; só o núcleo do Financeiro estava errado
- Todos os clientes: a regra decide pelo dado; em produção, em 12/12, só a Zeiss tinha o conflito
- Não volta: J167 e J166 no portão
- Saída pelo site: automático na leitura; duas saídas reais diferentes ainda dependem de código (lacuna E24)
