// J152 — CP290 (03/12/2026, Chris — Dom Carv saiu em 03/12, último mês pago 2026-11, dezembro liberado com 7 conteúdos; o editor
// não abre mais o cliente). Ação do servidor "cliente_saida_zerar_mes_cp290" (cenário próprio: ex-cliente-j152, mai/2028):
//  1. A Amanda não zera (só o Chris).
//  2. Mês pago (até o último mês pago) é recusado.
//  3. Mês com vídeo ligado a um conteúdo é recusado (cancelar antes).
//  4. Chris zera o mês depois da saída: conteúdos retirados (texto intacto), retrato vazio, mês anterior intacto, Portal sem o mês.
//  5. Repetir não muda nada ("ja_zerado").
//  6. Cliente ativo é recusado.
import { PROJETO } from '../lib/emulador.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RAIZ } from '../lib/emulador.mjs';
import { mesEnsaio } from '../lib/meses.mjs';
export const id = 'J152';
export const nome = 'Cliente que saiu: o Chris zera o mês depois do último pago (conteúdos retirados, Portal sem o mês)';
const SLUG = 'ex-cliente-j152', MES = mesEnsaio(17), PAGO = mesEnsaio(16);
const EMAILS = { Chris: 'christopherveloso0@gmail.com', Amanda: 'amandachamorrosm@gmail.com' };
const esperar = async (fn, ms = 25000) => { const f = Date.now() + ms; while (Date.now() < f) { const r = await fn(); if (r) return r; await new Promise(r => setTimeout(r, 1000)); } return null; };

export async function executar({ amb, seed, registrar }) {
  const p = amb.portas, t0 = Date.now();
  const fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const { criarRetratoLiberadoV115, mapaAprovacaoAposPublicar } = await import(pathToFileURL(path.join(RAIZ, 'functions-get/editorial-helpers-oficiais-i172.mjs')).href);
  const contas = {};
  async function entrar(pessoa) {
    if (contas[pessoa]) return contas[pessoa];
    const email = EMAILS[pessoa], token = JSON.stringify({ sub: 'ensaio-' + email.replace(/[^a-z0-9]/gi, '-'), email, email_verified: true, name: pessoa });
    const r = await fetch(`http://127.0.0.1:${p.auth}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=fake-api-key`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postBody: 'id_token=' + encodeURIComponent(token) + '&providerId=google.com', requestUri: 'http://localhost', returnSecureToken: true }) });
    const j = await r.json(); if (!j.idToken) throw new Error('login ' + pessoa + ': ' + JSON.stringify(j).slice(0, 200));
    return contas[pessoa] = { idToken: j.idToken };
  }
  async function zerar(pessoa, cliente, mes) {
    const c = await entrar(pessoa);
    const r = await fetch(`http://127.0.0.1:${p.functions}/${PROJETO}/southamerica-east1/programacaoIndependenteGetI165`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.idToken },
      body: JSON.stringify({ data: { acao: 'cliente_saida_zerar_mes_cp290', cliente, mes, motivo: 'Cliente saiu; mês sem pagamento e sem conteúdo (J152).' } }) });
    const j = await r.json(); return j.error ? { erro: String(j.error.message || JSON.stringify(j.error)) } : j.result;
  }
  const item = (n, mes, dia) => ({ itemId: `calitem_j152_${n}`, mes, day: dia, name: `Ex-cliente — ${n} (J152)`, desc: `Roteiro ${n} J152.`, legenda: `Legenda ${n} J152.`, obs: '', fmt: 'Reel', stage: 'Topo', ref: '', excluido: false, apr: true });
  const cal = { cliente: SLUG, client: 'Ex-cliente J152', items: [item('abril', PAGO, 10), item('a', MES, 4), item('b', MES, 18)] };
  for (const m of [PAGO, MES]) { const r = criarRetratoLiberadoV115(cal, m, 'Amanda', mesEnsaio(15) + '-20T12:00:00.000Z'); cal.aprovacaoMeses = mapaAprovacaoAposPublicar(cal.aprovacaoMeses || {}, m, 'Amanda', mesEnsaio(15) + '-20T12:00:00.000Z', [], r); }
  await seed.set('calendarios', SLUG, cal);
  await seed.set('contratos_cliente', SLUG, { clienteNome: 'Ex-cliente J152', status: 'encerrado', encerradoPor: 'Chris', encerradoEm: mesEnsaio(17) + '-02T12:00:00.000Z', ultimaCompetenciaPagamento: PAGO, excluido: false });
  await seed.set('videos_producao', 'j152-video', { cliente: SLUG, clienteNome: 'Ex-cliente J152', titulo: 'Vídeo J152', status: 'aguardando_edicao', calendarItemId: 'calitem_j152_a', calendarClienteSlug: SLUG, calendarCompetencia: MES, excluido: false, criadoEm: new Date().toISOString() });
  await amb.aguardarFunctionsOciosas?.();
  try {
    const r1 = await zerar('Amanda', SLUG, MES);
    fim('1 a Amanda não zera (só o Chris)', /Só o Chris|Perfil operado/.test(r1.erro || ''), r1.erro || 'ZEROU');
    const r2 = await zerar('Chris', SLUG, PAGO);
    fim('2 mês pago é recusado', /foi pago/.test(r2.erro || ''), r2.erro || 'ZEROU');
    const r3 = await zerar('Chris', SLUG, MES);
    fim('3 mês com vídeo ligado é recusado', /vídeo/.test(r3.erro || ''), r3.erro || 'ZEROU');
    await seed.set('videos_producao', 'j152-video', { cliente: SLUG, titulo: 'Vídeo J152', status: 'aguardando_edicao', calendarItemId: 'calitem_j152_a', calendarClienteSlug: SLUG, calendarCompetencia: MES, excluido: true, motivoExclusao: 'cancelado (J152)' });
    const r4 = await zerar('Chris', SLUG, MES);
    const c4 = await seed.get('calendarios', SLUG), m4 = c4.aprovacaoMeses[MES];
    const retirados = ['a', 'b'].every(n => c4.items.some(i => i.itemId === `calitem_j152_${n}` && i.excluido === true && i.excluidoPor === 'Chris' && i.desc === `Roteiro ${n} J152.` && i.saidaClienteCp290?.por === 'Chris'));
    const abril = c4.items.some(i => i.itemId === 'calitem_j152_abril' && !i.excluido) && (c4.aprovacaoMeses[PAGO].retratoLiberadoV115?.items || []).length === 1;
    const copia = await esperar(async () => { const c = await seed.get('calendarios_cliente', SLUG); return c && !(c.items || []).some(i => i && i.mes === MES && !i.excluido) ? c : null; }, 15000);
    fim('4 Chris zera o mês depois da saída: retirados com texto intacto, retrato vazio, mês pago intacto, Portal sem o mês',
      r4?.estado === 'zerado' && r4.retirados === 2 && retirados && (m4.retratoLiberadoV115?.items || []).length === 0 && abril && !!copia,
      `${r4?.erro || r4?.estado} · retirados ${r4?.retirados} · texto ${retirados ? 'intacto' : 'ERRADO'} · retrato ${(m4.retratoLiberadoV115?.items || []).length} · abril ${abril ? 'intacto' : 'MEXIDO'} · Portal ${copia ? 'sem o mês' : 'AINDA MOSTRA'}`);
    const r5 = await zerar('Chris', SLUG, MES);
    fim('5 repetir não muda nada', r5?.estado === 'ja_zerado', r5?.erro || r5?.estado);
    const r6 = await zerar('Chris', 'hitech', MES);
    fim('6 cliente ativo é recusado', /não está encerrado/.test(r6.erro || ''), r6.erro || 'ZEROU');
  } catch (e) { fim('execução', false, String(e).replace(/\s+/g, ' ').slice(0, 300)); }
}
