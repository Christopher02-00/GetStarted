// J06 — Calendário (Operação 4.0): Amanda inclui o ciclo e envia o documento completo → Chris abre o editor oficial,
// cria conteúdos e envia para revisão → Amanda conclui a revisão (libera) → cliente lê pelo link → Luís vê em modo gravação.
// O servidor exige a ordem (central/preparacao); cada etapa é confirmada pelas Cloud Functions reais no emulador.
import path from 'node:path';
import fs from 'node:fs';
import { entrarComo, foto, abrirMenuSeMovel, escolherMesCentral } from '../lib/navegador.mjs';
import { chegadaAmanda, chegadaCliente } from '../lib/chegada.mjs';
import { mesEnsaio, mesEscrito } from '../lib/meses.mjs';
export const id = 'J06';
export const nome = 'Calendário 4.0: preparação (Amanda) → criação (Chris) → revisão/liberação (Amanda) → cliente e filmmaker leem';

const CLIENTE = 'bluefit', NOME = 'Bluefit', MES = mesEnsaio(), CICLO = `${MES}__${CLIENTE}`;
const TITULO1 = 'Ensaio J06 — Reels de aquecimento', TITULO2 = 'Ensaio J06 — Depoimento de aluno';
const DOC = path.join(process.cwd(), 'ensaio/.runtime/j06-bluefit-dez.txt');
const esperar = async (fn, ms = 15000) => { const fim = Date.now() + ms; while (Date.now() < fim) { const r = await fn(); if (r) return r; await new Promise(r => setTimeout(r, 1000)); } return null; };

// ACHADO F-09: enquanto a Central ainda carrega, o clique em "Calendários e conteúdos" é ignorado em silêncio → repete até a view abrir
async function abrirCentral(page, viewId) {
  // P16: com a F-09 (PR #41) o primeiro clique abre a Central; insistir esconderia uma regressão da F-09.
  await page.waitForSelector('#navPlanejamentoPreparacaoR80', { timeout: 20000 });
  await abrirMenuSeMovel(page);
  await page.click('#navPlanejamentoPreparacaoR80');
  try { await page.waitForFunction(idv => { const v = document.getElementById(idv); return v && getComputedStyle(v).display !== 'none' && v.innerText.trim().length > 50; }, viewId, { timeout: 15000 }); }
  catch { throw new Error('Central não abriu no primeiro clique: ' + viewId); }
}

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  fs.mkdirSync(path.dirname(DOC), { recursive: true });
  fs.writeFileSync(DOC, `Referências ${NOME} — ${mesEscrito(MES)}\n\nCampanha de Natal: treino em família (15/12).\nReferência 1: reels de aquecimento com música animada.\nReferência 2: depoimento de aluno sobre resultados em 2026.\nOrientação: tom motivacional, sem promoções agressivas.\n`);
  const passo = async (caso, pessoa, acao, verificar) => {
    const { page, erros, fechar } = await nav.novaPagina(); const t0 = Date.now();
    try {
      page.on('dialog', d => d.accept());
      if (pessoa) { await entrarComo(page, amb.url(), pessoa); await page.waitForTimeout(2500); }
      await acao(page);
      const res = await verificar(page);
      const graves = erros.filter(erroGrave);
      await foto(page, `J06-${caso.replace(/\W+/g, '_')}`);
      registrar({ jornada: id, caso, ok: !!res && !graves.length, ms: Date.now() - t0, detalhe: (res ? String(res) : 'estado esperado não chegou') + (graves.length ? ' | ' + graves[0] : '') });
      return !!res;
    } catch (e) { await foto(page, `J06-${caso.replace(/\W+/g, '_')}-falha`); registrar({ jornada: id, caso, ok: false, ms: Date.now() - t0, detalhe: String(e).replace(/\s+/g, ' ').slice(0, 700) }); return false; }
    finally { await fechar(); }
  };
  const ciclo = async () => (await seed.listar('planejamento_social_i155')).find(c => c.id === CICLO);
  const calendario = async () => (await seed.listar('calendarios')).find(c => c.id === CLIENTE);
  const itensMes = cal => (cal?.items || []).filter(i => !i.excluido && (!i.month || i.month === MES || i.mes === MES || i.competencia === MES));

  // 1. Amanda inclui o ciclo e envia o documento completo
  if (!await passo('1 Amanda inclui o ciclo e envia o documento', 'Amanda', async page => {
    await abrirCentral(page, 'view-planejamentoPreparacaoR80'); await page.waitForTimeout(3000); await escolherMesCentral(page, MES);
    const v = page.locator('#view-planejamentoPreparacaoR80');
    const sel = v.locator('select').last();
    const opt = await sel.locator('option').filter({ hasText: new RegExp(NOME) }).first().getAttribute('value'); await sel.selectOption(opt);
    await v.getByRole('button', { name: /Abrir documentos deste cliente/ }).click();
    await v.getByRole('button', { name: /^Confirmar esta ação$/ }).click({ timeout: 10000 }); // "Confere antes de seguir": iniciar a preparação
    await page.waitForFunction(() => /No ciclo|revisão \d/.test(document.getElementById('view-planejamentoPreparacaoR80')?.innerText || ''), null, { timeout: 20000 });
    await v.locator('input[type=file]').first().setInputFiles(DOC); await page.waitForTimeout(1500);
    await v.getByRole('button', { name: /^Ler documento$/ }).click();
    await page.waitForFunction(() => /Arquivo lido, mas o documento ainda NÃO foi enviado/.test(document.getElementById('view-planejamentoPreparacaoR80')?.innerText || ''), null, { timeout: 20000 });
    await v.getByRole('button', { name: /^Confirmar e enviar documento$/ }).click();
    await v.getByRole('button', { name: /^Confirmar esta ação$/ }).click({ timeout: 10000 }); // conferência do texto
    await page.waitForFunction(() => !/Confira o documento:/.test(document.getElementById('view-planejamentoPreparacaoR80')?.innerText || ''), null, { timeout: 30000 });
    await page.waitForTimeout(2000);
  }, () => esperar(async () => { const c = await ciclo(); return c?.incluido === true && c.documentos?.confirmacoes ? `ciclo ${CICLO} incluído · revisão ${c.revisao} · documento confirmado` : null; }, 20000))) return;

  // 2. Chris abre o editor oficial, cria 2 conteúdos, salva e envia para a Amanda revisar
  if (!await passo('2 Chris cria conteúdos e envia para revisão', 'Chris', async page => {
    await abrirCentral(page, 'view-estrategiaCp109');
    const v = page.locator('#view-estrategiaCp109'); await v.locator('select').first().waitFor({ timeout: 20000 });
    await v.locator('select').first().selectOption({ label: NOME }); await v.locator('input[type=month]').first().fill(MES);
    await v.getByRole('button', { name: /Abrir cliente e mês/ }).click();
    await v.getByRole('button', { name: /Abrir editor oficial do mês/ }).click({ timeout: 20000 });
    await page.waitForSelector('#ed172_pecas', { timeout: 30000 });
    await page.getByRole('button', { name: /^Começar criação$/ }).click();
    await page.waitForFunction(() => /A ação foi confirmada no servidor|Versão confirmada no servidor/.test(document.getElementById('planejamentoEditorI172')?.innerText || ''), null, { timeout: 30000 });
    for (const [titulo, dia] of [[TITULO1, '3'], [TITULO2, '10']]) {
      // o rodapé fixo do editor cobre botões rolados para o fim da tela → centraliza antes de clicar
      const novo = page.getByRole('button', { name: /^\+ Novo conteúdo$/ }).first(); await novo.evaluate(el => el.scrollIntoView({ block: 'center' })); await page.waitForTimeout(400); await novo.click(); await page.waitForTimeout(1200);
      // o conteúdo novo nasce com day:1 e vai para o topo da lista ordenada → identifica pelo título vazio, não pela posição
      const item = await page.evaluate(() => { const els = [...document.querySelectorAll('#planejamentoEditorI172 [data-item][data-field="name"]')]; return (els.find(e => !e.value.trim()) || els.at(-1))?.dataset.item; });
      const campo = f => `#planejamentoEditorI172 [data-item="${item}"][data-field="${f}"]`;
      await page.fill(campo('name'), titulo); await page.dispatchEvent(campo('name'), 'input'); await page.dispatchEvent(campo('name'), 'change');
      await page.fill(campo('day'), dia); await page.dispatchEvent(campo('day'), 'change');
      await page.fill(campo('desc'), 'Roteiro do ensaio J06: abertura, demonstração, encerramento com CTA.'); await page.dispatchEvent(campo('desc'), 'change');
      await page.fill(campo('legenda'), 'Legenda do ensaio J06 #bluefit'); await page.dispatchEvent(campo('legenda'), 'change');
      if (await page.locator(campo('fmt')).isVisible().catch(() => false)) { await page.fill(campo('fmt'), 'Reel'); await page.dispatchEvent(campo('fmt'), 'change'); }
      const refs = page.locator(`#planejamentoEditorI172 [data-item="${item}"][data-field="referenciaDispensada"]`); if (await refs.isVisible().catch(() => false)) await refs.check();
      // salva a cada conteúdo (o rascunho com alterações pendentes trava "+ Novo conteúdo")
      await page.getByRole('button', { name: /^Salvar conteúdos$/ }).click();
      // o cabeçalho do cartão vem da versão do servidor: quando mostra o título, o salvar foi confirmado
      await page.waitForFunction(t => [...document.querySelectorAll('#planejamentoEditorI172 article h3')].some(h => h.textContent.trim() === t), titulo, { timeout: 30000 }); await page.waitForTimeout(1000);
    }
    // "Versão confirmada no servidor." = nada pendente; se restar alteração, o próprio editor avisa em [role=alert]
    const txtEditor = await page.evaluate(() => document.getElementById('planejamentoEditorI172')?.innerText || '');
    if (/Alterações no rascunho/.test(txtEditor)) { const alerta = await page.evaluate(() => [...document.querySelectorAll('#planejamentoEditorI172 [role=alert]')].map(e => e.textContent.trim()).join(' | ')); throw new Error('editor ainda com alterações não salvas · ' + alerta.slice(0, 200)); }
    await page.getByRole('button', { name: /^Enviar para a Amanda revisar$/ }).click();
    // conferência antes do envio, se aparecer
    try { await page.getByRole('button', { name: /^Confirmar (esta ação|envio|e enviar)/ }).click({ timeout: 6000 }); } catch {}
    await page.waitForTimeout(6000);
  }, () => esperar(async () => { const cal = await calendario(); const n = itensMes(cal).filter(i => [TITULO1, TITULO2].includes(i.name)).length; const c = await ciclo(); return n === 2 ? `2 conteúdos salvos no calendário · ciclo revisão ${c?.revisao}` : (cal ? `calendário com ${itensMes(cal).length} itens do mês` : null); }, 25000))) return;

  // 2b. V3: a Amanda RECEBE o calendário para aprovar — aviso do servidor "Calendário para revisar" e revisão idêntica ao que o Chris salvou
  { const t2 = Date.now(), r = await chegadaAmanda({ amb, nav, erroGrave, ciclo: CICLO, cliente: CLIENTE, mes: MES, titulos: [TITULO1, TITULO2], rotulo: 'J06' });
    registrar({ jornada: id, caso: '2b Amanda recebe o aviso e a revisão mostra os conteúdos exatamente como o Chris salvou', ok: r.ok, ms: Date.now() - t2, detalhe: r.detalhe }); if (!r.ok) return; }

  // 3a. Antes da liberação, o cliente NÃO pode ver o mês (contraprova permanente: o mutante "qualquer mês liberado" cai aqui)
  if (!await passo('3a Cliente não vê o mês antes da liberação', null, async page => {
    await page.goto(amb.url('calendario.html', `&cliente=${CLIENTE}&t=tok-${CLIENTE}&mes=${MES}`), { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.body.innerText.includes('Bluefit') || document.body.innerText.length > 400, null, { timeout: 30000 }); await page.waitForTimeout(6000);
  }, async page => {
    const visivel = await page.evaluate(() => document.body.innerText); const html = await page.evaluate(() => document.body.innerHTML);
    const ok = /Calendário em produção/.test(visivel) && !visivel.includes(TITULO1) && !visivel.includes(TITULO2);
    const noDom = html.includes(TITULO1) ? ' · ATENÇÃO F-11: o título existe no DOM (oculto) antes da liberação' : '';
    return ok ? 'tela "Calendário em produção", nenhum título visível' + noDom : null; })) return;

  // 3. Amanda conclui a revisão (libera ao cliente)
  if (!await passo('3 Amanda conclui a revisão e libera', 'Amanda', async page => {
    await abrirCentral(page, 'view-planejamentoPreparacaoR80'); await page.waitForTimeout(3000); await escolherMesCentral(page, MES);
    const v = page.locator('#view-planejamentoPreparacaoR80');
    const sel = v.locator('select').last();
    const opt = await sel.locator('option').filter({ hasText: new RegExp(NOME) }).first().getAttribute('value'); await sel.selectOption(opt);
    await v.getByRole('button', { name: /Abrir documentos deste cliente/ }).click();
    const aba = v.getByRole('button', { name: /^Criar e aprovar$/ }).first(); await aba.waitFor({ timeout: 20000 }); await aba.evaluate(el => el.scrollIntoView({ block: 'center' })); await aba.click();
    await page.waitForFunction(() => /Amanda precisa revisar esta versão/.test(document.getElementById('view-planejamentoPreparacaoR80')?.innerText || ''), null, { timeout: 30000 }); await page.waitForTimeout(2500);
    const abrirRev = page.getByRole('button', { name: /^Revisar e aprovar este calendário$/ }).first(); await abrirRev.evaluate(el => el.scrollIntoView({ block: 'center' })); await abrirRev.click();
    await page.waitForSelector('#planejamentoEditorI172 article', { timeout: 30000 }); await page.waitForTimeout(2000);
    const btn = page.getByRole('button', { name: /Concluir revisão do calendário|Aprovar e liberar calendário/ }).first();
    await btn.waitFor({ timeout: 30000 }); await btn.evaluate(el => el.scrollIntoView({ block: 'center' })); await btn.click();
    const conf = page.locator('#ed172_confirma_publicacao'); try { await conf.waitFor({ timeout: 6000 }); await conf.check(); } catch {}
    try { await page.getByRole('button', { name: /^(Confirmar|Liberar|Aprovar)/ }).filter({ hasNotText: /Devolver|Voltar|Cancelar/ }).last().click({ timeout: 8000 }); } catch {}
    await page.waitForTimeout(8000);
  }, () => esperar(async () => { const cal = await calendario(); const ap = cal?.aprovacaoMeses?.[MES]; const st = typeof ap === 'string' ? ap : ap?.status || ap?.estado; return /liberado/.test(String(st || '')) ? `aprovacaoMeses[${MES}] = ${st}` : null; }, 25000))) return;

  // 4. Cliente lê pelo link público (calendario.html?cliente=&t=&mes=)
  if (!await passo('4 Cliente lê o calendário liberado pelo link', null, async page => {
    await page.goto(amb.url('calendario.html', `&cliente=${CLIENTE}&t=tok-${CLIENTE}&mes=${MES}`), { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => /Liberado — o cliente já vê/.test(document.body.innerText), null, { timeout: 30000 });
    try { await page.getByRole('button', { name: /Lista por semana/ }).click({ timeout: 5000 }); } catch {}
    await page.waitForFunction(t => (document.body.innerText + ' ' + document.body.innerHTML).includes(t), TITULO1, { timeout: 20000 });
  }, async page => { const txt = await page.evaluate(() => document.body.innerText + ' ' + document.body.innerHTML); const lib = /Liberado — o cliente já vê/.test(txt); return lib && txt.includes(TITULO1) && txt.includes(TITULO2) ? 'mês liberado · os 2 títulos aparecem para o cliente' : (lib ? 'liberado, mas títulos não encontrados' : null); })) return;

  // 4b. V3: o cliente vê EXATAMENTE o que a Amanda aprovou (aprovado = calendário = cópia do cliente = tela do cliente, campo por campo)
  { const t4 = Date.now(), r = await chegadaCliente({ amb, nav, erroGrave, cliente: CLIENTE, nome: NOME, mes: MES, titulos: [TITULO1, TITULO2], token: `tok-${CLIENTE}`, rotulo: 'J06' });
    registrar({ jornada: id, caso: '4b o cliente vê exatamente o que a Amanda aprovou, campo por campo', ok: r.ok, ms: Date.now() - t4, detalhe: r.detalhe }); }

  // 5. Luís vê o calendário do cliente em modo gravação
  await passo('5 Luís vê o calendário em modo gravação', 'Luís', async page => {
    await page.evaluate(() => window.irParaCalendarioDeCampo());
    await page.waitForSelector('#campoClientes', { timeout: 15000 });
    const alvo = page.locator('#campoClientes').getByText(new RegExp(NOME)).first(); await alvo.click({ timeout: 10000 });
    await page.waitForFunction(t => (document.getElementById('campoConteudo')?.innerText || '').includes(t), TITULO1, { timeout: 25000 });
  }, async page => { const txt = await page.evaluate(() => document.getElementById('campoConteudo')?.innerText || ''); return txt.includes(TITULO1) ? 'conteúdo do mês visível para o filmmaker' : null; });
}
