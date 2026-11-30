// J142 — C4 custo (29/11/2026): cada mudança em `postagens` (listener da gestão e fila da Cecília) reenviava TODAS as postagens
// agendadas para `projetar_dispensas_retroativas_i118` (2–14 leituras por postagem no servidor).
// Esperado: a resposta de cada postagem é reaproveitada enquanto ela não muda e por até 10 min; só vão ao servidor as novas,
// as alteradas e as vencidas; outro perfil não aproveita a resposta de quem estava antes; o resultado entregue à tela é o mesmo.
// Prova sem servidor: módulo real no navegador, servidor falso que registra os ids perguntados.
export const id = 'J142';
export const nome = 'Cobranças antigas: o servidor só é perguntado sobre as postagens que mudaram';

export async function executar({ amb, nav, erroGrave, registrar }) {
  const t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok, ms: Date.now() - t0, detalhe });
  const base = amb.url().split('?')[0].replace(/[^/]*$/, '');
  const { page, erros, fechar } = await nav.novaPagina();
  try {
    await page.goto(base + 'index.html', { waitUntil: 'domcontentloaded' });
    const r = await page.evaluate(async base => {
      const mod = await import(base + 'gs-regularizacao-retroativa-i118.mjs?j142=' + Date.now());
      let agora = 1_000_000, ctx = { uid: 'u-chris', papel: 'Chris', atorReal: 'Chris', sessao: 's1' }; const pedidos = [];
      const ui = mod.criarUiRegularizacaoRetroativaI118({ document, contexto: () => ctx, storage: { getItem: () => null, setItem() {} }, agora: () => agora,
        chamar: async (acao, d) => { pedidos.push([...d.ids].sort().join(',')); return { schema: 1, projecoes: d.ids.map(id => ({ postagemId: id, assinaturaFonte: 'x', redes: [] })), erros: [], nenhumaEscrita: true }; } });
      const post = (id, extra = {}) => ({ id, cliente: 'j142', titulo: 'Post ' + id, status: 'agendado', dataAgendada: '2026-12-10', horaAgendada: '10:00', ...extra });
      let posts = [post('a'), post('b'), post('c'), post('d', { status: 'postado' })];
      const out = {};
      const p1 = await ui.projetar(posts); out.primeira = pedidos.slice(); out.mesmaQuantidade = p1.length === posts.length;
      pedidos.length = 0; await ui.projetar(posts.map(p => ({ ...p }))); out.repetida = pedidos.slice();
      pedidos.length = 0; posts = posts.map(p => p.id === 'b' ? { ...p, legenda: 'nova legenda' } : p); await ui.projetar(posts); out.alterada = pedidos.slice();
      pedidos.length = 0; posts = [...posts, post('e')]; await ui.projetar(posts); out.nova = pedidos.slice();
      pedidos.length = 0; agora += 11 * 60000; await ui.projetar(posts); out.vencida = pedidos.slice();
      pedidos.length = 0; ctx = { uid: 'u-cec', papel: 'Cecília', atorReal: 'Cecília', sessao: 's2' }; await ui.projetar(posts); out.outroPerfil = pedidos.slice();
      return out;
    }, base);
    fim('1 Primeira leitura: pergunta só as agendadas (a, b, c), de uma vez', JSON.stringify(r.primeira) === JSON.stringify(['a,b,c']) && r.mesmaQuantidade, `pedidos: ${JSON.stringify(r.primeira)}`);
    fim('2 Mesma lista de novo: nenhuma pergunta ao servidor', r.repetida.length === 0, `pedidos: ${JSON.stringify(r.repetida)}`);
    fim('3 Uma postagem mudou: pergunta só ela', JSON.stringify(r.alterada) === JSON.stringify(['b']), `pedidos: ${JSON.stringify(r.alterada)}`);
    fim('4 Postagem nova: pergunta só ela', JSON.stringify(r.nova) === JSON.stringify(['e']), `pedidos: ${JSON.stringify(r.nova)}`);
    fim('5 Depois de 10 min tudo é conferido de novo', JSON.stringify(r.vencida) === JSON.stringify(['a,b,c,e']), `pedidos: ${JSON.stringify(r.vencida)}`);
    const graves = erros.filter(erroGrave);
    fim('6 Outro perfil não aproveita a resposta do anterior', JSON.stringify(r.outroPerfil) === JSON.stringify(['a,b,c,e']) && !graves.length, `pedidos: ${JSON.stringify(r.outroPerfil)}${graves.length ? ' · erro: ' + graves[0] : ''}`);
  } catch (e) { fim('Cobranças antigas', false, String(e).replace(/\s+/g, ' ').slice(0, 220)); } finally { await fechar(); }
}
