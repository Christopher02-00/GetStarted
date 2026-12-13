# CP311 — O ensaio espera a primeira carga das Functions no Windows

Pedido original (Chris, 12/12): "Ok, não para então"; conversa principal local no PC, com o portão rodando no Windows.
Unidade: 1 de 1 · Tipo: erro (só ferramenta de teste)

## Caso real
12/12, primeira execução do dia: "Functions não carregaram". Log do emulador: "User code failed to load. Cannot determine backend specification. Timeout after 10000". Nas execuções seguintes, com o disco quente, carrega.

## Causa-raiz
O firebase-tools espera 10 s para ler as definições das Functions. No Windows, com disco frio, a leitura dos módulos passa disso. O ensaio não definia `FUNCTIONS_DISCOVERY_TIMEOUT`.

## Mudança
`ensaio/lib/emulador.mjs`: `FUNCTIONS_DISCOVERY_TIMEOUT=90` (segundos) no ambiente dos emuladores. Se já houver um valor definido, ele prevalece.

## O que NÃO muda
Site, rules, Functions e jornadas. Em máquina rápida o tempo é o mesmo: a espera é um limite, não uma pausa.

## Prova
Contraprova com a espera de 1 s: "Functions não carregaram". Com o padrão novo, sem variável definida: J01 verde.
