// J150 — CP288 (02/12/2026, Chris: "deixar zerar calendários"). Zeiss 2026-12: as retiradas de todos os conteúdos foram aprovadas,
// mas a liberação era recusada ('O mês está sem conteúdos.', editorial-calendarios-i172) e a Zeiss não aceita conteúdo novo (4 empresas).
// Agora o mês liberado pode ficar vazio quando isso vem de retiradas aprovadas (cenário próprio: Hitech, abr/2028 — mês só desta jornada; a J88 usa a Hitech em 2027-09):
//  1. Chris retira os 2 conteúdos, Amanda aprova e libera → mês liberado e VAZIO: os 2 saem do retrato e da cópia do cliente
//     (marcados como retirados, texto intacto); Chris e Amanda continuam abrindo o mês.
//  2. Depois, Chris cria um conteúdo novo, Amanda aprova e libera → o novo entra (o mês vazio não trava).
//  3. A Amanda não cria conteúdo interno (só o Chris inicia).
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RAIZ, PROJETO } from '../lib/emulador.mjs';
import { mesEnsaio } from '../lib/meses.mjs';
export const id = 'J150';
export const nome = 'Zerar um mês liberado pelas retiradas aprovadas; depois o conteúdo novo entra normalmente';
const CLIENTE = 'hitech', MES = mesEnsaio(16), CICLO = `${MES}__${CLIENTE}`;
const EMAILS = { Chris: 'christopherveloso0@gmail.com', Amanda: 'amandachamorrosm@gmail.com' };
const NOVO = { day: 12, fmt: 'Reel', stage: 'Topo', name: 'Hitech — Conteúdo novo do mês refeito (J150)', ref: '', referenciaDispensada: true,
  desc: 'Roteiro novo J150: o mês foi refeito do zero.', legenda: 'Legenda nova J150.', obs: 'Orientação J150.', preparacaoGravacao: '' };
const esperar = async (fn, ms = 25000) => { const f = Date.now() + ms; while (Date.now() < f) { const r = await fn(); if (r) return r; await new Promise(r => setTimeout(r, 1000)); } return null; };

export async function executar({ amb, seed, registrar }) {
  const p = amb.portas, t0 = Date.now(), etapas = [];
  const fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const codec = await import(pathToFileURL(path.join(RAIZ, 'functions-get/codec-central-r80.mjs')).href);
  const { criarRetratoLiberadoV115, mapaAprovacaoAposPublicar } = await import(pathToFileURL(path.join(RAIZ, 'functions-get/editorial-helpers-oficiais-i172.mjs')).href);
  const contas = {};
  async function entrar(pessoa) {
    if (contas[pessoa]) return contas[pessoa];
    const email = EMAILS[pessoa], token = JSON.stringify({ sub: 'ensaio-' + email.replace(/[^a-z0-9]/gi, '-'), email, email_verified: true, name: pessoa });
    const r = await fetch(`http://127.0.0.1:${p.auth}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=fake-api-key`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postBody: 'id_token=' + encodeURIComponent(token) + '&providerId=google.com', requestUri: 'http://localhost', returnSecureToken: true }) });
    const j = await r.json(); if (!j.idToken) throw new Error('login ' + pessoa + ': ' + JSON.stringify(j).slice(0, 200));
    return contas[pessoa] = { idToken: j.idToken, uid: j.localId };
  }
  let n = 0; const op = () => 'ensaio_j150_' + String(++n).padStart(3, '0');
  async function chamar(pessoa, acao, dados = {}) {
    const c = await entrar(pessoa);
    const r = await fetch(`http://127.0.0.1:${p.functions}/${PROJETO}/southamerica-east1/programacaoIndependenteGetI165`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.idToken },
      body: JSON.stringify({ data: { acao, ciclo: CICLO, origemEditorial: 'continuar_legado', ...dados, uidEsperado: c.uid, atorRealEsperado: pessoa, papelOperado: pessoa, sessao: 'ensaio_j150_' + pessoa } }) });
    const j = await r.json(); if (j.error) throw new Error(acao + ': ' + (j.error.message || JSON.stringify(j.error)).slice(0, 300));
    etapas.push(pessoa + ':' + acao.replace(/^central_editor_(interno_)?/, '').replace(/_cp1\d\d$/, ''));
    return codec.abrirEnvelopeCentralR80(j.result);
  }
  const ajuste = (d, f) => d.internosCp123.ajustes.find(f);
  // mês liberado (mesma montagem da J84)
  const cal0 = (await seed.get('calendarios', CLIENTE)) || {}; const { id: _x, ...semId } = cal0;
  const ANTIGOS = [
    { itemId: 'calitem_j150_a', mes: MES, day: 1, name: 'Hitech — Antigo A (J150)', desc: 'Roteiro antigo A J150.', legenda: 'Legenda A J150.', obs: '', fmt: 'Reel', stage: 'Topo', ref: '', excluido: false, apr: true },
    { itemId: 'calitem_j150_b', mes: MES, day: 5, name: 'Hitech — Antigo B (J150)', desc: 'Roteiro antigo B J150.', legenda: 'Legenda B J150.', obs: '', fmt: 'Reel', stage: 'Meio', ref: '', excluido: false, apr: true },
  ];
  const cal = { cliente: CLIENTE, client: 'Hitech', ...semId, items: [...(cal0.items || []).filter(i => i?.mes !== MES), ...ANTIGOS] };
  const retrato = criarRetratoLiberadoV115(cal, MES, 'Amanda', mesEnsaio(15) + '-20T12:00:00.000Z');
  cal.aprovacaoMeses = mapaAprovacaoAposPublicar(cal.aprovacaoMeses || {}, MES, 'Amanda', mesEnsaio(15) + '-20T12:00:00.000Z', [], retrato);
  await seed.set('calendarios', CLIENTE, cal);
  const proc = await seed.get('processo_calendarios_i164', 'ativo');
  await seed.set('continuidade_calendarios_i164', CICLO, { schema: 1, ativo: true, modo: 'continuar_legado', cliente: CLIENTE, competencia: MES, ativacaoId: proc.ativacaoId, revisao: 1,
    editorialI172: { schema: 1, revisao: 1, fase: 'publicada', rodada: 0 } });
  await amb.aguardarFunctionsOciosas?.();

  const iniciar = async (extra, motivo) => { const d0 = await chamar('Chris', 'central_editor_ler'); return chamar('Chris', 'central_editor_interno_iniciar_cp123', { operacao: op(), assinaturaEsperada: d0.assinatura, motivo, esperadaRevisao: d0.ciclo.revisao, publicacaoHash: d0.internosCp123.publicacaoHash, ...extra }); };
  const enviarEAprovar = async aj => {
    await chamar('Chris', 'central_editor_interno_enviar_cp123', { operacao: op(), assinaturaEsperada: aj.assinatura, ajusteId: aj.id });
    let d = await chamar('Amanda', 'central_editor_ler'); const a = ajuste(d, x => x.id === aj.id);
    d = await chamar('Amanda', 'central_editor_interno_decidir_cp123', { operacao: op(), assinaturaEsperada: a.assinatura, ajusteId: a.id, decisao: 'aprovar', motivo: '' });
    return ajuste(d, x => x.id === aj.id);
  };
  const liberar = async () => { const d = await chamar('Amanda', 'central_editor_ler');
    return chamar('Amanda', 'central_editor_decidir', { operacao: op(), assinaturaEsperada: d.assinatura, esperadaRevisao: d.ciclo.revisao, decisao: 'publicar', motivo: '', assinaturaAjustesCp112: d.ajustesCp112.assinatura, assinaturaInternosCp123: d.internosCp123.assinatura }); };

  // 1) retirar todos e liberar → mês liberado e vazio
  try {
    for (const it of ANTIGOS) { const d = await iniciar({ itemId: it.itemId, tipoAjuste: 'retirada_cp219' }, 'Zerar o mês: a Amanda refaz (J150).'); const a = ajuste(d, x => x.itemId === it.itemId); if (!a) throw new Error('retirada não criada para ' + it.itemId); const ap = await enviarEAprovar(a); if (ap?.estado !== 'aprovado') throw new Error('retirada não aprovada: ' + ap?.estado); }
    let recusa = ''; try { await liberar(); } catch (e) { recusa = String(e.message || e); }
    const c1 = await seed.get('calendarios', CLIENTE), m1 = c1.aprovacaoMeses?.[MES];
    const retirados = ANTIGOS.every(a => c1.items.some(i => i.itemId === a.itemId && i.excluido === true && i.retiradaCp219?.aprovadoPor === 'Amanda' && i.desc === a.desc));
    const vazio = Array.isArray(m1?.retratoLiberadoV115?.items) && m1.retratoLiberadoV115.items.length === 0;
    const copia = await esperar(async () => { const c = await seed.get('calendarios_cliente', CLIENTE); return c && !(c.items || []).some(i => i && i.mes === MES && !i.excluido) ? c : null; });
    let leitura = ''; try { const dc = await chamar('Chris', 'central_editor_ler'), da = await chamar('Amanda', 'central_editor_ler'); leitura = dc.ciclo && da.ciclo ? 'ok' : 'sem ciclo'; } catch (e) { leitura = String(e.message || e).slice(0, 120); }
    fim('1 retirar todos e liberar: mês liberado e vazio, antigos retirados (texto intacto), cliente sem conteúdos do mês, editor abre para Chris e Amanda',
      !recusa && m1?.status === 'liberado' && vazio && retirados && !!copia && leitura === 'ok',
      `${recusa ? 'RECUSADO: ' + recusa.slice(0, 100) : 'liberado'} · retrato ${vazio ? 'vazio' : 'com ' + (m1?.retratoLiberadoV115?.items?.length ?? '?')} · antigos ${retirados ? 'retirados, texto intacto' : 'NÃO retirados'} · cliente ${copia ? 'sem conteúdos do mês' : 'AINDA VÊ'} · leitura ${leitura}`);
    if (recusa) return;
  } catch (e) { fim('1 retirar todos e liberar', false, String(e).replace(/\s+/g, ' ').slice(0, 300) + ' · ' + etapas.join(' → ')); return; }

  // 3) Amanda não cria conteúdo interno
  try {
    const d = await chamar('Amanda', 'central_editor_ler'); let barrada = '';
    try { await chamar('Amanda', 'central_editor_interno_iniciar_cp123', { operacao: op(), assinaturaEsperada: d.assinatura, itemId: 'adicional_cp142_' + 'a'.repeat(32), motivo: 'x', esperadaRevisao: d.ciclo.revisao, publicacaoHash: d.internosCp123.publicacaoHash, tipoAjuste: 'adicao_cp142' }); } catch (e) { barrada = String(e.message || e); }
    fim('3 a Amanda não cria conteúdo interno (só o Chris inicia)', /Somente o Chris/.test(barrada), barrada.slice(0, 120) || 'CRIOU');
  } catch (e) { fim('3 Amanda não cria', false, String(e).slice(0, 200)); }

  // 2) Chris cria um conteúdo novo; Amanda aprova e libera tudo junto
  try {
    const itemId = 'adicional_cp142_' + [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
    let d = await iniciar({ itemId, tipoAjuste: 'adicao_cp142' }, 'Conteúdo novo do mês refeito (J150).');
    let a = ajuste(d, x => x.itemId === itemId); if (!a) throw new Error('conteúdo novo não criado');
    d = await chamar('Chris', 'central_editor_interno_salvar_cp123', { operacao: op(), assinaturaEsperada: a.assinatura, ajusteId: a.id, conteudo: NOVO });
    a = await enviarEAprovar(ajuste(d, x => x.id === a.id));
    await liberar();
    const c2 = await seed.get('calendarios', CLIENTE), m = c2.aprovacaoMeses[MES];
    const noRetrato = m.retratoLiberadoV115?.items?.map(i => i.itemId) || [];
    const antigosFora = ANTIGOS.every(x => !noRetrato.includes(x.itemId) && c2.items.some(i => i.itemId === x.itemId && i.excluido === true && i.desc === x.desc));
    const novoDentro = noRetrato.includes(itemId) && noRetrato.length === 1;
    const copia = await esperar(async () => { const c = await seed.get('calendarios_cliente', CLIENTE); const doMes = (c?.items || []).filter(i => i && i.mes === MES && !i.excluido).map(i => i.itemId); return doMes.length === 1 && doMes[0] === itemId ? doMes : null; });
    const d2 = await chamar('Chris', 'central_editor_ler');
    fim('2 depois do mês vazio, Chris cria o conteúdo novo, Amanda aprova e libera: o novo entra (também na cópia do cliente) e os antigos seguem retirados',
      m.status === 'liberado' && antigosFora && novoDentro && !!copia && d2.internosCp123?.adicionar === true,
      `mês ${m.status} · retrato ${JSON.stringify(noRetrato).slice(0, 80)} · antigos ${antigosFora ? 'retirados com texto intacto' : 'AINDA NO MÊS'} · cliente ${copia ? 'só o novo' : 'DIVERGENTE'} · nova inclusão ${d2.internosCp123?.adicionar ? 'disponível' : 'bloqueada'}`);
  } catch (e) { fim('2 conteúdo novo no mês zerado', false, String(e).replace(/\s+/g, ' ').slice(0, 300) + ' · ' + etapas.join(' → ')); }
}
