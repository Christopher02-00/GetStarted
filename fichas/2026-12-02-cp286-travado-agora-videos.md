# CP286 — "Travado agora" passa a contar o vídeo atrasado do editor

Pedido original (Amanda, 02/12): "O sistema não está contabilizando na área de parado agora os vídeos em atraso do João, aonde onde cobra o time."
Unidade: U1 de 1 · Tipo: erro

## Caso real (no ar, leitura, 02/12)
- João Victor tinha 4 vídeos com o prazo de edição vencido (Fedalto "Dezembro chegou", Vitalle "Bruxismo", Vitalle "Mau hálito", Ótica Hauer "Usando meu óculos").
- No "🔴 Travado agora — por pessoa" (Gerência → Agora) só entrava 1: o único com `nivelEscalonamento: 1`.
- O Camargo's "Design de sobrancelha" (aviso de 30/11) já foi entregue (está com o cliente) e o aviso fechou sozinho.

## Causa-raiz
O LZ5c (26/11) definiu uma regra só para "vídeo atrasado", `videoEstaAtrasado` (prazo gravado pela Amanda, sem editor ausente). Três pontos não migraram e ainda liam a marca `nivelEscalonamento ≥ 1`:
1. a faixa por pessoa do Travado agora;
2. a contagem "são vídeos" do Resumo do dia;
3. a mensagem "📲 Cobrar".
Essa marca só nasce quando a automação do navegador passa. Ela também fica em vídeos já entregues, que eram cobrados como "em atraso".

## Árvore
- RAIZ: `renderAgora` (bloco 2), `htmlResumoDoDia` (nVideos), `cobrarPessoaWhats`.
- ESCRITORES de `prazoEntrega`: Amanda (distribuição/prazo). Nada de escrita muda.
- LEITORES: Agora (Chris, Amanda); Resumo do dia; Quem cobrar hoje (já usava `videoEstaAtrasado`).
- RULES / Functions / automações: n.a. (só leitura na tela).
- Efeito colateral:
  - o vídeo entregue com marca antiga sai da cobrança;
  - o vídeo com aviso "⚠️ Vídeo atrasado" aberto aparece uma vez só (pelo aviso);
  - o bloco Risco (nível ≥ 2) não muda.

## Mudança
`escritorio.html`: os 3 pontos passam a usar `videoEstaAtrasado`. O item do vídeo leva:
- cliente;
- "Vídeo atrasado há N dia(s) — prazo de edição dd/mm".

A cobrança leva os dias de atraso.

## Prova
J148, no Chris e na Amanda:
- o vídeo vencido aparece, com cliente e dias;
- o vídeo no prazo fica fora;
- o vídeo entregue com marca antiga fica fora;
- a cobrança leva o vídeo.

Resultados: contraprova no código antigo 4/10 vermelho; com a correção, J133 + J148 deram 21/21 verde.

## Ramos
- papéis: Chris ✅, Amanda ✅;
- mensagem com saída ✅ (o botão Cobrar existe);
- outros produtores n.a.

## No ar (02/12)
PR #272, merge d9ac9c2. A faixa do João no Travado agora (perfil do Chris) mostra os 4 vídeos atrasados, com dias de atraso. Antes mostrava 1.
