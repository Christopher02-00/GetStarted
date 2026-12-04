// J156 — CP297 (04/12/2026, enxugar firestore.rules, parte 3). Quatro fluxos que gravavam `postagens` direto da tela passam a gravar
// pelo servidor, com as mesmas conferências. Chamadas iguais às da tela (mesmo serviço, mesmos campos):
//  1. Conciliação "cliente virou entrega direta": postagem arquivada sem postagem e vídeo finalizado.
//  2. Conciliação "vídeo de tráfego": postagem cancelada e vídeo finalizado.
//  3. Confirmação de publicação vencida: demanda da Cecília + marca na postagem, juntas; repetir não duplica.
//  4. "Não precisa agendar" (Cecília): postagem cancelada_manual com o motivo; vídeo finalizado.
//  5. Quem não tem o papel é recusado e nada muda.
import { PROJETO } from '../lib/emulador.mjs';
export const id = 'J156';
export const nome = 'Conciliações, confirmação de publicação e "não precisa agendar" gravam pelo servidor';
const EMAILS = { Chris: 'christopherveloso0@gmail.com', Amanda: 'amandachamorrosm@gmail.com', 'Cecília': 'vitoriaboaron215@gmail.com' };
const DIRETO = 'j156direto';

export async function executar({ amb, seed, registrar }) {
  const p = amb.portas, t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const agora = new Date().toISOString();
  const contas = {}, demandasCriadas = [];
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
      body: JSON.stringify({ data: { acao, ...dados, uidEsperado: c.uid, atorRealEsperado: pessoa, papelOperado: pessoa, sessao: 'ensaio_j156_' + pessoa } }) });
    const j = await r.json(); if (j.error) return { erro: String(j.error.message || JSON.stringify(j.error)).slice(0, 200) };
    return j.result;
  }
  const par = async (k, cliente, statusPost, extraPost = {}, titulo = `Vídeo J156 ${k}`) => {
    await seed.set('videos_producao', `j156-video-${k}`, { cliente, clienteNome: cliente, titulo, status: 'aprovado', clienteAprovou: true, clienteAprovouEm: agora, clienteAprovouPor: 'Amanda', postagemId: `j156-post-${k}`, excluido: false, data: agora.slice(0, 10), criadoEm: agora, editorAtribuido: 'Helo' });
    await seed.set('postagens', `j156-post-${k}`, { videoId: `j156-video-${k}`, cliente, clienteNome: cliente, titulo, status: statusPost, legenda: '', excluido: false, criadoEm: agora, ...extraPost });
  };
  try {
    await seed.set('clientes_config', DIRETO, { tipoEntrega: 'entrega_direta', modoAprovacaoCliente: 'manual', excluido: false });
    await par('direto', DIRETO, 'aguardando_legenda');
    await par('trafego', 'mochi', 'aguardando_agendamento', {}, 'Vídeo de tráfego J156');
    await par('alerta', 'mochi', 'agendado', { legenda: 'Legenda J156.', dataAgendada: '2026-10-05', horaAgendada: '10:00', agendadoEm: '2026-10-01T12:00:00.000Z', agendadoPor: 'Cecília' });
    await par('sem', 'mochi', 'aguardando_agendamento', { legenda: 'Legenda J156.' });
    await par('recusa', 'mochi', 'aguardando_agendamento', { legenda: 'Legenda J156.' }, 'Vídeo de tráfego J156 recusa');
    await amb.aguardarFunctionsOciosas?.();

    const r1 = await chamar('Chris', 'postagem_conciliar_entrega_direta_cp297', { postagemId: 'j156-post-direto' });
    const p1 = await seed.get('postagens', 'j156-post-direto'), v1 = await seed.get('videos_producao', 'j156-video-direto');
    fim('1 entrega direta: postagem arquivada sem postagem e vídeo finalizado', r1?.estado === 'gravado' && p1?.status === 'arquivada_sem_postagem' && v1?.status === 'finalizado' && /entrega_direta/.test(v1?.finalizadoVia || ''),
      `${r1?.estado || r1?.erro} · postagem ${p1?.status} · vídeo ${v1?.status} (${v1?.finalizadoVia})`);

    const r2 = await chamar('Amanda', 'postagem_conciliar_trafego_cp297', { postagemId: 'j156-post-trafego' });
    const p2 = await seed.get('postagens', 'j156-post-trafego'), v2 = await seed.get('videos_producao', 'j156-video-trafego');
    fim('2 vídeo de tráfego: postagem cancelada e vídeo finalizado', r2?.estado === 'gravado' && p2?.status === 'cancelada_video_trafego' && v2?.status === 'finalizado' && /video_trafego/.test(v2?.finalizadoVia || ''),
      `${r2?.estado || r2?.erro} · postagem ${p2?.status} · vídeo ${v2?.status}`);

    const r3 = await chamar('Chris', 'postagem_alerta_publicacao_cp297', { postagemId: 'j156-post-alerta' });
    const p3 = await seed.get('postagens', 'j156-post-alerta'), d3 = r3?.demandaId ? await seed.get('demandas', r3.demandaId) : null;
    if (r3?.demandaId) demandasCriadas.push(r3.demandaId);
    const r3b = await chamar('Chris', 'postagem_alerta_publicacao_cp297', { postagemId: 'j156-post-alerta' });
    fim('3 confirmação de publicação vencida: demanda da Cecília e marca juntas; repetir não duplica',
      r3?.estado === 'gravado' && d3?.destinatario === 'Cecília' && d3?.tipoEspecial === 'confirmacao_publicacao_v135' && d3?.postagemId === 'j156-post-alerta' && /05\/10\/2026/.test(d3?.descricao || '') &&
      typeof p3?.confirmacaoPostagemCriada === 'string' && p3.confirmacaoPostagemCriada === d3?.alertaCicloV135 && r3b?.estado === 'idempotente' && r3b?.demandaId === r3?.demandaId,
      `${r3?.estado || r3?.erro} → ${r3b?.estado || r3b?.erro} · demanda ${d3 ? d3.destinatario + ' ' + d3.tipoEspecial : 'ausente'} · marca ${p3?.confirmacaoPostagemCriada ? 'ok' : 'ausente'}`);

    const r4 = await chamar('Cecília', 'postagem_sem_agendamento_cp297', { postagemId: 'j156-post-sem', motivo: 'Vai só para anúncio (J156).' });
    const p4 = await seed.get('postagens', 'j156-post-sem'), v4 = await seed.get('videos_producao', 'j156-video-sem');
    fim('4 "não precisa agendar": postagem cancelada com o motivo e vídeo finalizado', r4?.estado === 'gravado' && p4?.status === 'cancelada_manual' && p4?.canceladaPor === 'Cecília' && /J156/.test(p4?.notaCorrecao || '') && v4?.status === 'finalizado' && v4?.finalizadoVia === 'marcado_manual_sem_agendamento',
      `${r4?.estado || r4?.erro} · postagem ${p4?.status} por ${p4?.canceladaPor} · vídeo ${v4?.status}`);

    const r5a = await chamar('Cecília', 'postagem_conciliar_trafego_cp297', { postagemId: 'j156-post-recusa' });
    const r5b = await chamar('Amanda', 'postagem_sem_agendamento_cp297', { postagemId: 'j156-post-recusa', motivo: 'x' });
    const p5 = await seed.get('postagens', 'j156-post-recusa'), v5 = await seed.get('videos_producao', 'j156-video-recusa');
    fim('5 sem o papel certo: recusado e nada muda', !!r5a?.erro && !!r5b?.erro && p5?.status === 'aguardando_agendamento' && v5?.status === 'aprovado',
      `Cecília: ${r5a?.erro || r5a?.estado} · Amanda: ${r5b?.erro || r5b?.estado} · postagem ${p5?.status}`);
  } catch (e) { fim('execução', false, String(e).replace(/\s+/g, ' ').slice(0, 300)); }
  finally {
    // Arquiva o que esta jornada criou: a postagem agendada e vencida apareceria primeiro na fila da Cecília de outras jornadas (J25).
    for (const k of ['direto', 'trafego', 'alerta', 'sem', 'recusa']) {
      const ps = await seed.get('postagens', `j156-post-${k}`); if (ps) { const { id: _p, ...d } = ps; await seed.set('postagens', `j156-post-${k}`, { ...d, excluido: true }); }
      const vs = await seed.get('videos_producao', `j156-video-${k}`); if (vs) { const { id: _v, ...d } = vs; await seed.set('videos_producao', `j156-video-${k}`, { ...d, excluido: true }); }
    }
    for (const dm of demandasCriadas) { const x = await seed.get('demandas', dm); if (x) { const { id: _d, ...d } = x; await seed.set('demandas', dm, { ...d, excluido: true, status: 'cancelada_automaticamente' }); } }
  }
}
