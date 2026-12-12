# CP310 — A marca da unificação antiga da Zeiss não é uma saída

Pedido original (Chris, 12/12): "Ok, não para então", sobre o aviso vermelho da Zeiss no Financeiro.
Unidade: 1 de 1 · Tipo: erro (só tela)

## Caso real (tela e dado em produção, só leitura, 12/12)
Financeiro: `SAIDA_DUPLICADA_DIVERGENTE` da Zeiss em todo mês, e ela fora da lista de saídas. Em `clientes_encerrados` há a saída real (programada) e `otica-visao-araucaria`, sem data nem competência: "Registro duplicado — unificado em zeens".

## Causa-raiz
`prepararFontes` canoniza o slug antigo para `zeiss` e junta os dois. A Central filtra antes com `fonteFisicaClienteR4` (R4: alias histórico não completa dados da cliente ativa). O conflito apareceu hoje, com o registro da saída real.

## Árvore
```
RAIZ: fontes.saidas em prepararFontes (financeiro-ui-v104.mjs)
├─ ESCRITORES : registro de saída; unificação antiga (aposentada)
├─ LEITORES   : movimentos do mês, conflitos, reparos V105/V106/V109 (outros clientes, sem efeito)
├─ PAPÉIS     : Chris (Financeiro); Amanda (Contratos usa a mesma fonte)
├─ RULES/FUNCTIONS/DADOS : não mudam
└─ EFEITO     : some o aviso falso; a Zeiss entra nas saídas do mês
```

## Mudança
`prepararFontes` usa a mesma regra da Central, recebida por `instalarFinanceiroV104`. A regra só atinge a família Zeiss.

## O que NÃO muda
Nenhum registro é alterado. Saídas reais divergentes de qualquer cliente continuam acusadas. Valores iguais.

## Prova
J166: `main` vermelha (conflito e Zeiss ausente); verde com a mudança, com J10, J29, J46, J73 e J165.

## Correção do teste (12/12, depois do CI)
Na bateria, o J166 caso 1 ficou vermelho (426/427, computador e celular). O produto estava certo: a J16 semeia `enc-j16-zeiss` (saída da Zeiss em 31/01/2026) e não fechava, então a Zeiss tinha mesmo duas saídas diferentes no emulador.
Reproduzido: J166 sozinha verde; J16 + J166 vermelha, com o mesmo texto do CI. Correção na origem: a J16 fecha a própria saída ao terminar (`excluido: true`). O J166 não foi afrouxado.
