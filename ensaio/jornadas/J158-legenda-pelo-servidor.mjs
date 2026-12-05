// J158 — CP299 (05/12/2026, enxugar firestore.rules, parte 5). "Salvar legenda" grava pelo servidor, com as mesmas conferências:
//  1. A Cecília escreve a legenda na fila e salva: a postagem vai para o agendamento com a autoria dela, e o vídeo
//     continua apontando para a postagem.
//  2. Salvar de novo o mesmo texto não regride nem duplica (idempotente).
//  3. Quem não legenda (Helo) é recusado e nada muda.
//  4. Recado no lugar da legenda é recusado pelo servidor e nada muda.
import { PROJETO } from '../lib/emulador.mjs';
import { entrarComo } from '../lib/navegador.mjs';
export const id = 'J158';
export const nome = 'Salvar legenda grava pelo servidor (Cecília salva; Helo e recado são recusados)';
const EMAILS = { 'Cecília': 'vitoriaboaron215@gmail.com', Helo: 'heloisaksc@gmail.com', Chris: 'christopherveloso0@gmail.com' };
const esperar = async (fn, ms = 20000) => { const f = Date.now() + ms; while (Date.now() < f) { const r = await fn(); if (r) return r; await new Promise(r => setTimeout(r, 800)); } return null; };

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const p = amb.portas, t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const agora = new Date().toISOString(), contas = {}, ids = [];
  async function entrar(pessoa) {
    if (contas[pessoa]) return contas[pessoa];
    const email = EMAILS[pessoa], token = JSON.stringify({ sub: 'ensaio-' + email.replace(/[^a-z0-9]/gi, '-'), email, email_verified: true, name: pessoa });
    const r = await fetch(`http://127.0.0.1:${p.auth}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=fake-api-key`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postBody: 'id_token=' + encodeURIComponent(token) + '&providerId=google.com', requestUri: 'http://localhost', returnSecureToken: true }) });
    const j = await r.json(); if (!j.idToken) throw new Error('login ' + pessoa + ': ' + JSON.stringify(j).slice(0, 200));
    return contas[pessoa] = { idToken: j.idToken, uid: j.localId };
  }
  async function chamar(pessoa, dados) {
    const c = await entrar(pessoa);
    const r = await fetch(`http://127.0.0.1:${p.functions}/${PROJETO}/southamerica-east1/programacaoIndependenteGetI165`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.idToken },
      body: JSON.stringify({ data: { acao: 'postagem_salvar_legenda_cp299', referenciaEsperada: 'null', confirmouCanonicaManual: false, escolha: null, ...dados, uidEsperado: c.uid, atorRealEsperado: pessoa, papelOperado: pessoa, sessao: 'ensaio_j158_' + pessoa } }) });
    const j = await r.json(); if (j.error) return { erro: String(j.error.message || JSON.stringify(j.error)).slice(0, 200) };
    return j.result;
  }
  const par = async k => {
    const vid = `j158-${k}`, post = 'video_' + vid; ids.push(vid);
    await seed.set('videos_producao', vid, { cliente: 'mochi', clienteNome: 'Mochi', titulo: 'Mochi — Vídeo J158 ' + k, status: 'aprovado', clienteAprovou: true, clienteAprovouPor: 'Amanda', aprovadoPor: 'Chris',
      linkFinalizado: 'https://drive.google.com/file/d/EnsaioJ158' + k + '/view', postagemId: post, excluido: false, data: agora.slice(0, 10), criadoEm: agora, editorAtribuido: 'Helo' });
    await seed.set('postagens', post, { videoId: vid, cliente: 'mochi', clienteNome: 'Mochi', titulo: 'Mochi — Vídeo J158 ' + k, linkVideo: 'https://drive.google.com/file/d/EnsaioJ158' + k + '/view', legenda: '', status: 'aguardando_legenda',
      calendarItemId: null, calendarItemIdx: null, excluido: false, criadoEm: agora });
    return post;
  };
  const graves = [];
  try {
    const postJulia = await par('cecilia'), postRecusa = await par('recusa');
    await amb.aguardarFunctionsOciosas?.();
    const texto = 'Mochi de morango fresquinho saindo agora. Passa aqui hoje e prova o novo sabor da casa (J158). #mochi';
    const { page, erros, fechar } = await nav.novaPagina();
    try {
      page.on('dialog', d => d.accept());
      await entrarComo(page, amb.url(), 'Cecília'); await page.waitForTimeout(2500);
      await page.evaluate(() => irPara('postagens', document.getElementById('navPostagens')));
      await page.evaluate(() => setPostagensSub('legenda', null)); await page.waitForTimeout(1500);
      await page.evaluate(() => { try { mudarEtapaLegendasI66('videos'); } catch (e) {} });
      await page.waitForSelector(`#legenda_${postJulia}`, { timeout: 20000 });
      await page.fill(`#legenda_${postJulia}`, texto);
      await page.evaluate(id => window.salvarLegenda(id), postJulia);
      const p1 = await esperar(async () => { const x = await seed.get('postagens', postJulia); return x?.status === 'aguardando_agendamento' ? x : null; });
      const v1 = await seed.get('videos_producao', 'j158-cecilia');
      fim('1 Cecília salva a legenda na fila: vai para o agendamento com a autoria dela', p1?.legenda === texto && p1.legendaPor === 'Cecília' && v1?.postagemId === postJulia,
        p1 ? `postagem ${p1.status} · legenda por ${p1.legendaPor}` : 'a legenda NÃO foi salva');
    } finally { graves.push(...erros.filter(erroGrave)); await fechar(); }

    const r2 = await chamar('Cecília', { postagemId: postJulia, videoIdInicial: 'j158-cecilia', legenda: texto });
    const p2 = await seed.get('postagens', postJulia);
    fim('2 salvar de novo o mesmo texto não regride', r2?.estado === 'idempotente' && p2?.status === 'aguardando_agendamento', `${r2?.estado || r2?.erro} · postagem ${p2?.status}`);

    const r3 = await chamar('Helo', { postagemId: postRecusa, videoIdInicial: 'j158-recusa', legenda: texto });
    const r4 = await chamar('Chris', { postagemId: postRecusa, videoIdInicial: 'j158-recusa', legenda: 'ok' });
    const p4 = await seed.get('postagens', postRecusa);
    fim('3 Helo não legenda (recusado)', !!r3?.erro, r3?.erro || r3?.estado);
    fim('4 recado no lugar da legenda é recusado e nada muda', !!r4?.erro && p4?.status === 'aguardando_legenda' && !p4.legenda, `${r4?.erro || r4?.estado} · postagem ${p4?.status}`);
    fim('sem erro grave', !graves.length, graves[0] || 'ok');
  } catch (e) { fim('execução', false, String(e).replace(/\s+/g, ' ').slice(0, 300)); }
  finally {
    for (const vid of ids) for (const [col, i] of [['videos_producao', vid], ['postagens', 'video_' + vid]]) { const x = await seed.get(col, i); if (x) { const { id: _i, ...d } = x; await seed.set(col, i, { ...d, excluido: true }); } }
  }
}
