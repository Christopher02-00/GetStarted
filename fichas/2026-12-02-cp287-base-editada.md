# CP287 — Base editada

Pedido (Chris, 02/12): "muitos vídeos são editados aqui e eles ainda precisam continuar sendo editados depois pelo editor, com efeito sonoro, música… o editor precisa subir esse vídeo que não foi ele que editou lá no site… eu e a Amanda precisamos ter um controle refinadíssimo… impossível de ter perdas… sem dificultar nada."
Unidade: U1 de 1 · Tipo: novo · Proposta aprovada pelo Chris (02/12, "Sim pode seguir", incluindo a regra nova do banco).

## Como era
- O vídeo editado fora do editor não tinha lugar no site.
- Só o editor do vídeo (ou o Chris) envia o link final.
- Ninguém sabia se a base tinha chegado ao editor.

## Mudança
- **Coleção nova `bases_edicao_cp287/{id do vídeo}`.**
  - A base fica presa ao card do vídeo que já existe. Troca de editor ou volta para correção não a perdem.
  - Só Chris e Amanda registram ou trocam a base. A anterior vai para `anteriores`, e o histórico só cresce.
  - O editor do vídeo marca "Peguei a base" uma vez por versão.
  - Ninguém apaga (rules).
- **Ficha do vídeo (`abrirVideoDeAtraso`):** "🧩 Registrar base editada", com o link e o que falta (efeitos sonoros, música, cor, outro).
- **Meus Vídeos (editor):** aviso "Base pronta — finalize: …", com o link e o botão "✅ Peguei a base".
- **Envio e reenvio:** o link da base é recusado como final. O envio marca "peguei" se faltar.
- **Gerência → Vídeos (Chris e Amanda):** painel "🧩 Bases editadas" por editor, em 3 linhas:
  - não pegou (vermelho depois de 4 horas);
  - finalizando;
  - final enviado.
- **Raio-X:** 3 regras novas.
  - B1: base que o editor não pegou há 1 dia ou mais (amarelo).
  - B2: vídeo com a base no lugar do final (vermelho).
  - B3: base de vídeo apagado (amarelo).

## Árvore
- Escritores: Chris e Amanda (base), editor do vídeo (pegou).
- Leitores: ficha do vídeo, Meus Vídeos, Gerência → Vídeos, Raio-X.
- Rules: bloco novo `match/bases_edicao_cp287`, sem mexer no `videos_producao`.
- Functions: n.a.
- Legado: vídeos sem base seguem iguais.
- Efeito colateral: nenhum contador muda.

## Prova
- J149, nova:
  - contraprova no main: vermelho;
  - com a mudança: 14/14 verde.
- J01, J04, J118, J133, J148 e J149: 54/54 verde.
- J149 e J04 `--movel`: 22/22 verde.

## Ramos
- Papéis: Chris ✅, Amanda ✅, João ✅, Helo ✅.
- Mensagem com saída ✅: o editor finaliza e cola o final.
- Outros produtores: n.a.
