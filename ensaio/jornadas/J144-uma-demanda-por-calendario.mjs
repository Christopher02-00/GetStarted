// J144 — CP277 (29/11/2026, Chris: "para cada calendário de mês novo eu recebo 2 demandas: a automática 'Preparar calendário — <cliente> ·
// <mês>' e a manual da Amanda com o documento … Quero uma demanda só por cliente e mês"). Caso real: Stokki e VIP 2027-01 — a Amanda
// confirmou o documento (nasce a automática) e 17–24 s depois abriu "Nova demanda" para o Chris com o mesmo aviso e o link.
// Esperado, pelo clique da Amanda:
//  A. Automática primeiro: na Nova demanda para o Chris ela escolhe "É sobre o calendário de: Stokki · mês"; a mensagem e o link entram na
//     automática (histórico + mensagensAmandaCp277) e nenhuma demanda nova nasce.
//  B. Amanda primeiro: ela escreve escolhendo Hitech · mês antes de confirmar o documento; nasce a demanda dela (marcada). Ao confirmar o
//     documento, ELA vira a obrigação do calendário e a automática não nasce — uma demanda só.
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { RAIZ } from '../lib/emulador.mjs';
import { entrarComo, foto, abrirMenuSeMovel } from '../lib/navegador.mjs';
export const id = 'J144';
export const nome = 'Uma demanda só por cliente e mês: a mensagem da Amanda entra na demanda do calendário';
const { mesAtualBRT, somarMes } = await import(pathToFileURL(path.join(RAIZ, 'gs-estado-mes.mjs')).href);
const MES = somarMes(mesAtualBRT(), 12), A = 'stokki', B = 'hitech';
const TXT = path.join(RAIZ, 'ensaio/.runtime/j144-documento.txt');

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  fs.mkdirSync(path.dirname(TXT), { recursive: true });
  fs.writeFileSync(TXT, 'Documento do ensaio J144\nCampanha: verão com aulas ao ar livre\nReferência: reels com depoimento de cliente\n');
  const t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok, ms: Date.now() - t0, detalhe });
  const demandasDoCiclo = async ciclo => (await seed.listar('demandas')).filter(d => d.planejamentoI155?.ciclo === ciclo || d.calendarioCp277?.ciclo === ciclo || d.documentoUnicoCp183?.ciclo === ciclo || String(d.id || '').startsWith('sm155_' + ciclo));
  const { page, erros, fechar } = await nav.novaPagina();
  page.on('dialog', d => d.accept());
  const v = page.locator('#view-planejamentoPreparacaoR80');
  async function abrirDocumentos(cliente) {
    await abrirMenuSeMovel(page); await page.click('#navPlanejamentoPreparacaoR80');
    await page.waitForFunction(() => { const x = document.getElementById('view-planejamentoPreparacaoR80'); return x && getComputedStyle(x).display !== 'none' && x.innerText.trim().length > 50; }, null, { timeout: 20000 });
    await page.waitForTimeout(2000);
    const mesCampo = v.locator('[data-field="competencia"]').first();
    if (await mesCampo.inputValue() !== MES) { if (await mesCampo.evaluate(el => el.tagName) === 'SELECT') await mesCampo.selectOption(MES); else { await mesCampo.fill(MES); await mesCampo.dispatchEvent('change'); } await page.waitForTimeout(3000); }
    await v.locator('select[data-field="documentoClienteCp120"]').first().selectOption(cliente);
    await v.getByRole('button', { name: /Abrir documentos deste cliente/ }).click();
    await v.getByRole('button', { name: /^Confirmar esta ação$/ }).click({ timeout: 10000 }).catch(() => {});
    await page.waitForFunction(() => /No ciclo|revisão \d/.test(document.getElementById('view-planejamentoPreparacaoR80')?.innerText || ''), null, { timeout: 20000 });
  }
  async function enviarDocumento() {
    await v.locator('input[type=file]').first().setInputFiles(TXT); await page.waitForTimeout(1200);
    await v.getByRole('button', { name: /^Confirmar e enviar documento$/ }).click();
    for (let i = 0; i < 2; i++) {
      const ok = await page.waitForFunction(() => [...document.querySelectorAll('#view-planejamentoPreparacaoR80 button')].some(b => /^Confirmar esta ação$/.test(b.textContent.trim()) && b.offsetParent), null, { timeout: 30000 }).then(() => true).catch(() => false);
      if (!ok) break; const b = v.getByRole('button', { name: /^Confirmar esta ação$/ }); if (!(await b.count())) break; await b.first().click(); await page.waitForTimeout(2500);
    }
    await page.waitForFunction(() => !/Confira o documento:/.test(document.getElementById('view-planejamentoPreparacaoR80')?.innerText || ''), null, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(3000);
  }
  async function escreverAoChris(ciclo, titulo, link) {
    await page.evaluate(() => window.abrirModalNovaDemanda());
    await page.fill('#novoTituloModal', titulo); await page.fill('#novaDescModal', 'Documento enviado; segue o link.'); await page.fill('#novoLinkAnexoModal', link);
    await page.selectOption('#novoDestinatarioModal', 'Chris'); await page.dispatchEvent('#novoDestinatarioModal', 'change');
    await page.waitForFunction(c => [...(document.getElementById('calendarioCp277Modal')?.options || [])].some(o => o.value === c), ciclo, { timeout: 20000 });
    await page.selectOption('#calendarioCp277Modal', ciclo);
    await page.click('#btnCriarModal');
    await page.waitForFunction(() => !document.getElementById('overlayView')?.classList.contains('show'), null, { timeout: 30000 });
  }
  try {
    await entrarComo(page, amb.url(), 'Amanda'); await page.waitForTimeout(2500);
    // A) automática primeiro
    const cA = `${MES}__${A}`, linkA = 'https://drive.google.com/j144-stokki';
    await abrirDocumentos(A); await enviarDocumento();
    const antesA = await demandasDoCiclo(cA);
    const automatica = antesA.find(d => String(d.id).startsWith('sm155_' + cA) && d.destinatario === 'Chris');
    await escreverAoChris(cA, 'Referências e campanha stokki finalizadas (J144)', linkA); await page.waitForTimeout(2500);
    const depoisA = await demandasDoCiclo(cA), todasA = (await seed.listar('demandas')).filter(d => /J144/.test(String(d.titulo || '')));
    const autoDepois = depoisA.find(d => d.id === automatica?.id);
    const okA = !!automatica && autoDepois?.mensagensAmandaCp277?.some(m => m.linkAnexo === linkA) && (autoDepois.historico || []).some(h => /Mensagem da Amanda juntada/.test(h.acao)) && todasA.length === 0;
    fim('A Automática primeiro: a mensagem e o link da Amanda entram na demanda "Preparar calendário" e nenhuma demanda nova nasce', okA,
      `automática ${automatica ? 'existe' : 'NÃO nasceu'} · mensagem juntada ${autoDepois?.mensagensAmandaCp277?.length || 0} · demandas novas com o título ${todasA.length}`);
    // B) Amanda primeiro
    const cB = `${MES}__${B}`, linkB = 'https://drive.google.com/j144-hitech';
    await entrarComo(page, amb.url(), 'Amanda'); await page.waitForTimeout(2500);
    await abrirDocumentos(B);
    await escreverAoChris(cB, 'Campanhas e referências hitech (J144)', linkB); await page.waitForTimeout(2500);
    const daAmanda = (await seed.listar('demandas')).find(d => d.calendarioCp277?.ciclo === cB);
    await enviarDocumento();
    const depoisB = await demandasDoCiclo(cB), plano = (await seed.listar('planejamento_social_i155')).find(x => x.id === cB);
    const abertasChris = depoisB.filter(d => d.destinatario === 'Chris' && !['aprovada', 'cancelada', 'cancelado'].includes(d.status) && d.excluido !== true);
    const daAmandaDepois = depoisB.find(d => d.id === daAmanda?.id);
    const okB = !!daAmanda && plano?.documentos?.obrigacaoChrisCp183?.id === daAmanda.id && daAmandaDepois?.documentoUnicoCp183?.ciclo === cB && !depoisB.some(d => String(d.id).startsWith('sm155_' + cB)) && abertasChris.length === 1;
    const graves = erros.filter(erroGrave);
    await foto(page, 'J144-amanda');
    fim('B Amanda primeiro: a demanda dela vira a oficial do calendário ao confirmar o documento e a automática não nasce', okB && !graves.length,
      `demanda da Amanda ${daAmanda ? 'criada' : 'NÃO'} · obrigação do mês = ${plano?.documentos?.obrigacaoChrisCp183?.id === daAmanda?.id ? 'a da Amanda' : (plano?.documentos?.obrigacaoChrisCp183?.id || '—')} · automática ${depoisB.some(d => String(d.id).startsWith('sm155_' + cB)) ? 'NASCEU' : 'não nasceu'} · abertas para o Chris ${abertasChris.length}${graves.length ? ' · erro: ' + graves[0] : ''}`);
  } catch (e) { await foto(page, 'J144-falha'); fim('Uma demanda por calendário', false, String(e).replace(/\s+/g, ' ').slice(0, 260)); } finally { await fechar(); }
}
