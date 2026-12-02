// J148 — CP286 (02/12/2026, pedido da Amanda): "O sistema não está contabilizando na área de parado agora os vídeos em atraso do João".
// O bloco "🔴 Travado agora — por pessoa" (Gerência → Agora) só contava o vídeo com a marca nivelEscalonamento ≥ 1, que nasce quando a
// automação do navegador passa. No ar (02/12) o João tinha 4 vídeos com o prazo de edição vencido e só 1 aparecia.
// Esperado, no perfil do Chris e no da Amanda:
//  1. o vídeo com prazo vencido (sem marca de escalonamento) aparece na faixa do João, com cliente e há quantos dias está atrasado;
//  2. o vídeo ainda no prazo não aparece;
//  3. o vídeo já entregue (com o cliente) com marca antiga de escalonamento não aparece;
//  4. "📲 Cobrar João Victor" leva o vídeo atrasado na mensagem.
import { entrarComo, foto, entrarGerencia } from '../lib/navegador.mjs';
export const id = 'J148';
export const nome = 'Travado agora conta o vídeo atrasado pelo prazo gravado (sem depender da marca de escalonamento), no Chris e na Amanda';

const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }); };
const base = { cliente: 'stokki', clienteNome: 'Stokki', editorAtribuido: 'João Victor', editorAtribuidoPor: 'Amanda', data: dia(-6), criadoEm: new Date().toISOString(), excluido: false };
const VIDEOS = {
  'j148-atrasado': { ...base, titulo: 'J148 sobrancelha atrasada', status: 'aguardando_edicao', prazoEntrega: dia(-3), nivelEscalonamento: 0 },
  'j148-no-prazo': { ...base, titulo: 'J148 dentro do prazo', status: 'aguardando_edicao', prazoEntrega: dia(3), nivelEscalonamento: 0 },
  'j148-entregue': { ...base, titulo: 'J148 já entregue', status: 'aguardando_cliente', prazoEntrega: dia(-5), nivelEscalonamento: 1 },
};

export async function executar({ amb, seed, nav, registrar }) {
  const t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  for (const [vid, v] of Object.entries(VIDEOS)) await seed.set('videos_producao', vid, v);
  try {
    for (const pessoa of ['Chris', 'Amanda']) {
      const { page, fechar } = await nav.novaPagina();
      try {
        page.on('dialog', d => d.accept());
        await entrarComo(page, amb.url(), pessoa); await page.waitForTimeout(3000); await entrarGerencia(page);
        await page.evaluate(() => setGerenciaSub('agora', document.querySelector('.subtab[data-sub="agora"]')));
        await page.waitForFunction(() => /Travado agora/.test(document.getElementById('gerenciaAgora')?.textContent || ''), null, { timeout: 60000 })
          .catch(async e => { await foto(page, `J148-sem-agora-${pessoa}`); throw new Error('Agora não abriu: ' + (await page.evaluate(() => (document.getElementById('gerenciaAgora')?.textContent || 'sem contêiner').slice(0, 200)))); });
        await page.waitForTimeout(2500);
        const r = await page.evaluate(() => {
          const faixa = [...document.querySelectorAll('#gerenciaAgora .faixaDem')].find(f => /João Victor/.test(f.querySelector('.faixaHead')?.textContent || ''));
          return { t: faixa ? faixa.textContent : '', meta: faixa?.querySelector('[data-video-travado-cp286]')?.textContent || '' };
        });
        await foto(page, `J148-agora-${pessoa}`);
        fim(`1 ${pessoa}: o vídeo com prazo vencido aparece na faixa do João, com cliente e dias de atraso`,
          /Stokki — J148 sobrancelha atrasada/.test(r.t) && /atrasado há 3 dia\(s\)/.test(r.meta), r.meta || (r.t ? r.t.slice(0, 160) : 'João não aparece no Travado agora'));
        fim(`2 ${pessoa}: o vídeo dentro do prazo não aparece`, !/J148 dentro do prazo/.test(r.t), r.t.slice(0, 160));
        fim(`3 ${pessoa}: o vídeo já entregue (marca antiga de escalonamento) não aparece`, !/J148 já entregue/.test(r.t), r.t.slice(0, 160));
        const msg = await page.evaluate(async () => {
          let txt = ''; try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async x => { txt = x; } } }); } catch (e) {}
          await cobrarPessoaWhats('João Victor'); return txt;
        });
        fim(`4 ${pessoa}: a cobrança do João leva o vídeo atrasado`, /J148 sobrancelha atrasada — 3 dia\(s\) de atraso/.test(msg) && !/J148 já entregue/.test(msg),
          msg.split('\n').filter(l => /J148/.test(l)).join(' | ') || 'mensagem sem o vídeo');
      } finally { await fechar(); }
    }
  } catch (e) {
    fim('execução', false, String(e).replace(/\s+/g, ' ').slice(0, 300));
  } finally {
    for (const vid of Object.keys(VIDEOS)) await seed.set('videos_producao', vid, { ...VIDEOS[vid], excluido: true });
  }
}
