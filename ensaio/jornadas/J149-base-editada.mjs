// J149 — CP287 (02/12/2026, Chris): "Base editada". Vídeos com a base montada fora do editor (aqui no Mac); o editor do vídeo finaliza
// (efeitos sonoros, música, cor) e sobe o final. Controle para Chris e Amanda, sem perder nenhum. Esperado:
//  1. Amanda abre o vídeo do João e registra a base (link + o que falta) → documento bases_edicao_cp287/<id do vídeo>, versão 1;
//  2. João vê no card do vídeo (Meus Vídeos) "Base pronta — finalize: efeitos sonoros, música" e marca "Peguei a base";
//  3. João tenta enviar o link da BASE como final → recusado, o vídeo continua com ele;
//  4. João envia o final de verdade → esperando aprovação;
//  5. Chris (Gerência → Vídeos) vê o painel: João com o vídeo em "Final enviado"; Helo com o dela em "ainda não pegou";
//  6. Chris troca a base da Helo → versão 2, a anterior no histórico, "pegou" volta a zero; Helo vê a versão nova;
//  7. Helo não consegue marcar "peguei" na base do vídeo do João (rules) e ninguém apaga uma base;
//  8. o Raio-X acusa um vídeo que ficou com o link da base no lugar do final (I2) e não acusa o do João, que seguiu o caminho.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { RAIZ, PROJETO } from '../lib/emulador.mjs';
import { entrarComo, foto, entrarGerencia } from '../lib/navegador.mjs';
export const id = 'J149';
export const nome = 'Base editada: Amanda registra, editor pega e finaliza, base não passa como final, controle no painel, rules seguram';

const COL = 'bases_edicao_cp287';
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }); };
const base = { cliente: 'stokki', clienteNome: 'Stokki', status: 'aguardando_edicao', data: dia(-2), prazoEntrega: dia(2), criadoEm: new Date().toISOString(), excluido: false, nivelEscalonamento: 0 };
const VJ = 'j149-joao', VH = 'j149-helo';
const LINK_BASE = 'https://drive.google.com/file/d/ensaio-j149-base/view', LINK_FINAL = 'https://drive.google.com/file/d/ensaio-j149-final/view';

function linhasRegra() {
  const L = fs.readFileSync(path.join(RAIZ, 'firestore.rules'), 'utf8').split('\n');
  const a = L.findIndex(l => l.startsWith('match/bases_edicao_cp287/')); if (a < 0) return null;
  let b = a + 1; while (b < L.length && !L[b].startsWith('match/')) b++;
  return [a + 1, b];
}

export async function executar({ amb, seed, nav, erroGrave, registrar, esperarNegacao }) {
  const t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  // o apagar negado não deixa linha no log do emulador: o caso 7a prova pelo resultado (permission-denied + base intacta)
  const faixa = linhasRegra(); if (faixa) { esperarNegacao(id, 'update', faixa, 2); }
  await seed.set('videos_producao', VJ, { ...base, titulo: 'Stokki — J149 base do João', editorAtribuido: 'João Victor' });
  await seed.set('videos_producao', VH, { ...base, titulo: 'Stokki — J149 base da Helo', editorAtribuido: 'Helo' });
  const graves = [];
  const como = async (pessoa, fn) => {
    const aba = await nav.novaPagina(); aba.page.on('dialog', d => d.accept());
    try { await entrarComo(aba.page, amb.url(), pessoa); await aba.page.waitForTimeout(3000); return await fn(aba.page); }
    finally { graves.push(...aba.erros.filter(erroGrave)); await aba.fechar(); }
  };
  const registrarBase = async (page, vid, link, falta) => {
    await page.evaluate(v => abrirVideoDeAtraso(v), vid);
    await page.waitForSelector('[data-base287-registrar]', { timeout: 30000 });
    await page.fill('[data-base287-link]', link);
    for (const k of falta) await page.check(`[data-base287-falta="${k}"]`);
    await page.click('[data-base287-registrar]');
    await page.waitForFunction(v => /versão/.test(document.querySelector('[data-base287] label')?.textContent || ''), vid, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(1500);
  };
  const abrirMeusVideos = async page => {
    await page.evaluate(async () => { irPara('videos', document.getElementById('navVideos')); setVideosSub('meus', null); await renderMeusVideos(); });
    await page.waitForSelector('[data-base287-editor]', { timeout: 30000 }).catch(() => {});
  };
  try {
    // 1 — Amanda registra a base do vídeo do João
    await como('Amanda', async page => { await registrarBase(page, VJ, LINK_BASE, ['efeitos', 'musica']); await foto(page, 'J149-amanda-registra'); });
    let b = await seed.get(COL, VJ);
    fim('1 Amanda registra a base no card do vídeo do João (versão 1)', b && b.versao === 1 && b.link === LINK_BASE && b.registradoPor === 'Amanda' && b.falta.join() === 'efeitos,musica',
      b ? `v${b.versao} · ${b.registradoPor} · falta ${b.falta}` : 'sem documento');

    // 2, 3, 4 — João
    await como('João Victor', async page => {
      await abrirMeusVideos(page);
      const t = await page.evaluate(v => document.querySelector(`[data-base287-editor="${v}"]`)?.innerText || '', VJ);
      await page.click(`[data-base287-editor="${VJ}"] [data-base287-pegar]`).catch(() => {});
      await page.waitForTimeout(2500);
      b = await seed.get(COL, VJ);
      fim('2 João vê "Base pronta — finalize: efeitos sonoros, música" e marca "Peguei a base"', /Base pronta — finalize: efeitos sonoros, música/.test(t) && b?.pegouPor === 'João Victor' && !!b?.pegouEm,
        `${t.replace(/\s+/g, ' ').slice(0, 120)} · pegouPor ${b?.pegouPor || '—'}`);
      await abrirMeusVideos(page);
      await page.fill(`#link_${VJ}`, LINK_BASE + '?usp=sharing');
      await page.evaluate(v => enviarVideoParaAprovacao(v), VJ);
      await page.waitForTimeout(2000);
      const toast3 = await page.evaluate(() => [...document.querySelectorAll('.toast, #toast, [class*=toast]')].map(x => x.textContent).join(' | ').slice(0, 200));
      let v = await seed.get('videos_producao', VJ);
      fim('3 o link da base não passa como vídeo final (continua com o João, aviso da base)', v.status === 'aguardando_edicao' && !v.linkFinalizado && /link da base editada/.test(toast3), `status ${v.status} · ${toast3}`);
      await page.fill(`#link_${VJ}`, LINK_FINAL);
      await page.evaluate(v => enviarVideoParaAprovacao(v), VJ);
      await page.waitForTimeout(2500);
      const toast4 = await page.evaluate(() => [...document.querySelectorAll('.toast, #toast, [class*=toast]')].map(x => x.textContent).join(' | ').slice(0, 200));
      v = await seed.get('videos_producao', VJ);
      fim('4 o final de verdade vai para aprovação', v.status === 'aguardando_aprovacao' && v.linkFinalizado === LINK_FINAL, `status ${v.status} · ${toast4}`);
      // 7a — rules: João não troca a base nem a apaga (só a gestão registra); a tentativa é negada
      const r = await page.evaluate(async c => {
        const A = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'); const F = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');
        const db = F.getFirestore(A.getApps()[0]); const out = [];
        try { await F.updateDoc(F.doc(db, c, 'j149-joao'), { link: 'https://drive.google.com/x' }); out.push('trocou'); } catch (e) { out.push(e.code); }
        try { await F.deleteDoc(F.doc(db, c, 'j149-joao')); out.push('apagou'); } catch (e) { out.push(e.code); }
        return out;
      }, COL);
      b = await seed.get(COL, VJ);
      fim('7a editor não troca nem apaga a base (rules)', r.every(x => x === 'permission-denied') && b?.link === LINK_BASE, r.join(', '));
    });

    // 5, 6 — Chris
    await como('Chris', async page => {
      await registrarBase(page, VH, 'https://drive.google.com/file/d/ensaio-j149-helo1/view', ['cor']);
      await entrarGerencia(page);
      await page.evaluate(() => setGerenciaSub('videosHub', document.querySelector('.subtab[data-sub="videosHub"]')));
      await page.waitForSelector('[data-bases287-painel]', { timeout: 60000 });
      const p = await page.evaluate(() => {
        const g = n => document.querySelector(`[data-base287-editor-grupo="${n}"]`)?.innerText || '';
        return { joao: g('João Victor'), helo: g('Helo') };
      });
      await foto(page, 'J149-painel-chris');
      fim('5 painel: João em "Final enviado", Helo em "ainda não pegou"', /Final enviado[\s\S]*J149 base do João/.test(p.joao) && /ainda não pegou[\s\S]*J149 base da Helo/.test(p.helo),
        `João: ${p.joao.replace(/\s+/g, ' ').slice(0, 90)} | Helo: ${p.helo.replace(/\s+/g, ' ').slice(0, 90)}`);
      await page.evaluate(() => { try { fecharModal(); } catch (e) {} });
      await registrarBase(page, VH, 'https://drive.google.com/file/d/ensaio-j149-helo2/view', []);
      const h = await seed.get(COL, VH);
      fim('6 Chris troca a base da Helo: versão 2, a anterior no histórico', h?.versao === 2 && h.anteriores?.length === 1 && /j149-helo1/.test(h.anteriores[0].link) && /j149-helo2/.test(h.link) && !h.pegouEm,
        `v${h?.versao} · anteriores ${h?.anteriores?.length}`);
    });

    // 6b, 7b — Helo
    await como('Helo', async page => {
      await abrirMeusVideos(page);
      const t = await page.evaluate(v => document.querySelector(`[data-base287-editor="${v}"]`)?.innerText || '', VH);
      fim('6b Helo vê a versão nova da base (versão 2, falta cor)', /finalize: cor/.test(t) && /versão 2/.test(t), t.replace(/\s+/g, ' ').slice(0, 140));
      const r = await page.evaluate(async c => {
        const A = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'); const F = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');
        const db = F.getFirestore(A.getApps()[0]);
        try { await F.updateDoc(F.doc(db, c, 'j149-joao'), { pegouPor: 'Helo', pegouEmail: 'heloisaksc@gmail.com', pegouEm: F.serverTimestamp() }); return 'gravou'; } catch (e) { return e.code; }
      }, COL);
      fim('7b Helo não marca "peguei" na base do vídeo do João (rules)', r === 'permission-denied', r);
    });
    // 8 — Raio-X: um vídeo antigo com o link da base no lugar do final é acusado (I2); o do João não
    await seed.set('videos_producao', 'j149-errado', { ...base, titulo: 'Stokki — J149 base como final', editorAtribuido: 'Helo', status: 'aguardando_cliente', linkFinalizado: 'https://drive.google.com/file/d/ensaio-j149-errado/view?usp=sharing' });
    await seed.set(COL, 'j149-errado', { videoId: 'j149-errado', schema: 1, link: 'https://drive.google.com/file/d/ensaio-j149-errado/view', falta: ['musica'], faltaOutro: '', versao: 1,
      registradoPor: 'Chris', registradoPorEmail: 'christopherveloso0@gmail.com', registradoEm: new Date().toISOString(), anteriores: [] });
    process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:' + amb.portas.firestore;
    const req = createRequire(path.join(RAIZ, 'functions-get/package.json'));
    const { initializeApp, getApps } = req('firebase-admin/app'), { getFirestore } = req('firebase-admin/firestore');
    const app = getApps().find(a => a.name === 'ensaio-j149') || initializeApp({ projectId: PROJETO }, 'ensaio-j149');
    const rx = await import(pathToFileURL(path.join(RAIZ, '.github/scripts/raio-x-operacao.mjs')).href);
    const out = rx.raioXOperacao(await rx.lerDadosRaioX(getFirestore(app)), new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }));
    const b2 = out.filter(o => o.regra.startsWith('I2')).map(o => o.ref);
    fim('8 Raio-X acusa a base no lugar do final (I2) e não acusa o vídeo do João', b2.includes('j149-errado') && !b2.includes(VJ), `I2: ${b2.join(', ') || 'nenhum'}`);
    fim('sem erro grave nas telas', !graves.length, graves.slice(0, 3).join(' | ') || 'nenhum');
  } catch (e) {
    fim('execução', false, String(e).replace(/\s+/g, ' ').slice(0, 300));
  } finally {
    for (const v of [VJ, VH, 'j149-errado']) { const a = await seed.get('videos_producao', v); if (a) await seed.set('videos_producao', v, { ...a, excluido: true }); }
  }
}
