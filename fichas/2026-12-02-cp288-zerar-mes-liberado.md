# CP288 — Zerar um mês liberado pelas retiradas aprovadas

Pedido original (Chris, 02/12): "Vamos zerar o calendário deles e fazer de novo […] mexer no código mudar a regra e deixar zerar calendários e pronto".
Unidade: 1 de 1 · Tipo: ajuste (regra do servidor)

## Sintoma
- Zeiss 2026-12 liberado com 4 conteúdos (dias 1, 5, 8 e 10).
- As 4 retiradas estavam aprovadas.
- A liberação era recusada com "O mês está sem conteúdos.".
- A Zeiss também não aceita conteúdo novo (4 empresas: `empresasCp101`), então não havia saída pela tela.
- Reproduzido no ar (perfil Amanda operado pelo Chris) e no emulador (J150).

## Causa
Em `functions-get/editorial-calendarios-i172.mjs`, três pontos exigiam pelo menos um conteúdo ativo no mês:
1. a publicação: `retrato.items.length>0`;
2. o recibo da publicação: `revisaoI148` do mês virtual;
3. a leitura do mês legado: "A continuidade não cria calendário ou conteúdos ausentes".

## Mudança (só `editorial-calendarios-i172.mjs`, 4 condições)
O mês pode ficar vazio somente quando os conteúdos saíram por retirada aprovada (`retiradaCp219`):
- publicar aceita o retrato vazio se a publicação contém retirada aprovada;
- o recibo compara com o editorial vazio;
- a leitura e a revisão atual aceitam um mês cujos conteúdos foram todos retirados.

## O que NÃO muda
- Mês vazio por qualquer outro caminho continua recusado.
- Ninguém apaga nada: os retirados ficam `excluido` com o texto intacto.
- A Zeiss continua sem "conteúdo novo" (4 empresas). Para a Amanda montar dezembro de novo na Zeiss, isso é outra unidade.

## Prova
- J150 (nova):
  - main: vermelho ("O mês está sem conteúdos.");
  - com a mudança: 5/5 verde.
  - Cobre: zerar, o cliente sem conteúdos do mês, o editor abre para Chris e Amanda, o conteúdo novo entra depois, e a Amanda não cria conteúdo interno.
- Vizinhas J06, J55, J56, J60, J60b, J60c, J60d, J60h, J62, J84, J143 e J150: 83/83 verde.

## Ramos
- Papéis: Chris ✅, Amanda ✅, cliente (cópia) ✅.
- Mensagem com saída ✅.
- Outros produtores: n.a.

## Publicação
Functions (`publicar-functions.yml`, modo publicar), com ok nominal do Chris (02/12: "mexer no código mudar a regra e deixar zerar calendários e pronto").

## Complemento CP288b (02/12, no ar com a Zeiss)
- O que aconteceu: a Zeiss 2026-12 é do processo novo (ciclo `planejamento_social_i155`). A liberação zerou o calendário e o Portal (0 conteúdos), mas a entrega do ciclo ainda exigia pelo menos 1 conteúdo, e a tela ficou em "Aguardando confirmação".
- Mudança: aceitar o mês zerado pelas retiradas também
  - na entrega do ciclo (`gs-planejamento-social-i155.mjs`, servidor e site);
  - na projeção do Portal da preparação (`central-preparacao-r80.mjs`).
- Prova: J06, J55, J56, J49, J49b, J60, J60b, J60c, J60d, J60h, J62, J84, J143, J144 e J150: 87/87.
- A prova de ponta a ponta do processo novo é a própria Zeiss, ao reconfirmar a tentativa guardada depois da publicação. Um cenário de processo novo zerado na bateria pediria um mês próprio criado pela J06; fica registrado como pendência.
