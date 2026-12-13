// J159 — CP300 (05/12/2026, enxugar firestore.rules, parte 5b). A conferência de legendas grava `postagens` pelo servidor:
//  1. Chris liga, pela fila, um vídeo sem lugar a um conteúdo do calendário: a postagem guarda a referência do item.
//  2. Amanda revisa a legenda de uma postagem já na fila da Cecília: o texto muda, a etapa e a data ficam iguais.
//  3. Quem não legenda (Helo) é recusado e nada muda.
// Mochi, mês 2028-07 (só desta jornada).
import { PROJETO } from '../lib/emulador.mjs';
import { entrarComo, foto } from '../lib/navegador.mjs';
import { mesEnsaio } from '../lib/meses.mjs';
export const id = 'J159';
export const nome = 'Ligar ao calendário e revisar legenda pela conferência gravam pelo servidor';
const MES = mesEnsaio(19), ITEM = 'calitem_j159';
const EMAILS = { Helo: 'heloisaksc@gmail.com' };
const esperar = async (fn, ms = 25000) => { const f = Date.now() + ms; while (Date.now() < f) { const r = await fn(); if (r) return r; await new Promise(r => setTimeout(r, 1000)); } return null; };

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const p = amb.portas, t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const graves = [], ids = [];
  const cal = await seed.get('calendarios', 'mochi');
  const itens = [...(cal?.items || [])].filter(i => i?.itemId !== ITEM);
  itens.push({ itemId: ITEM, mes: MES, day: 14, name: 'Mochi — Sobremesa de inverno (J159)', desc: 'Roteiro J159', legenda: 'Legenda planejada J159', fmt: 'Reel', excluido: false });
  const { id: _x, ...semId } = cal || {}; await seed.set('calendarios', 'mochi', { cliente: 'mochi', client: 'Mochi', ...semId, items: itens });
  const par = async (k, post) => {
    const vid = 'j159-' + k, pid = 'video_' + vid, link = 'https://drive.google.com/file/d/EnsaioJ159' + k + '/view'; ids.push(vid);
    await seed.set('videos_producao', vid, { cliente: 'mochi', clienteNome: 'Mochi', titulo: 'Mochi — Vídeo J159 ' + k, status: 'aprovado', clienteAprovou: true, clienteAprovouPor: 'Amanda', aprovadoPor: 'Chris', linkFinalizado: link,
      calendarItemId: null, calendarItemIdx: null, calendarClienteSlug: null, calendarCompetencia: null, vinculoSessao: 'declarado_em_campo', postagemId: pid, excluido: false, criadoEm: new Date(), editorAtribuido: 'Helo' });
    await seed.set('postagens', pid, { videoId: vid, cliente: 'mochi', clienteNome: 'Mochi', titulo: 'Mochi — Vídeo J159 ' + k, linkVideo: link, calendarItemId: null, calendarItemIdx: null, calendarClienteSlug: null,
      calendarCompetencia: null, vinculoSessao: 'declarado_em_campo', demandaLegendaCriada: true, excluido: false, criadoEm: new Date(), ...post });
    return pid;
  };
  try {
    const pLiga = await par('liga', { legenda: '', status: 'aguardando_legenda' });
    const legendaAntiga = 'Mochi de inverno chegou: quentinho por dentro e geladinho por fora. Vem provar hoje (J159).';
    const pRevisa = await par('revisa', { legenda: legendaAntiga, status: 'aguardando_agendamento', legendaPor: 'Amanda', legendaEm: new Date().toISOString() });
    const pHelo = await par('helo', { legenda: legendaAntiga, status: 'aguardando_agendamento', legendaPor: 'Amanda', legendaEm: new Date().toISOString() });
    await amb.aguardarFunctionsOciosas?.();

    { const { page, erros, fechar } = await nav.novaPagina();
      try {
        page.on('dialog', d => d.accept());
        await entrarComo(page, amb.url(), 'Chris'); await page.waitForTimeout(2500);
        await page.evaluate(() => irPara('postagens', document.getElementById('navPostagens')));
        await page.evaluate(() => setPostagensSub('legenda', null)); await page.waitForTimeout(1500);
        await page.evaluate(() => mudarEtapaLegendasI66('videos'));
        const card = page.locator(`[data-legenda-post-i66="${pLiga}"]`); await card.waitFor({ timeout: 20000 }); await page.waitForTimeout(2000);
        await card.locator('[data-vincular-calendario-cp207]').click();
        await page.locator('#i78Mes').waitFor({ timeout: 15000 }); await page.selectOption('#i78Mes', MES);
        await page.selectOption('#i78Item', JSON.stringify(['mochi', MES, ITEM]));
        await page.locator('button[data-salvar]').click();
        const p1 = await esperar(async () => { const x = await seed.get('postagens', pLiga); return x?.referenciaLegendaI78?.itemId === ITEM ? x : null; });
        await foto(page, 'J159-liga');
        fim('1 ligar ao calendário pela fila: a postagem guarda a referência do item', p1?.referenciaLegendaI78?.competencia === MES && p1.referenciaLegendaI78.confirmadoPor === 'Chris' && p1.status === 'aguardando_legenda',
          p1 ? `referência ${p1.referenciaLegendaI78.itemId} ${p1.referenciaLegendaI78.competencia} por ${p1.referenciaLegendaI78.confirmadoPor}` : 'a referência NÃO foi gravada');
      } catch (e) { await foto(page, 'J159-liga-falha'); fim('1 ligar ao calendário pela fila: a postagem guarda a referência do item', false, String(e).replace(/\s+/g, ' ').slice(0, 260)); }
      finally { graves.push(...erros.filter(erroGrave)); await fechar(); } }

    const novaLegenda = 'Mochi de inverno: recheio quentinho e casquinha gelada. Corre que é só esta semana (J159 revisada).';
    let avisosDiag = '';
    { const { page, erros, fechar } = await nav.novaPagina();
      try {
        page.on('dialog', d => d.accept());
        await entrarComo(page, amb.url(), 'Amanda'); await page.waitForTimeout(2500);
        await page.evaluate(id => window.abrirReferenciaLegendaI78(id), pRevisa);
        const dlg = page.locator('dialog[open]').last();
        await dlg.locator('[data-revisar]').first().waitFor({ timeout: 20000 }); await page.waitForTimeout(2500); await dlg.locator('[data-revisar]').first().click();
        await dlg.locator('#i79-legenda').waitFor({ timeout: 15000 }); await page.waitForTimeout(1500);
        await dlg.locator('#i79-legenda').fill(novaLegenda); await page.waitForTimeout(800);
        const valorAntes = await dlg.locator('#i79-legenda').inputValue().catch(() => '?');
        await page.evaluate(() => { window.__avisosJ159 = []; const el = document.querySelector('#conferenciaLegendaI78 [data-aviso]'); new MutationObserver(() => window.__avisosJ159.push(el.textContent)).observe(el, { childList: true, characterData: true, subtree: true }); });
        const diagBotoes = await page.evaluate(() => { const bs = [...document.querySelectorAll('[data-reparar-i79]')]; return bs.map(b => (b.closest('dialog')?.id || 'fora') + (b.disabled ? ':desab' : ':hab') + (b.closest('dialog')?.open ? ':aberto' : '')).join(',') + ' | dialogs abertos: ' + [...document.querySelectorAll('dialog[open]')].map(d => d.id || d.className).join(','); });
        await page.evaluate(() => document.querySelector('#conferenciaLegendaI78 [data-reparar-i79]').click());
        await page.waitForTimeout(5000);
        avisosDiag = diagBotoes;
        const avisos = await page.evaluate(() => window.__avisosJ159 || []);
        const p2 = await esperar(async () => { const x = await seed.get('postagens', pRevisa); return x?.legenda === novaLegenda ? x : null; });
        await foto(page, 'J159-revisa');
        const avisoTela = p2 ? '' : ` · ${avisosDiag} · campo: ${valorAntes === novaLegenda ? 'preenchido' : 'NÃO preenchido'} · avisos: ${avisos.join(' → ').slice(0, 600)}`;
        fim('2 Amanda revisa a legenda: o texto muda, a etapa fica igual', p2?.status === 'aguardando_agendamento' && p2.legendaPor === 'Amanda' && !!p2.reparoLegendaOperacaoI79,
          p2 ? `postagem ${p2.status} · legenda revisada por ${p2.legendaPor}` : 'a legenda NÃO foi revisada' + avisoTela);
      } catch (e) { await foto(page, 'J159-revisa-falha'); fim('2 Amanda revisa a legenda: o texto muda, a etapa fica igual', false, String(e).replace(/\s+/g, ' ').slice(0, 260)); }
      finally { graves.push(...erros.filter(erroGrave)); await fechar(); } }

    const email = EMAILS.Helo, token = JSON.stringify({ sub: 'ensaio-' + email.replace(/[^a-z0-9]/gi, '-'), email, email_verified: true, name: 'Helo' });
    const login = await (await fetch(`http://127.0.0.1:${p.auth}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=fake-api-key`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postBody: 'id_token=' + encodeURIComponent(token) + '&providerId=google.com', requestUri: 'http://localhost', returnSecureToken: true }) })).json();
    const r3 = await (await fetch(`http://127.0.0.1:${p.functions}/${PROJETO}/southamerica-east1/programacaoIndependenteGetI165`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + login.idToken },
      body: JSON.stringify({ data: { acao: 'postagem_reparo_legenda_cp300', postagemId: pHelo, operacaoId: 'ensaio-j159-helo-01', assinaturaInicial: 'x', textos: { legenda: novaLegenda }, uidEsperado: login.localId, atorRealEsperado: 'Helo', papelOperado: 'Helo', sessao: 'ensaio_j159_Helo' } }) })).json();
    const p3 = await seed.get('postagens', pHelo);
    fim('3 Helo não corrige legenda (recusado) e nada muda', !!r3?.error && p3?.legenda === legendaAntiga, `${r3?.error?.message || 'gravou'} · legenda ${p3?.legenda === legendaAntiga ? 'igual' : 'MUDOU'}`);
    fim('sem erro grave', !graves.length, graves[0] || 'ok');
  } catch (e) { fim('execução', false, String(e).replace(/\s+/g, ' ').slice(0, 300)); }
  finally {
    for (const vid of ids) for (const [col, i] of [['videos_producao', vid], ['postagens', 'video_' + vid]]) { const x = await seed.get(col, i); if (x) { const { id: _i, ...d } = x; await seed.set(col, i, { ...d, excluido: true }); } }
  }
}
