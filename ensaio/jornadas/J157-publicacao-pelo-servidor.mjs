// J157 — CP298 (05/12/2026, enxugar firestore.rules, parte 4). Dois fluxos que gravavam `postagens` direto da tela passam a gravar pelo
// servidor, com as mesmas conferências:
//  1. Amanda declara um vídeo "fora do calendário" pela função da tela: nasce a postagem determinística aguardando legenda e o vídeo
//     fica aprovado apontando para ela.
//  2. A Cecília não pode declarar conteúdo fora do calendário (nada muda).
//  3. Confirmação de publicação (caminho usado com a programação nova desligada): Cecília confirma com a prova; postagem publicada e
//     demanda encerrada com o recibo; repetir não refaz nada.
//  4. A Amanda não pode confirmar a publicação (nada muda).
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RAIZ, PROJETO } from '../lib/emulador.mjs';
import { entrarComo } from '../lib/navegador.mjs';
export const id = 'J157';
export const nome = 'Fora do calendário e confirmação de publicação gravam pelo servidor';
const EMAILS = { Chris: 'christopherveloso0@gmail.com', Amanda: 'amandachamorrosm@gmail.com', 'Cecília': 'vitoriaboaron215@gmail.com' };
const esperar = async (fn, ms = 20000) => { const f = Date.now() + ms; while (Date.now() < f) { const r = await fn(); if (r) return r; await new Promise(r => setTimeout(r, 800)); } return null; };

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const p = amb.portas, t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const { identidadePostagemR5Cp298 } = await import(pathToFileURL(path.join(RAIZ, 'functions-get/postagens-publicacao-cp298.mjs')).href);
  const { cicloFonteAlertaCanonicoV135 } = await import(pathToFileURL(path.join(RAIZ, 'functions-get/lib/guardas-agendamento-cp101-i165.mjs')).href);
  const agora = new Date().toISOString();
  const contas = {}, graves = [], criados = { videos_producao: [], postagens: [], demandas: [] };
  async function entrar(pessoa) {
    if (contas[pessoa]) return contas[pessoa];
    const email = EMAILS[pessoa], token = JSON.stringify({ sub: 'ensaio-' + email.replace(/[^a-z0-9]/gi, '-'), email, email_verified: true, name: pessoa });
    const r = await fetch(`http://127.0.0.1:${p.auth}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=fake-api-key`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postBody: 'id_token=' + encodeURIComponent(token) + '&providerId=google.com', requestUri: 'http://localhost', returnSecureToken: true }) });
    const j = await r.json(); if (!j.idToken) throw new Error('login ' + pessoa + ': ' + JSON.stringify(j).slice(0, 200));
    return contas[pessoa] = { idToken: j.idToken, uid: j.localId };
  }
  async function chamar(pessoa, acao, dados = {}) {
    const c = await entrar(pessoa);
    const r = await fetch(`http://127.0.0.1:${p.functions}/${PROJETO}/southamerica-east1/programacaoIndependenteGetI165`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.idToken },
      body: JSON.stringify({ data: { acao, ...dados, uidEsperado: c.uid, atorRealEsperado: pessoa, papelOperado: pessoa, sessao: 'ensaio_j157_' + pessoa } }) });
    const j = await r.json(); if (j.error) return { erro: String(j.error.message || JSON.stringify(j.error)).slice(0, 200) };
    return j.result;
  }
  const comoPessoa = async (pessoa, fn) => {
    const { page, erros, fechar } = await nav.novaPagina();
    try { page.on('dialog', d => d.accept()); await entrarComo(page, amb.url(), pessoa); await page.waitForTimeout(2500); return await fn(page); }
    finally { graves.push(...erros.filter(erroGrave)); await fechar(); }
  };
  const videoFora = k => ({ cliente: 'mochi', clienteNome: 'Mochi', titulo: `Vídeo J157 ${k}`, status: 'aguardando_cliente', clienteAprovou: false, excluido: false, data: agora.slice(0, 10), criadoEm: agora,
    editorAtribuido: 'Helo', linkFinalizado: 'https://drive.google.com/file/d/j157/view', calendarClienteSlug: 'mochi', calendarItemId: `calitem_j157_${k}_sem_pauta`, calendarCompetencia: '2028-05' });
  try {
    for (const k of ['fora', 'cec']) { await seed.set('videos_producao', `j157-video-${k}`, videoFora(k)); criados.videos_producao.push(`j157-video-${k}`); }
    const post = { cliente: 'mochi', clienteNome: 'Mochi', titulo: 'Conteúdo J157 publicado', status: 'agendado', origemManual: true, vinculoSessao: 'declarado_em_campo', legenda: 'Legenda J157.',
      dataAgendada: '2026-10-07', horaAgendada: '11:00', agendadoEm: '2026-10-02T12:00:00.000Z', agendadoPor: 'Cecília', excluido: false, criadoEm: agora };
    await seed.set('postagens', 'j157-post-publi', post); criados.postagens.push('j157-post-publi', 'video_j157-video-fora', 'video_j157-video-cec');
    await amb.aguardarFunctionsOciosas?.();

    const r1 = await comoPessoa('Amanda', pg => pg.evaluate(async () => { try { return await window.liberarVideoForaCalendarioV138('j157-video-fora', { confirmacaoExplicita: true }); } catch (e) { return { erro: String(e?.message || e) }; } }));
    const p1 = await esperar(() => seed.get('postagens', 'video_j157-video-fora')), v1 = await seed.get('videos_producao', 'j157-video-fora');
    fim('1 Amanda declara fora do calendário: postagem aguardando legenda e vídeo aprovado apontando para ela',
      r1?.ok === true && p1?.status === 'aguardando_legenda' && p1.origemForaCalendario === true && p1.videoId === 'j157-video-fora' && p1.foraCalendarioConfirmadoPapel === 'Amanda' &&
      v1?.status === 'aprovado' && v1.postagemId === 'video_j157-video-fora' && v1.foraCalendarioConfirmadoV138 === true && v1.calendarItemId === null,
      `${r1?.erro || 'ok'} · postagem ${p1?.status || 'ausente'} · vídeo ${v1?.status} → ${v1?.postagemId}`);

    const r2 = await chamar('Cecília', 'postagem_fora_calendario_cp298', { videoId: 'j157-video-cec' });
    const p2 = await seed.get('postagens', 'video_j157-video-cec'), v2 = await seed.get('videos_producao', 'j157-video-cec');
    fim('2 a Cecília não declara fora do calendário', !!r2?.erro && !p2 && v2?.status === 'aguardando_cliente', `${r2?.erro || r2?.postagemId} · postagem ${p2 ? 'criada' : 'nenhuma'}`);

    const alerta = await chamar('Chris', 'postagem_alerta_publicacao_cp297', { postagemId: 'j157-post-publi' });
    if (alerta?.demandaId) { criados.demandas.push(alerta.demandaId); const { id: _d, ...dm } = (await seed.get('demandas', alerta.demandaId)) || {}; await seed.set('demandas', alerta.demandaId, { ...dm, provaTexto: 'Publicado no Instagram (J157).' }); }
    const pAntes = await seed.get('postagens', 'j157-post-publi'), dAntes = await seed.get('demandas', alerta?.demandaId || 'x');
    const base = { postagemId: 'j157-post-publi', demandaId: alerta?.demandaId || '', decisao: 'confirmar', identidadePostagem: identidadePostagemR5Cp298(pAntes), ciclo: cicloFonteAlertaCanonicoV135('postagem', pAntes),
      alertaCicloV135Esperado: dAntes?.alertaCicloV135 || '', provaTextoEsperada: dAntes?.provaTexto || '', provaImagemEsperada: dAntes?.provaImagemUrl || '' };
    const r4 = await chamar('Amanda', 'postagem_confirmacao_publicacao_cp298', base);
    const p4 = await seed.get('postagens', 'j157-post-publi');
    fim('4 a Amanda não confirma a publicação', !!r4?.erro && p4?.status === 'agendado', `${r4?.erro || 'gravou'} · postagem ${p4?.status}`);

    const r3 = await chamar('Cecília', 'postagem_confirmacao_publicacao_cp298', base);
    const p3 = await seed.get('postagens', 'j157-post-publi'), d3 = await seed.get('demandas', alerta?.demandaId || 'x');
    const r3b = await chamar('Cecília', 'postagem_confirmacao_publicacao_cp298', base);
    fim('3 Cecília confirma a publicação: postagem publicada, demanda encerrada com o recibo; repetir não refaz',
      r3?.ok === true && p3?.status === 'postado' && p3.postadoPor === 'Cecília' && d3?.status === 'aprovada' && d3.resolucaoPublicacaoR5?.acao === 'confirmar' && /J157/.test(d3.provaTexto || '') && r3b?.idempotente === true,
      `${r3?.erro || 'ok'} → ${r3b?.erro || (r3b?.idempotente ? 'idempotente' : 'repetiu')} · postagem ${p3?.status} · demanda ${d3?.status}`);
    fim('sem erro grave', !graves.length, graves[0] || 'ok');
  } catch (e) { fim('execução', false, String(e).replace(/\s+/g, ' ').slice(0, 300)); }
  finally {
    // Arquiva o que esta jornada criou, para não aparecer nas filas de outras jornadas.
    for (const [col, ids] of Object.entries(criados)) for (const i of ids) { const x = await seed.get(col, i); if (x) { const { id: _i, ...d } = x; await seed.set(col, i, { ...d, excluido: true }); } }
  }
}
