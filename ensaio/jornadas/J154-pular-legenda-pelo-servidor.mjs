// J154 — CP294 (03/12/2026, enxugar firestore.rules, parte 1). "Pular a legenda" grava pelo servidor, pelo clique das mesmas funções
// da tela (pedirPularLegenda / aprovarPularLegenda / recusarPularLegenda):
//  1. Chris pede pular a legenda → nasce a demanda "Decisão sua" para a Amanda e a postagem guarda o pedido.
//  2. Amanda aprova → postagem vai para "aguardando agendamento" com a legenda "definida fora do site"; demanda concluída.
//  3. Pedido em outra postagem; Amanda recusa → postagem continua aguardando legenda, sem o pedido; demanda concluída "Recusado".
//  4. Repetir a aprovação não muda nada (idempotente) e a Cecília não consegue aprovar.
import { entrarComo, foto } from '../lib/navegador.mjs';
export const id = 'J154';
export const nome = 'Pular a legenda (pedir, aprovar, recusar) grava pelo servidor, igual à tela de antes';
const esperar = async (fn, ms = 20000) => { const f = Date.now() + ms; while (Date.now() < f) { const r = await fn(); if (r) return r; await new Promise(r => setTimeout(r, 800)); } return null; };

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const agora = new Date().toISOString();
  for (const k of ['a', 'b']) {
    await seed.set('videos_producao', `j154-video-${k}`, { cliente: 'mochi', clienteNome: 'Mochi', titulo: `Vídeo J154 ${k}`, status: 'aprovado', clienteAprovou: true, postagemId: `j154-post-${k}`, excluido: false, data: agora.slice(0, 10), criadoEm: agora });
    await seed.set('postagens', `j154-post-${k}`, { videoId: `j154-video-${k}`, cliente: 'mochi', clienteNome: 'Mochi', titulo: `Vídeo J154 ${k}`, status: 'aguardando_legenda', legenda: '', excluido: false, criadoEm: agora });
  }
  await amb.aguardarFunctionsOciosas?.();
  const graves = [];
  const comoPessoa = async (pessoa, fn) => {
    const { page, erros, fechar } = await nav.novaPagina();
    try { page.on('dialog', d => d.accept()); await entrarComo(page, amb.url(), pessoa); await page.waitForTimeout(2500); return await fn(page); }
    finally { graves.push(...erros.filter(erroGrave)); await fechar(); }
  };
  try {
    await comoPessoa('Chris', p => p.evaluate(async () => { await window.pedirPularLegenda('j154-post-a'); await window.pedirPularLegenda('j154-post-b'); }));
    const dA = await esperar(async () => (await seed.get('demandas', 'pular_legenda_j154-post-a')) || null);
    const pA = await seed.get('postagens', 'j154-post-a');
    fim('1 Chris pede: demanda "Decisão sua" para a Amanda e o pedido fica na postagem', dA?.status === 'pendente' && dA.destinatario === 'Amanda' && dA.tipoEspecial === 'pular_legenda' && !!pA?.pedidoPularLegendaEm,
      `demanda ${dA ? dA.status + ' → ' + dA.destinatario : 'NÃO criada'} · pedido na postagem ${pA?.pedidoPularLegendaEm ? 'sim' : 'NÃO'}`);
    await comoPessoa('Amanda', p => p.evaluate(async () => { await window.aprovarPularLegenda('pular_legenda_j154-post-a', 'j154-post-a'); await window.recusarPularLegenda('pular_legenda_j154-post-b', 'j154-post-b'); }));
    const pA2 = await esperar(async () => { const x = await seed.get('postagens', 'j154-post-a'); return x?.status === 'aguardando_agendamento' ? x : null; });
    const dA2 = await seed.get('demandas', 'pular_legenda_j154-post-a');
    fim('2 Amanda aprova: postagem aguardando agendamento com a legenda "definida fora do site"; demanda concluída',
      pA2 && /definida fora do site/.test(pA2.legenda || '') && pA2.legendaOrigem === 'pulo_aprovado_amanda_v118' && pA2.pedidoPularLegendaEm === '' && dA2?.status === 'aprovada' && dA2.concluidoPor === 'Amanda',
      `postagem ${pA2?.status || 'NÃO mudou'} · legenda "${String(pA2?.legenda || '').slice(0, 40)}" · demanda ${dA2?.status} por ${dA2?.concluidoPor}`);
    const pB = await seed.get('postagens', 'j154-post-b'), dB = await seed.get('demandas', 'pular_legenda_j154-post-b');
    fim('3 Amanda recusa: postagem segue aguardando legenda, sem o pedido; demanda "Recusado"', pB?.status === 'aguardando_legenda' && pB.pedidoPularLegendaEm === '' && dB?.status === 'aprovada' && /^Recusado/.test(dB.notaConclusao || ''),
      `postagem ${pB?.status} · pedido ${pB?.pedidoPularLegendaEm === '' ? 'limpo' : 'AINDA'} · demanda ${dB?.status} "${String(dB?.notaConclusao || '').slice(0, 30)}"`);
    const rep = await comoPessoa('Amanda', p => p.evaluate(async () => { await window.aprovarPularLegenda('pular_legenda_j154-post-a', 'j154-post-a'); return [...document.querySelectorAll('.toast,#toast')].map(t => t.innerText).join(' | '); }));
    const cec = await comoPessoa('Cecília', p => p.evaluate(async () => { await window.aprovarPularLegenda('pular_legenda_j154-post-b', 'j154-post-b'); return [...document.querySelectorAll('.toast,#toast')].map(t => t.innerText).join(' | '); }));
    const pA3 = await seed.get('postagens', 'j154-post-a'), pB3 = await seed.get('postagens', 'j154-post-b');
    fim('4 repetir a aprovação não muda nada; a Cecília não aprova', /já estava confirmada/.test(rep) && pA3?.status === 'aguardando_agendamento' && pB3?.status === 'aguardando_legenda' && /Somente Amanda/.test(cec),
      `repetir: ${rep.slice(0, 80) || '—'} · Cecília: ${cec.slice(0, 80) || '—'}`);
    fim('sem erro grave', !graves.length, graves[0] || 'ok');
  } catch (e) { fim('execução', false, String(e).replace(/\s+/g, ' ').slice(0, 300)); }
}
