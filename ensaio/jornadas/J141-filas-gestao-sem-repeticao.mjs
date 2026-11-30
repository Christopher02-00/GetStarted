// J141 — C2 custo (29/11/2026): as filas do Chris e da Amanda (ajustes internos CP123 e, para o Chris, devoluções CP155) chamavam o
// servidor a cada 60 s e a cada foco da janela — cada chamada lê centenas de documentos (≈180–600 mil leituras/dia).
// Esperado: relógio de 5 min; focar/voltar à aba várias vezes seguidas NÃO chama de novo; focar depois de 1 min chama uma vez.
// Prova: conta, no navegador real com emulador, os pedidos `central_editor_interno_fila_cp123` enviados ao servidor.
import { entrarComo, foto } from '../lib/navegador.mjs';
export const id = 'J141';
export const nome = 'Filas da gestão não repetem a consulta a cada foco e usam relógio de 5 min';

export async function executar({ amb, nav, erroGrave, registrar }) {
  const t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok, ms: Date.now() - t0, detalhe });
  const { page, erros, fechar } = await nav.novaPagina();
  let fila = 0;
  page.on('request', r => { if (r.method() === 'POST' && (r.postData() || '').includes('central_editor_interno_fila_cp123')) fila++; });
  try {
    // relógio deslocável (só Date.now) e registro dos setInterval, antes de qualquer script do site
    await page.addInitScript(() => {
      const real = Date.now.bind(Date); window.__desvioJ141 = 0; Date.now = () => real() + window.__desvioJ141;
      const orig = window.setInterval.bind(window); window.__intervalosJ141 = [];
      window.setInterval = (fn, ms, ...a) => { try { window.__intervalosJ141.push({ ms, src: String(fn).slice(0, 400) }); } catch {} return orig(fn, ms, ...a); };
    });
    await entrarComo(page, amb.url(), 'Chris');
    const esperar = async (fn, ms = 30000) => { const f = Date.now() + ms; while (Date.now() < f) { if (await fn()) return true; await page.waitForTimeout(500); } return false; };
    const abriu = await esperar(async () => fila >= 1, 45000); await page.waitForTimeout(3000);
    const base = fila;
    // 1) focos e voltas à aba seguidos, logo depois de conferir
    for (let i = 0; i < 5; i++) { await page.evaluate(() => { window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange')); }); await page.waitForTimeout(300); }
    await page.waitForTimeout(3000); const repetidas = fila - base;
    fim('1 Ao abrir, a fila confere; focar a janela 5 vezes seguidas não chama o servidor de novo', abriu && repetidas === 0, `ao abrir ${abriu ? base + ' chamada(s)' : 'NÃO chamou'} · depois de 5 focos seguidos +${repetidas}`);
    // 2) focar depois de 2 minutos sem conferir: chama uma vez
    await page.evaluate(() => { window.__desvioJ141 += 120000; window.dispatchEvent(new Event('focus')); });
    const voltou = await esperar(async () => fila > base + repetidas, 15000);
    fim('2 Focar depois de 2 min sem conferir chama a fila uma vez', voltou, `chamadas depois do foco tardio: ${fila - base - repetidas}`);
    // 3) o relógio da fila é de 5 min (nenhum relógio de 60 s chama a fila)
    const ints = await page.evaluate(() => window.__intervalosJ141 || []);
    const de60 = ints.filter(x => x.ms === 60000 && /atualizarFilaInternaCp123|atualizarRetornosMensaisCp155/.test(x.src));
    const de5min = ints.filter(x => x.ms === 300000 && /rodar\(\)/.test(x.src));
    const graves = erros.filter(erroGrave);
    await foto(page, 'J141-chris');
    fim('3 O relógio das filas é de 5 min (não há relógio de 60 s chamando a fila)', !de60.length && de5min.length >= 1 && !graves.length,
      `relógios de 60 s na fila: ${de60.length} · de 5 min: ${de5min.length}${graves.length ? ' · erro: ' + graves[0] : ''}`);
  } catch (e) { await foto(page, 'J141-falha'); fim('Filas da gestão', false, String(e).replace(/\s+/g, ' ').slice(0, 220)); } finally { await fechar(); }
}
