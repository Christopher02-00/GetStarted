// J171 — CP324 (14/12/2026, Chris: Divina 2026-12 "não pertence à carteira", 2 ajustes internos presos; Fedalto com saída 31/12).
// Caso real: saída programada para 30/12 tirava DEZEMBRO inteiro da carteira (regra V127 "o mês da saída já sai"). O editor do servidor
// recusava o mês, o quadro da Amanda ficava vazio e o cliente sumia do seletor. A data gravada é o 1º dia fora da operação
// ("Data em que sai da operação"; o acesso acaba às 00:00 desse dia): o mês que começa antes dela ainda é do cliente.
// Cenário com um cliente próprio (j171-saida, mensalista) e saída no dia 28 do mês da jornada:
//  1. A regra é a mesma no site (página) e no servidor (carteira canônica): dia 28 → o mês fica e o seguinte sai; dia 01 → o próprio
//     mês sai e o anterior é o último; data só com o mês → o mês sai (como antes).
//  2. Pelo servidor, o Chris envia um ajuste interno no mês da saída (antes: "O cliente não pertence à carteira desta competência").
//  3. Pelo clique, a Amanda vê o ajuste no Início e "Revisar este conteúdo" abre o editor do cliente com a peça.
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { RAIZ, PROJETO } from '../lib/emulador.mjs';
import { entrarComo, foto } from '../lib/navegador.mjs';
import { mesEnsaio } from '../lib/meses.mjs';
export const id = 'J171';
export const nome = 'Mês da saída continua do cliente: ajuste interno abre e chega à Amanda';
const EMAILS = { Chris: 'christopherveloso0@gmail.com', Amanda: 'amandachamorrosm@gmail.com' };
const SLUG = 'j171-saida', NOME = 'J171 Saída Programada', MES = mesEnsaio(1), CICLO = `${MES}__${SLUG}`;
const antes = m => { const [a, b] = m.split('-').map(Number); return b === 1 ? `${a - 1}-12` : `${a}-${String(b - 1).padStart(2, '0')}`; };
const depois = m => { const [a, b] = m.split('-').map(Number); return b === 12 ? `${a + 1}-01` : `${a}-${String(b + 1).padStart(2, '0')}`; };
const PECA = { day: 21, fmt: 'Carrossel', stage: 'Topo', name: 'Ensaio J171 — Peça no mês da saída', ref: '', referenciaDispensada: true,
  desc: 'Slide 1: abertura. Slides 2 a 4: o que mostrar. Slide 5: chamada.', legenda: 'Legenda da peça J171.', obs: 'Fotos reais.', preparacaoGravacao: '' };

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const p = amb.portas, t0 = Date.now(), etapas = [];
  const fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const req = createRequire(path.join(RAIZ, 'functions-get/package.json'));
  process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:' + p.firestore;
  const { initializeApp, getApps } = req('firebase-admin/app'), { getFirestore } = req('firebase-admin/firestore');
  const app = getApps().find(a => a.name === 'ensaio-j171') || initializeApp({ projectId: PROJETO }, 'ensaio-j171');
  const db = getFirestore(app);
  const codec = await import(pathToFileURL(path.join(RAIZ, 'functions-get/codec-central-r80.mjs')).href);
  const { criarRetratoLiberadoV115, mapaAprovacaoAposPublicar } = await import(pathToFileURL(path.join(RAIZ, 'functions-get/editorial-helpers-oficiais-i172.mjs')).href);
  const { carteiraCanonicaI164 } = await import(pathToFileURL(path.join(RAIZ, 'functions-get/central/lib/gs-carteira-calendarios-i164.mjs')).href);

  const contas = {};
  async function entrar(pessoa) {
    if (contas[pessoa]) return contas[pessoa];
    const email = EMAILS[pessoa], token = JSON.stringify({ sub: 'ensaio-' + email.replace(/[^a-z0-9]/gi, '-'), email, email_verified: true, name: pessoa });
    const r = await fetch(`http://127.0.0.1:${p.auth}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=fake-api-key`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postBody: 'id_token=' + encodeURIComponent(token) + '&providerId=google.com', requestUri: 'http://localhost', returnSecureToken: true }) });
    const j = await r.json(); if (!j.idToken) throw new Error('login ' + pessoa + ': ' + JSON.stringify(j).slice(0, 200));
    return contas[pessoa] = { idToken: j.idToken, uid: j.localId };
  }
  let n = 0; const op = () => 'ensaio_j171_' + String(++n).padStart(3, '0');
  async function chamar(pessoa, acao, dados = {}) {
    const c = await entrar(pessoa);
    const r = await fetch(`http://127.0.0.1:${p.functions}/${PROJETO}/southamerica-east1/programacaoIndependenteGetI165`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.idToken },
      body: JSON.stringify({ data: { acao, ...dados, uidEsperado: c.uid, atorRealEsperado: pessoa, papelOperado: pessoa, sessao: 'ensaio_j171_' + pessoa } }) });
    const j = await r.json(); if (j.error) throw new Error(acao + ': ' + (j.error.message || JSON.stringify(j.error)).slice(0, 300));
    etapas.push(pessoa + ':' + acao.replace(/^central_editor_(interno_)?/, '').replace(/_cp1\d\d$/, ''));
    return codec.abrirEnvelopeCentralR80(j.result);
  }

  const criados = [['clientes_extras', SLUG], ['clientes_config', SLUG], ['calendarios', SLUG], ['continuidade_calendarios_i164', CICLO]];
  let idAjuste = '';
  try {
    // cliente mensalista com saída programada para o dia 28 do mês da jornada (o caso da Divina: 30/12, ainda não saiu)
    const cfgSaida = { tipoCliente: 'mensalista', modoAprovacaoCliente: 'manual', prazoTacitaHorasUteis: 24, whatsappCobranca: '', excluido: false, clienteInativo: false, saidaProgramadaPara: MES + '-28' };
    await db.doc('clientes_extras/' + SLUG).set({ slug: SLUG, nome: NOME, ativo: true, excluido: false, criadoEm: new Date().toISOString() });
    await db.doc('clientes_config/' + SLUG).set(cfgSaida);

    // 1. a mesma regra no servidor e na página
    const extras = [{ id: SLUG, data: { slug: SLUG, nome: NOME, ativo: true, excluido: false } }];
    const casos = [[MES + '-28', MES, true], [MES + '-28', depois(MES), false], [MES + '-01', MES, false], [MES + '-01', antes(MES), true], [MES, MES, false], [MES, antes(MES), true]];
    const servidor = casos.map(([s, m]) => carteiraCanonicaI164({ extras, configs: [{ id: SLUG, data: { ...cfgSaida, saidaProgramadaPara: s } }], hoje: new Date(), competencia: m }).carteira.some(c => c.slug === SLUG));
    const { page, erros, fechar } = await nav.novaPagina();
    let pagina = [];
    try {
      await entrarComo(page, amb.url(), 'Chris');
      await page.waitForFunction(() => typeof window.clienteAtivoNaCompetenciaCalendarioV127 === 'function', null, { timeout: 30000 });
      pagina = await page.evaluate(cs => cs.map(([s, m]) => window.clienteAtivoNaCompetenciaCalendarioV127({ tipoCliente: 'mensalista', saidaProgramadaPara: s }, m)), casos);
      const graves = erros.filter(erroGrave); if (graves.length) fim('1 sem erro grave no console', false, graves[0].slice(0, 300));
    } finally { await fechar(); }
    const esperado = casos.map(c => c[2]);
    fim('1 a regra do mês da saída é a mesma no site e no servidor (dia 28 → o mês fica; dia 01 → o mês sai; só o mês → sai)',
      JSON.stringify(servidor) === JSON.stringify(esperado) && JSON.stringify(pagina) === JSON.stringify(esperado),
      casos.map(([s, m], i) => `${s}→${m}: servidor ${servidor[i] ? 'fica' : 'sai'} · site ${pagina[i] ? 'fica' : 'sai'}`).join(' | '));

    // mês da saída liberado (mesma montagem da J75 para o processo antigo)
    const items = [{ itemId: 'calitem_j171_reels', mes: MES, day: 12, name: 'J171 — Reels do mês da saída', desc: 'Roteiro original.', legenda: 'Legenda J171.', obs: '', fmt: 'Reel', stage: 'Topo', ref: '', excluido: false, apr: true }];
    const cal = { cliente: SLUG, client: NOME, items, aprovacaoMeses: {} };
    const publicadoEm = '2026-11-21T12:00:00.000Z', retrato = criarRetratoLiberadoV115(cal, MES, 'Amanda', publicadoEm);
    cal.aprovacaoMeses = mapaAprovacaoAposPublicar({}, MES, 'Amanda', publicadoEm, [], retrato);
    await db.doc('calendarios/' + SLUG).set(cal);
    const proc = await seed.get('processo_calendarios_i164', 'ativo');
    await db.doc('continuidade_calendarios_i164/' + CICLO).set({ schema: 1, ativo: true, modo: 'continuar_legado', cliente: SLUG, competencia: MES, ativacaoId: proc.ativacaoId, revisao: 1,
      editorialI172: { schema: 1, revisao: 1, fase: 'publicada', rodada: 0 } });
    await amb.aguardarFunctionsOciosas?.();

    // 2. Chris envia o ajuste interno no mês da saída
    try {
      const base = { ciclo: CICLO, origemEditorial: 'continuar_legado' };
      let d = await chamar('Chris', 'central_editor_ler', base);
      if (d.internosCp123?.adicionar !== true) throw new Error('o servidor não oferece a inclusão (' + JSON.stringify(d.internosCp123?.motivos || []).slice(0, 200) + ')');
      const itemId = 'adicional_cp142_' + [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
      d = await chamar('Chris', 'central_editor_interno_iniciar_cp123', { ...base, operacao: op(), assinaturaEsperada: d.assinatura, itemId, motivo: 'A Amanda pediu uma peça nova (J171).',
        esperadaRevisao: d.ciclo.revisao, publicacaoHash: d.internosCp123.publicacaoHash, tipoAjuste: 'adicao_cp142' });
      let a = d.internosCp123.ajustes.find(x => x.itemId === itemId); if (!a) throw new Error('rascunho não criado');
      d = await chamar('Chris', 'central_editor_interno_salvar_cp123', { ...base, operacao: op(), assinaturaEsperada: a.assinatura, ajusteId: a.id, conteudo: PECA });
      a = d.internosCp123.ajustes.find(x => x.id === a.id);
      await chamar('Chris', 'central_editor_interno_enviar_cp123', { ...base, operacao: op(), assinaturaEsperada: a.assinatura, ajusteId: a.id });
      idAjuste = a.id;
      fim('2 o servidor abre o mês da saída e o Chris envia o ajuste interno à Amanda', true, etapas.join(' → '));
    } catch (e) { fim('2 o servidor abre o mês da saída e o Chris envia o ajuste interno à Amanda', false, String(e).replace(/\s+/g, ' ').slice(0, 400) + ' · ' + etapas.join(' → ')); return; }

    // 3. Amanda, pelo clique: o ajuste aparece no Início e abre o editor do cliente com a peça
    {
      const { page, erros, fechar } = await nav.novaPagina(); const t1 = Date.now();
      try {
        page.on('dialog', d => d.accept());
        await entrarComo(page, amb.url(), 'Amanda');
        const sel = `#avisosCalendariosI148 [data-interno-fila-cp123="${idAjuste}"]`;
        await page.waitForSelector(sel, { timeout: 40000 }).catch(() => {});
        const listado = await page.locator(sel).count() > 0;
        let r = { aberto: false, texto: '' };
        if (listado) {
          const botao = page.locator(sel + ' button').first();
          await botao.evaluate(el => { el.closest('details')?.setAttribute('open', ''); el.scrollIntoView({ block: 'center' }); }); await botao.click();
          await page.waitForFunction(() => { const h = document.getElementById('planejamentoEditorI172'); return h && !h.hidden && h.querySelector('article'); }, null, { timeout: 120000 }).catch(() => {});
          await page.waitForTimeout(2000);
          r = await page.evaluate(() => { const h = document.getElementById('planejamentoEditorI172'); return { aberto: !!h && !h.hidden, texto: (h?.innerText || '').replace(/\s+/g, ' ') }; });
        }
        await foto(page, 'J171-amanda-editor');
        const recusa = /não pertence à carteira/i.test(r.texto + (await page.evaluate(() => document.body.innerText)));
        registrar({ jornada: id, caso: '3 Amanda vê o ajuste no Início e "Revisar este conteúdo" abre o editor com a peça, sem "não pertence à carteira"',
          ok: listado && r.aberto && r.texto.includes(PECA.name) && !recusa, ms: Date.now() - t1,
          detalhe: `${listado ? 'listado' : 'FORA do quadro'} · editor ${r.aberto ? 'aberto' : 'fechado'} · peça ${r.texto.includes(PECA.name) ? 'presente' : 'ausente'}${recusa ? ' · RECUSA na tela' : ''}` });
        const graves = erros.filter(erroGrave); if (graves.length) registrar({ jornada: id, caso: '3 sem erro grave no console', ok: false, ms: Date.now() - t1, detalhe: graves[0].slice(0, 300) });
      } catch (e) { await foto(page, 'J171-falha-3'); registrar({ jornada: id, caso: '3 tela da Amanda', ok: false, ms: Date.now() - t1, detalhe: String(e).replace(/\s+/g, ' ').slice(0, 400) }); }
      finally { await fechar(); }
    }
  } catch (e) { fim('fluxo', false, String(e?.stack || e).replace(/\s+/g, ' ').slice(0, 400)); }
  finally {
    // quem semeia, fecha (T01): nada da J171 fica na fila nem na carteira das jornadas seguintes
    if (idAjuste) await db.doc('calendarios_ajustes_internos_cp123/' + idAjuste).delete().catch(() => {});
    for (const [c, d] of criados) await db.doc(c + '/' + d).delete().catch(() => {});
    await amb.aguardarFunctionsOciosas?.();
  }
}
