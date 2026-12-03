// J151 — CP289 (02/12/2026, Chris: "do jeito mais completo … nunca mais volte essa trava"). A ZEISS (4 empresas do Otávio) não aceitava
// conteúdo novo em mês liberado ("A peça adicional ainda não separa o conteúdo por empresa"), então um mês zerado (CP288) não tinha como
// ser remontado. Agora o conteúdo novo da ZEISS nasce com o campo "Empresa" (vazio = Geral). Cenário próprio: ZEISS, fev/2028 (meses só desta jornada: a J121/J124 usam a Hitech em 2027-10/11).
//  1. Chris: o servidor oferece "conteúdo novo" para a ZEISS e o rascunho nasce com a empresa (Geral).
//  2. Empresa inválida é recusada; empresa válida salva.
//  3. Amanda aprova e libera: o conteúdo da Ótica Hauer entra com `empresaOtavio`, o "Geral" entra sem empresa; ambos no retrato e na cópia do cliente.
//  4. Tela: o Chris vê o seletor "Empresa deste conteúdo" com Geral + as 4 empresas.
//  5. Contraprova de alcance: cliente sem empresas (Hitech) continua sem o campo.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RAIZ, PROJETO } from '../lib/emulador.mjs';
import { foto, entrarComo, abrirMenuSeMovel } from '../lib/navegador.mjs';
export const id = 'J151';
export const nome = 'ZEISS aceita conteúdo novo em mês liberado, com a empresa escolhida (ou Geral)';
const CLIENTE = 'zeiss', MES = '2028-02', CICLO = `${MES}__${CLIENTE}`;
const EMAILS = { Chris: 'christopherveloso0@gmail.com', Amanda: 'amandachamorrosm@gmail.com' };
const novoId = () => 'adicional_cp142_' + [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
const texto = (dia, nome) => ({ day: dia, fmt: 'Reel', stage: 'Topo', name: nome, ref: '', referenciaDispensada: true, desc: 'Roteiro ' + nome, legenda: 'Legenda ' + nome, obs: 'Orientação ' + nome, preparacaoGravacao: '' });
const esperar = async (fn, ms = 25000) => { const f = Date.now() + ms; while (Date.now() < f) { const r = await fn(); if (r) return r; await new Promise(r => setTimeout(r, 1000)); } return null; };

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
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
  let n = 0; const op = () => 'ensaio_j151_' + String(++n).padStart(3, '0');
  async function chamar(pessoa, acao, dados = {}, ciclo = CICLO) {
    const c = await entrar(pessoa);
    const r = await fetch(`http://127.0.0.1:${p.functions}/${PROJETO}/southamerica-east1/programacaoIndependenteGetI165`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.idToken },
      body: JSON.stringify({ data: { acao, ciclo, origemEditorial: 'continuar_legado', ...dados, uidEsperado: c.uid, atorRealEsperado: pessoa, papelOperado: pessoa, sessao: 'ensaio_j151_' + pessoa } }) });
    const j = await r.json(); if (j.error) throw new Error(acao + ': ' + (j.error.message || JSON.stringify(j.error)).slice(0, 300));
    etapas.push(pessoa + ':' + acao.replace(/^central_editor_(interno_)?/, '').replace(/_cp1\d\d$/, ''));
    return codec.abrirEnvelopeCentralR80(j.result);
  }
  const ajuste = (d, f) => d.internosCp123.ajustes.find(f);
  const montar = async (cliente, nomeCliente, mes, base) => {
    const ciclo = `${mes}__${cliente}`, cal0 = (await seed.get('calendarios', cliente)) || {}; const { id: _x, ...semId } = cal0;
    const cal = { cliente, client: nomeCliente, ...semId, items: [...(cal0.items || []).filter(i => i?.mes !== mes), ...base] };
    const retrato = criarRetratoLiberadoV115(cal, mes, 'Amanda', '2028-01-20T12:00:00.000Z');
    cal.aprovacaoMeses = mapaAprovacaoAposPublicar(cal.aprovacaoMeses || {}, mes, 'Amanda', '2028-01-20T12:00:00.000Z', [], retrato);
    await seed.set('calendarios', cliente, cal);
    const proc = await seed.get('processo_calendarios_i164', 'ativo');
    await seed.set('continuidade_calendarios_i164', ciclo, { schema: 1, ativo: true, modo: 'continuar_legado', cliente, competencia: mes, ativacaoId: proc.ativacaoId, revisao: 1, editorialI172: { schema: 1, revisao: 1, fase: 'publicada', rodada: 0 } });
  };
  await montar(CLIENTE, 'Zeiss', MES, [{ itemId: 'calitem_j151_a', mes: MES, day: 3, name: 'ZEISS — Antigo (J151)', desc: 'Roteiro antigo J151.', legenda: 'Legenda J151.', obs: '', fmt: 'Reel', stage: 'Topo', ref: '', excluido: false, apr: true, empresaOtavio: 'otica_sao_jose' }]);
  await montar('hitech', 'Hitech', '2028-03', [{ itemId: 'calitem_j151_h', mes: '2028-03', day: 3, name: 'Hitech — Antigo (J151)', desc: 'Roteiro H J151.', legenda: 'Legenda H J151.', obs: '', fmt: 'Reel', stage: 'Topo', ref: '', excluido: false, apr: true }]);
  await amb.aguardarFunctionsOciosas?.();
  const iniciar = async (itemId, motivo, ciclo = CICLO) => { const d0 = await chamar('Chris', 'central_editor_ler', {}, ciclo); return chamar('Chris', 'central_editor_interno_iniciar_cp123', { operacao: op(), assinaturaEsperada: d0.assinatura, itemId, motivo, esperadaRevisao: d0.ciclo.revisao, publicacaoHash: d0.internosCp123.publicacaoHash, tipoAjuste: 'adicao_cp142' }, ciclo); };
  const H = novoId(), G = novoId(), T = novoId();
  let rascunhoTela = null;
  // 1 e 2
  try {
    const d0 = await chamar('Chris', 'central_editor_ler');
    let d = await iniciar(H, 'Conteúdo novo da Ótica Hauer (J151).'); let a = ajuste(d, x => x.itemId === H);
    const nasceu = d0.internosCp123?.adicionar === true && a && Object.hasOwn(a.conteudo, 'empresaOtavio') && a.conteudo.empresaOtavio === '';
    fim('1 a ZEISS oferece conteúdo novo e o rascunho nasce com a empresa (Geral)', nasceu, `adicionar ${d0.internosCp123?.adicionar} · empresa no rascunho ${a ? JSON.stringify(a.conteudo.empresaOtavio) : 'SEM RASCUNHO'}`);
    let recusa = ''; try { await chamar('Chris', 'central_editor_interno_salvar_cp123', { operacao: op(), assinaturaEsperada: a.assinatura, ajusteId: a.id, conteudo: { ...a.conteudo, ...texto(10, 'ZEISS Hauer J151'), empresaOtavio: 'empresa_inventada' } }); } catch (e) { recusa = String(e.message || e); }
    d = await chamar('Chris', 'central_editor_ler'); a = ajuste(d, x => x.id === a.id);
    d = await chamar('Chris', 'central_editor_interno_salvar_cp123', { operacao: op(), assinaturaEsperada: a.assinatura, ajusteId: a.id, conteudo: { ...a.conteudo, ...texto(10, 'ZEISS Hauer J151'), empresaOtavio: 'otica_hauer' } });
    a = ajuste(d, x => x.id === a.id);
    fim('2 empresa inválida é recusada; a Ótica Hauer salva', /empresa/i.test(recusa) && a?.conteudo?.empresaOtavio === 'otica_hauer', `recusa: ${recusa.slice(0, 100) || 'NENHUMA'} · salvo ${a?.conteudo?.empresaOtavio}`);
    await chamar('Chris', 'central_editor_interno_enviar_cp123', { operacao: op(), assinaturaEsperada: a.assinatura, ajusteId: a.id });
    d = await iniciar(G, 'Conteúdo novo geral (J151).'); let g = ajuste(d, x => x.itemId === G);
    d = await chamar('Chris', 'central_editor_interno_salvar_cp123', { operacao: op(), assinaturaEsperada: g.assinatura, ajusteId: g.id, conteudo: { ...g.conteudo, ...texto(12, 'ZEISS Geral J151') } });
    g = ajuste(d, x => x.id === g.id); await chamar('Chris', 'central_editor_interno_enviar_cp123', { operacao: op(), assinaturaEsperada: g.assinatura, ajusteId: g.id });
    // 3 Amanda aprova e libera
    for (const idA of [a.id, g.id]) { const da = await chamar('Amanda', 'central_editor_ler'); const x = ajuste(da, y => y.id === idA); await chamar('Amanda', 'central_editor_interno_decidir_cp123', { operacao: op(), assinaturaEsperada: x.assinatura, ajusteId: x.id, decisao: 'aprovar', motivo: '' }); }
    const dl = await chamar('Amanda', 'central_editor_ler');
    await chamar('Amanda', 'central_editor_decidir', { operacao: op(), assinaturaEsperada: dl.assinatura, esperadaRevisao: dl.ciclo.revisao, decisao: 'publicar', motivo: '', assinaturaAjustesCp112: dl.ajustesCp112.assinatura, assinaturaInternosCp123: dl.internosCp123.assinatura });
    const cal = await seed.get('calendarios', CLIENTE), m = cal.aprovacaoMeses[MES];
    const ih = cal.items.find(i => i.itemId === H), ig = cal.items.find(i => i.itemId === G), ret = (m.retratoLiberadoV115?.items || []).map(i => i.itemId);
    const copia = await esperar(async () => { const c = await seed.get('calendarios_cliente', CLIENTE); const ids = (c?.items || []).filter(i => i && !i.excluido).map(i => i.itemId); return ids.includes(H) && ids.includes(G) ? c : null; });
    const hC = copia?.items?.find(i => i.itemId === H);
    fim('3 Amanda libera: Hauer entra com a empresa, Geral entra sem empresa; no retrato e na cópia do cliente',
      m.status === 'liberado' && ih?.empresaOtavio === 'otica_hauer' && ig && !Object.hasOwn(ig, 'empresaOtavio') && ret.includes(H) && ret.includes(G) && !!copia && hC?.empresaOtavio === 'otica_hauer',
      `mês ${m.status} · Hauer ${ih?.empresaOtavio || 'SEM empresa'} · Geral ${ig ? (Object.hasOwn(ig, 'empresaOtavio') ? 'COM ' + ig.empresaOtavio : 'sem empresa') : 'AUSENTE'} · retrato ${ret.length} · cliente ${copia ? 'com os dois (Hauer ' + (hC?.empresaOtavio || '?') + ')' : 'SEM'}`);
    // rascunho para a tela
    d = await iniciar(T, 'Conteúdo para a tela (J151).'); rascunhoTela = ajuste(d, x => x.itemId === T);
  } catch (e) { fim('1–3 servidor', false, String(e).replace(/\s+/g, ' ').slice(0, 300) + ' · ' + etapas.join(' → ')); }
  // 5 Hitech continua sem o campo
  try {
    const dh = await iniciar(novoId(), 'Conteúdo Hitech (J151).', '2028-03__hitech'); const h = dh.internosCp123.ajustes.find(x => x.tipoAjuste === 'adicao_cp142');
    fim('5 cliente sem empresas (Hitech) continua sem o campo de empresa', h && !Object.hasOwn(h.conteudo, 'empresaOtavio'), h ? Object.keys(h.conteudo).join(',') : 'sem rascunho');
  } catch (e) { fim('5 Hitech', false, String(e).slice(0, 200)); }
  // 4 tela
  if (rascunhoTela) {
    const { page, erros, fechar } = await nav.novaPagina();
    try {
      page.on('dialog', x => x.accept()); await entrarComo(page, amb.url(), 'Chris'); await page.waitForTimeout(2500);
      await page.waitForSelector('#navPlanejamentoPreparacaoR80', { timeout: 20000 }); await abrirMenuSeMovel(page); await page.click('#navPlanejamentoPreparacaoR80');
      const v = page.locator('#view-estrategiaCp109'); await v.locator('select').first().waitFor({ timeout: 20000 });
      await v.locator('select').first().selectOption({ label: 'Zeiss' }); await v.locator('input[type=month]').first().fill(MES);
      await v.getByRole('button', { name: /Abrir cliente e mês/ }).click(); await page.waitForTimeout(3000);
      const existente = page.getByRole('button', { name: /^Abrir calendário existente$/ }).first();
      if (await existente.isVisible().catch(() => false)) await existente.click();
      else { await page.getByRole('button', { name: /^Abrir materiais do mês$/ }).click({ timeout: 20000 }); await page.waitForTimeout(3000);
        const aba = page.getByRole('button', { name: /^Criar e aprovar$/ }).first(); if (await aba.isVisible().catch(() => false)) { await aba.click(); await page.waitForTimeout(2500); }
        const ed = page.getByRole('button', { name: /^Abrir editor oficial nesta competência$/ }).first(); await ed.evaluate(el => el.scrollIntoView({ block: 'center' })); await ed.click(); }
      const card = page.locator(`[data-interno-cp123="${rascunhoTela.id}"]`); await card.waitFor({ state: 'attached', timeout: 30000 });
      const sel = card.locator('select[data-field="empresaOtavio"]'); await sel.waitFor({ state: 'attached', timeout: 15000 });
      const opcoes = await sel.locator('option').evaluateAll(os => os.map(o => o.textContent.trim()));
      await sel.selectOption('clinica_sao_jose');
      const valor = await page.evaluate(id => document.querySelector(`[data-interno-cp123="${id}"] select[data-field="empresaOtavio"]`)?.value, rascunhoTela.id);
      const semAvisoAntigo = !/não separa o conteúdo por empresa/.test(await page.locator('.ai123').first().innerText().catch(() => ''));
      await foto(page, 'J151-tela-empresa');
      const graves = erros.filter(erroGrave);
      fim('4 tela: o Chris vê "Empresa deste conteúdo" com Geral + 4 empresas e escolhe uma; o aviso antigo sumiu',
        opcoes.length === 5 && /Geral/.test(opcoes[0]) && opcoes.includes('Ótica Hauer') && valor === 'clinica_sao_jose' && semAvisoAntigo && !graves.length,
        `opções: ${opcoes.join(' | ')} · escolhido ${valor} · aviso antigo ${semAvisoAntigo ? 'fora' : 'AINDA'}${graves.length ? ' · erro: ' + graves[0] : ''}`);
    } catch (e) { await foto(page, 'J151-tela-falha'); fim('4 tela', false, String(e).replace(/\s+/g, ' ').slice(0, 300)); } finally { await fechar(); }
  }
}
