// J160 — CP301 (05/12/2026, enxugar firestore.rules, parte 6). "Cliente aprovou" grava pelo servidor, com a mesma lógica:
//  1. Amanda marca que o cliente aprovou (função da tela): nasce a postagem determinística aguardando legenda e o vídeo fica aprovado.
//  2. Repetir a confirmação não cria outra postagem (mesma postagem, nada regride).
//  3. Cliente de entrega direta: aprovar finaliza o vídeo, sem postagem.
//  4. Quem não confirma (Helo) é recusado; "aprovação automática" num cliente manual também; nada muda.
import { PROJETO } from '../lib/emulador.mjs';
import { entrarComo } from '../lib/navegador.mjs';
export const id = 'J160';
export const nome = 'Cliente aprovou grava pelo servidor (postagem nasce, entrega direta finaliza, recusas)';
const EMAILS = { Amanda: 'amandachamorrosm@gmail.com', Helo: 'heloisaksc@gmail.com', Chris: 'christopherveloso0@gmail.com' };
const DIRETO = 'j160direto';
const esperar = async (fn, ms = 20000) => { const f = Date.now() + ms; while (Date.now() < f) { const r = await fn(); if (r) return r; await new Promise(r => setTimeout(r, 800)); } return null; };

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const p = amb.portas, t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const agora = new Date().toISOString(), contas = {}, graves = [], ids = [];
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
      body: JSON.stringify({ data: { acao: 'video_cliente_aprovou_cp301', ...dados, uidEsperado: c.uid, atorRealEsperado: pessoa, papelOperado: pessoa, sessao: 'ensaio_j160_' + pessoa } }) });
    const j = await r.json(); if (j.error) return { erro: String(j.error.message || JSON.stringify(j.error)).slice(0, 200) };
    return j.result;
  }
  const video = async (k, cliente) => {
    const vid = 'j160-' + k; ids.push(vid);
    await seed.set('videos_producao', vid, { cliente, clienteNome: cliente === 'mochi' ? 'Mochi' : 'Cliente J160', titulo: 'Vídeo J160 ' + k, status: 'aguardando_cliente', clienteAprovou: false, aprovadoPor: 'Chris', aprovadoInternoEm: agora,
      linkFinalizado: 'https://drive.google.com/file/d/EnsaioJ160' + k + '/view', calendarItemId: null, calendarItemIdx: null, calendarClienteSlug: null, calendarCompetencia: null, vinculoSessao: 'declarado_em_campo',
      excluido: false, data: agora.slice(0, 10), criadoEm: agora, editorAtribuido: 'Helo' });
    return vid;
  };
  try {
    await seed.set('clientes_config', DIRETO, { tipoEntrega: 'entrega_direta', modoAprovacaoCliente: 'manual', excluido: false });
    const vUi = await video('ui', 'mochi'), vDir = await video('direto', DIRETO), vRec = await video('recusa', 'mochi');
    await amb.aguardarFunctionsOciosas?.();

    { const { page, erros, fechar } = await nav.novaPagina();
      try {
        page.on('dialog', d => d.accept());
        await entrarComo(page, amb.url(), 'Amanda'); await page.waitForTimeout(2500);
        await page.evaluate(id => window.marcarClienteAprovouVideo(id), vUi);
        const v1 = await esperar(async () => { const x = await seed.get('videos_producao', vUi); return x?.status === 'aprovado' ? x : null; });
        const p1 = v1 ? await seed.get('postagens', v1.postagemId) : null;
        fim('1 Amanda marca que o cliente aprovou: nasce a postagem e o vídeo fica aprovado', v1?.clienteAprovouPor === 'Amanda' && v1.postagemId === 'video_' + vUi && p1?.status === 'aguardando_legenda' && p1.videoId === vUi,
          v1 ? `vídeo ${v1.status} por ${v1.clienteAprovouPor} · postagem ${p1?.status || 'ausente'}` : 'a aprovação NÃO foi gravada');
      } catch (e) { fim('1 Amanda marca que o cliente aprovou: nasce a postagem e o vídeo fica aprovado', false, String(e).replace(/\s+/g, ' ').slice(0, 260)); }
      finally { graves.push(...erros.filter(erroGrave)); await fechar(); } }

    const r2 = await chamar('Amanda', { videoId: vUi, confirmadoPor: 'Amanda' });
    const p2 = await seed.get('postagens', 'video_' + vUi);
    fim('2 repetir a confirmação não cria outra postagem', r2?.resultado === 'video_' + vUi && !r2.criada && p2?.status === 'aguardando_legenda', `${r2?.erro || r2?.resultado} · postagem ${p2?.status}`);

    const r3 = await chamar('Chris', { videoId: vDir, confirmadoPor: 'Chris' });
    const v3 = await seed.get('videos_producao', vDir), p3 = await seed.get('postagens', 'video_' + vDir);
    fim('3 entrega direta: aprovar finaliza o vídeo, sem postagem', r3?.resultado === 'finalizado' && v3?.status === 'finalizado' && v3.finalizadoVia === 'entrega_direta' && !p3, `${r3?.erro || r3?.resultado} · vídeo ${v3?.status} (${v3?.finalizadoVia}) · postagem ${p3 ? 'criada' : 'nenhuma'}`);

    const r4a = await chamar('Helo', { videoId: vRec, confirmadoPor: 'Helo' });
    const r4b = await chamar('Chris', { videoId: vRec, confirmadoPor: 'sistema (aprovação automática do cliente)' });
    const v4 = await seed.get('videos_producao', vRec), p4 = await seed.get('postagens', 'video_' + vRec);
    fim('4 Helo e a "automática" num cliente manual são recusadas; nada muda', !!r4a?.erro && !!r4b?.erro && v4?.status === 'aguardando_cliente' && !p4, `Helo: ${r4a?.erro || r4a?.resultado} · automática: ${r4b?.erro || r4b?.resultado}`);
    fim('sem erro grave', !graves.length, graves[0] || 'ok');
  } catch (e) { fim('execução', false, String(e).replace(/\s+/g, ' ').slice(0, 300)); }
  finally {
    for (const vid of ids) for (const [col, i] of [['videos_producao', vid], ['postagens', 'video_' + vid]]) { const x = await seed.get(col, i); if (x) { const { id: _i, ...d } = x; await seed.set(col, i, { ...d, excluido: true }); } }
  }
}
