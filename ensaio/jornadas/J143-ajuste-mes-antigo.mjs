// J143 — CP276 (29/11/2026, Chris): 2026-07__hitech, 2026-08__zeiss e 2026-09__stokki ficaram "em ajuste" para sempre. São meses de
// antes do processo novo: sem `planejamento_social_i155/<ciclo>` e sem `continuidade_calendarios_i164/<ciclo>`, então todo leitor do
// editor recusa ("Inclua a preparação deste cliente/mês antes da criação") e não havia saída.
// Esperado:
//  1. Chris abre o editor do mês preso: no lugar do erro sem saída aparece "Encerrar ajuste deste mês antigo".
//  2. Encerrar (pelo clique): o mês vira `arquivado` com a marca anterior em `anteriorCp276`; o pedido aberto do mês recebe
//     `cancelamentoCp143` (texto preservado) e o aviso do cliente fica `cancelado`; pedido já cancelado e pedido de outro mês não mudam.
//  3. Repetir não muda nada (idempotente).
//  4. A Amanda não encerra; mês com continuidade é recusado (resolve-se no editor).
//  5. O cliente não consegue mais pedir ajuste num mês antigo liberado (o mês não fica preso de novo); num mês com continuidade, consegue.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { RAIZ, PROJETO } from '../lib/emulador.mjs';
import { entrarComo, entrarGerencia, foto } from '../lib/navegador.mjs';
export const id = 'J143';
export const nome = 'Mês antigo preso em ajuste: o Chris encerra sem apagar nada e o cliente não prende outro';
const CLI = 'j143-antigo', PRESO = '2026-08', LIBERADO = '2026-09', CONT = '2026-10';
const EMAILS = { Chris: 'christopherveloso0@gmail.com', Amanda: 'amandachamorrosm@gmail.com' };

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const p = amb.portas, t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok, ms: Date.now() - t0, detalhe });
  const codec = await import(pathToFileURL(path.join(RAIZ, 'functions-get/codec-central-r80.mjs')).href);
  const contas = {};
  async function entrar(pessoa) {
    if (contas[pessoa]) return contas[pessoa];
    const email = EMAILS[pessoa], token = JSON.stringify({ sub: 'ensaio-' + email.replace(/[^a-z0-9]/gi, '-'), email, email_verified: true, name: pessoa });
    const r = await fetch(`http://127.0.0.1:${p.auth}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=fake-api-key`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postBody: 'id_token=' + encodeURIComponent(token) + '&providerId=google.com', requestUri: 'http://localhost', returnSecureToken: true }) });
    const j = await r.json(); if (!j.idToken) throw new Error('login ' + pessoa);
    return contas[pessoa] = { idToken: j.idToken, uid: j.localId };
  }
  async function chamar(pessoa, acao, dados = {}) {
    const c = await entrar(pessoa);
    const r = await fetch(`http://127.0.0.1:${p.functions}/${PROJETO}/southamerica-east1/programacaoIndependenteGetI165`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.idToken },
      body: JSON.stringify({ data: { acao, ...dados, uidEsperado: c.uid, atorRealEsperado: pessoa, papelOperado: pessoa, sessao: 'ensaio_j143_' + pessoa } }) });
    const j = await r.json(); if (j.error) throw new Error(j.error.message || JSON.stringify(j.error));
    return codec.abrirEnvelopeCentralR80(j.result);
  }
  const pedido = (op, mes, item, extra = {}) => ({ operationId: op, competencia: mes, itemId: item, itemIdx: 0, texto: 'Pedido antigo ' + op.slice(-4), criadoEm: '2026-09-02T11:59:13.268Z', ...extra });
  const OP_ABERTO = 'cal_ajuste_v113_' + 'a'.repeat(48), OP_CANCELADO = 'cal_ajuste_v113_' + 'b'.repeat(48), OP_OUTRO = 'cal_ajuste_v113_' + 'c'.repeat(48);
  await seed.set('calendarios', CLI, {
    client: 'Cliente J143', month: 'Setembro 2026', updatedAt: '2026-09-21T17:02:22.459Z',
    items: [{ itemId: 'calitem_j143_ago', name: 'Post agosto', mes: PRESO, day: 5 }, { itemId: 'calitem_j143_set', name: 'Post setembro', mes: LIBERADO, day: 6 }, { itemId: 'calitem_j143_out', name: 'Post outubro', mes: CONT, day: 7 }],
    aprovacaoMeses: {
      [PRESO]: { status: 'ajuste_interno', mes: PRESO, por: 'Cliente', em: '2026-09-08T21:23:54.235Z', motivoAjuste: 'Trocar a foto', pedidoAjusteOperationId: OP_ABERTO, liberadoEmAnterior: '2026-08-28T18:26:11.193Z', liberadoPorAnterior: 'Amanda' },
      [LIBERADO]: { status: 'liberado', mes: LIBERADO, por: 'Amanda', em: '2026-09-03T20:41:18.265Z' },
      [CONT]: { status: 'liberado', mes: CONT, por: 'Amanda', em: '2026-10-03T20:41:18.265Z' } },
    pedidosAjusteClienteI71: { [OP_ABERTO]: pedido(OP_ABERTO, PRESO, 'calitem_j143_ago'), [OP_CANCELADO]: pedido(OP_CANCELADO, PRESO, 'calitem_j143_ago', { cancelamentoCp143: { schema: 1, estado: 'cancelado', motivo: 'antes' } }), [OP_OUTRO]: pedido(OP_OUTRO, LIBERADO, 'calitem_j143_set') },
    pedidoAjusteCliente: pedido(OP_ABERTO, PRESO, 'calitem_j143_ago'),
  });
  await seed.set('avisos_do_cliente', OP_ABERTO, { cliente: CLI, titulo: 'Cliente pediu ajuste', cancelado: false, criadoEm: '2026-09-08T21:23:54.235Z' });
  await seed.set('continuidade_calendarios_i164', `${CONT}__${CLI}`, { cliente: CLI, competencia: CONT, schema: 1 });
  const ciclo = `${PRESO}__${CLI}`;

  // 1–2) pelo clique, como o Chris
  const { page, erros, fechar } = await nav.novaPagina();
  try {
    await entrarComo(page, amb.url(), 'Chris'); await entrarGerencia(page).catch(() => {}); await page.waitForTimeout(1500);
    await page.evaluate(([c, m]) => window.abrirEditorPedidosCp237(c, m), [CLI, PRESO]);
    const botao = page.locator('[data-action="encerrar-mes-antigo-cp276"]');
    const viu = await botao.first().waitFor({ state: 'visible', timeout: 40000 }).then(() => true).catch(() => false);
    await foto(page, 'J143-chris-mes-preso');
    fim('1 Chris abre o mês antigo preso e vê "Encerrar ajuste deste mês antigo" (em vez do erro sem saída)', viu,
      viu ? 'botão visível com a explicação do que muda' : 'NÃO apareceu · tela: ' + (await page.evaluate(() => document.querySelector('.aj112')?.innerText || document.body.innerText)).replace(/\s+/g, ' ').slice(0, 220));
    if (viu) { await botao.first().click(); await page.waitForFunction(() => /Mês encerrado|já estava encerrado/.test(document.querySelector('.aj112')?.innerText || ''), null, { timeout: 30000 }).catch(() => {}); }
    const cal = await seed.get('calendarios', CLI), m = cal?.aprovacaoMeses?.[PRESO] || {}, ps = cal?.pedidosAjusteClienteI71 || {}, av = await seed.get('avisos_do_cliente', OP_ABERTO);
    const ok2 = m.status === 'arquivado' && m.anteriorCp276?.status === 'ajuste_interno' && m.motivoAjuste === 'Trocar a foto' && ps[OP_ABERTO]?.cancelamentoCp143?.cp276 === true && ps[OP_ABERTO]?.texto === pedido(OP_ABERTO).texto
      && ps[OP_CANCELADO]?.cancelamentoCp143?.motivo === 'antes' && !ps[OP_OUTRO]?.cancelamentoCp143 && cal?.aprovacaoMeses?.[LIBERADO]?.status === 'liberado' && av?.cancelado === true && cal?.pedidoAjusteCliente?.cancelamentoCp143?.cp276 === true;
    const graves = erros.filter(erroGrave);
    fim('2 Encerrar: mês arquivado (anterior guardado), pedido aberto cancelado com texto preservado, aviso cancelado; o resto intacto', ok2 && !graves.length,
      `mês ${m.status} · anterior ${m.anteriorCp276?.status || '—'} · pedido aberto ${ps[OP_ABERTO]?.cancelamentoCp143?.cp276 ? 'cancelado' : 'NÃO'} · já cancelado ${ps[OP_CANCELADO]?.cancelamentoCp143?.motivo === 'antes' ? 'intacto' : 'MUDOU'} · outro mês ${ps[OP_OUTRO]?.cancelamentoCp143 ? 'MUDOU' : 'intacto'} · aviso ${av?.cancelado ? 'cancelado' : 'aberto'}${graves.length ? ' · erro: ' + graves[0] : ''}`);
  } catch (e) { await foto(page, 'J143-falha'); fim('1–2 Encerrar pelo clique', false, String(e).replace(/\s+/g, ' ').slice(0, 220)); } finally { await fechar(); }

  // 3) repetir
  try {
    const antes = JSON.stringify((await seed.get('calendarios', CLI))?.aprovacaoMeses?.[PRESO]);
    const r = await chamar('Chris', 'ajuste_mes_antigo_encerrar_cp276', { ciclo, operacao: 'ensaio_j143_repetir' });
    const depois = JSON.stringify((await seed.get('calendarios', CLI))?.aprovacaoMeses?.[PRESO]);
    fim('3 Repetir não muda nada', r?.estado === 'ja_encerrado' && antes === depois, `resposta ${r?.estado} · marca ${antes === depois ? 'igual' : 'MUDOU'}`);
  } catch (e) { fim('3 Repetir não muda nada', false, String(e).slice(0, 200)); }

  // 4) Amanda e mês com continuidade
  const recusa = async (pessoa, c) => { try { await chamar(pessoa, 'ajuste_mes_antigo_encerrar_cp276', { ciclo: c, operacao: 'ensaio_j143_' + pessoa + c.slice(0, 7) }); return 'ACEITOU'; } catch (e) { return String(e.message).slice(0, 90); } };
  const rA = await recusa('Amanda', ciclo), rC = await recusa('Chris', `${CONT}__${CLI}`);
  fim('4 A Amanda não encerra; mês com continuidade é recusado', rA !== 'ACEITOU' && rC !== 'ACEITOU', `Amanda: ${rA} · continuidade: ${rC}`);

  // 5) cliente não prende outro mês antigo (servidor real do CP193, mesmo banco)
  try {
    const req = createRequire(path.join(RAIZ, 'functions-get/package.json'));
    process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:' + p.firestore;
    const { initializeApp, getApps } = req('firebase-admin/app'), { getFirestore } = req('firebase-admin/firestore');
    const app = getApps().find(a => a.name === 'ensaio-j143') || initializeApp({ projectId: PROJETO }, 'ensaio-j143');
    const db = getFirestore(app);
    const { operarPedidoAjusteClienteCp193 } = await import(pathToFileURL(path.join(RAIZ, 'functions-get/pedido-ajuste-cliente-cp193.mjs')).href);
    await seed.set('clientes_portal_tokens', 'tok-j143', { cliente: CLI, ativo: true, criadoEm: '2026-09-01T00:00:00.000Z' });
    await seed.set('sessoes_cliente', 'uid-j143', { cliente: CLI, token: 'tok-j143', modo: 'cliente' });
    const pedir = async (mes, idx, item, letra) => { try { await operarPedidoAjusteClienteCp193(db, { uid: 'uid-j143' }, { acao: 'cliente_pedido_ajuste_cp193', competencia: mes, itemIdx: idx, itemId: item, texto: 'Trocar a legenda', operationId: 'cal_ajuste_v113_' + letra.repeat(48) }); return 'aceito'; } catch (e) { return 'recusado: ' + String(e.message).slice(0, 80); } };
    const antigo = await pedir(LIBERADO, 1, 'calitem_j143_set', 'd'), comCont = await pedir(CONT, 2, 'calitem_j143_out', 'e');
    const cal = await seed.get('calendarios', CLI);
    fim('5 O cliente não prende outro mês antigo; num mês com continuidade o pedido entra',
      /anterior ao sistema atual/.test(antigo) && cal?.aprovacaoMeses?.[LIBERADO]?.status === 'liberado' && comCont === 'aceito',
      `mês antigo: ${antigo} (status ${cal?.aprovacaoMeses?.[LIBERADO]?.status}) · com continuidade: ${comCont}`);
  } catch (e) { fim('5 Cliente e mês antigo', false, String(e).slice(0, 200)); }
}
