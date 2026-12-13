// J155 — CP296 (04/12/2026, enxugar firestore.rules, parte 2). Três fluxos gravam `postagens` pelo servidor, pelo clique das
// mesmas funções da tela:
//  1. Depois que a Amanda aprova pular a legenda, a postagem entra na fila da Cecília (demandaAgendamentoCriada) — criarDemandaAgendamentoAutomatica.
//  2. Amanda desfaz a confirmação do cliente: postagem pausada (aguardando_reconfirmacao_cliente) e vídeo volta a aguardar o cliente.
//  3. Amanda registra "cliente pediu ajuste depois de aprovado": postagem em correção com o estado anterior guardado; vídeo em correção.
//  4. A Cecília não desfaz nem pede ajuste (nada muda).
import { entrarComo } from '../lib/navegador.mjs';
import { mesEnsaio } from '../lib/meses.mjs';
export const id = 'J155';
export const nome = 'Aprovação: fila de agendamento, desfazer e ajuste pós-aprovado gravam pelo servidor';
const esperar = async (fn, ms = 20000) => { const f = Date.now() + ms; while (Date.now() < f) { const r = await fn(); if (r) return r; await new Promise(r => setTimeout(r, 800)); } return null; };

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const agora = new Date().toISOString();
  const par = async (k, statusPost, extraPost = {}) => {
    await seed.set('videos_producao', `j155-video-${k}`, { cliente: 'mochi', clienteNome: 'Mochi', titulo: `Vídeo J155 ${k}`, status: 'aprovado', clienteAprovou: true, clienteAprovouEm: agora, clienteAprovouPor: 'Amanda', postagemId: `j155-post-${k}`, excluido: false, data: agora.slice(0, 10), criadoEm: agora, editorAtribuido: 'Helo' });
    await seed.set('postagens', `j155-post-${k}`, { videoId: `j155-video-${k}`, cliente: 'mochi', clienteNome: 'Mochi', titulo: `Vídeo J155 ${k}`, status: statusPost, legenda: statusPost === 'aguardando_agendamento' ? 'Legenda J155.' : '', excluido: false, criadoEm: agora, ...extraPost });
  };
  await par('fila', 'aguardando_legenda');
  await par('desfazer', 'aguardando_legenda');
  await par('ajuste', 'aguardando_agendamento', { dataAgendada: mesEnsaio(1) + '-20', horaAgendada: '10:00', agendadoPor: '' });
  await par('cec', 'aguardando_legenda');
  await amb.aguardarFunctionsOciosas?.();
  const graves = [];
  const comoPessoa = async (pessoa, fn) => {
    const { page, erros, fechar } = await nav.novaPagina();
    try { page.on('dialog', d => d.type() === 'prompt' ? d.accept('Trocar a música (J155).') : d.accept()); await entrarComo(page, amb.url(), pessoa); await page.waitForTimeout(2500); return await fn(page); }
    finally { graves.push(...erros.filter(erroGrave)); await fechar(); }
  };
  try {
    await comoPessoa('Chris', p => p.evaluate(async () => { await window.pedirPularLegenda('j155-post-fila'); }));
    await esperar(async () => (await seed.get('demandas', 'pular_legenda_j155-post-fila')) || null);
    await comoPessoa('Amanda', p => p.evaluate(async () => {
      await window.aprovarPularLegenda('pular_legenda_j155-post-fila', 'j155-post-fila');
      await window.desfazerConfirmacaoCliente('j155-video-desfazer');
      await window.clienteQuerAjustePosAprovado('j155-video-ajuste');
    }));
    const pf = await esperar(async () => { const x = await seed.get('postagens', 'j155-post-fila'); return x?.demandaAgendamentoCriada === true ? x : null; });
    fim('1 depois de aprovar pular a legenda, a postagem entra na fila da Cecília', pf?.status === 'aguardando_agendamento' && pf.demandaAgendamentoCriada === true, `postagem ${pf?.status || '?'} · fila ${pf?.demandaAgendamentoCriada ? 'marcada' : 'NÃO marcada'}`);
    const pd = await seed.get('postagens', 'j155-post-desfazer'), vd = await seed.get('videos_producao', 'j155-video-desfazer');
    fim('2 desfazer: postagem pausada e vídeo volta a aguardar o cliente', pd?.status === 'aguardando_reconfirmacao_cliente' && pd.estadoAntesDesfazer === 'aguardando_legenda' && pd.confirmacaoClienteDesfeitaPor === 'Amanda' && vd?.status === 'aguardando_cliente' && vd.clienteAprovou === false,
      `postagem ${pd?.status} (antes ${pd?.estadoAntesDesfazer}) por ${pd?.confirmacaoClienteDesfeitaPor} · vídeo ${vd?.status}`);
    const pa = await seed.get('postagens', 'j155-post-ajuste'), va = await seed.get('videos_producao', 'j155-video-ajuste');
    fim('3 ajuste pós-aprovado: postagem em correção com o estado anterior guardado; vídeo em correção com o motivo',
      pa?.status === 'em_correcao' && pa.estadoAntesCorrecao?.status === 'aguardando_agendamento' && pa.estadoAntesCorrecao?.dataAgendada === mesEnsaio(1) + '-20' && pa.dataAgendada === '' && va?.status === 'correcao' && /Trocar a música/.test(va.correcao || ''),
      `postagem ${pa?.status} (antes ${pa?.estadoAntesCorrecao?.status}, ${pa?.estadoAntesCorrecao?.dataAgendada}) · vídeo ${va?.status} "${String(va?.correcao || '').slice(0, 50)}"`);
    await comoPessoa('Cecília', p => p.evaluate(async () => { try { await window.desfazerConfirmacaoCliente('j155-video-cec'); } catch {} try { await window.clienteQuerAjustePosAprovado('j155-video-cec'); } catch {} }));
    const pc = await seed.get('postagens', 'j155-post-cec'), vc = await seed.get('videos_producao', 'j155-video-cec');
    fim('4 a Cecília não desfaz nem pede ajuste', pc?.status === 'aguardando_legenda' && vc?.status === 'aprovado', `postagem ${pc?.status} · vídeo ${vc?.status}`);
    fim('sem erro grave', !graves.length, graves[0] || 'ok');
  } catch (e) { fim('execução', false, String(e).replace(/\s+/g, ' ').slice(0, 300)); }
}
