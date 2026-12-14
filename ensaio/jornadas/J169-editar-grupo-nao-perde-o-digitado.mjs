// J169 — CP317 (13/12/2026, Chris: "Sim, corrija"): dado novo redesenha a tela Mensalidades; o «Editar grupo» fechava e o que o Chris
// tinha digitado sumia (catálogo E25). Esperado, pelo clique:
//  1. Chris abre «Editar grupo», digita o nome e as empresas; a tela se redesenha: a lista continua aberta e o digitado continua lá.
//  2. Campo que ele não mexeu continua vindo do servidor.
//  3. Nada foi gravado (abrir, digitar e redesenhar não salvam).
import { entrarComo, foto, abrirMenuSeMovel } from '../lib/navegador.mjs';
export const id = 'J169';
export const nome = 'Mensalidades: «Editar grupo» não fecha nem perde o digitado quando a tela se redesenha';

const assinatura = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(c => [c, x[c]])) : x);

export async function executar({ seed, amb, nav, erroGrave, registrar }) {
  const t0 = Date.now(), caso = (c, ok, detalhe) => registrar({ jornada: id, caso: c, ok: !!ok, ms: Date.now() - t0, detalhe: String(detalhe).slice(0, 400) });
  const antes = assinatura(await seed.get('config_financeiro', 'cobranca_agrupada'));
  const { page, erros, fechar } = await nav.novaPagina();
  try {
    page.on('dialog', d => d.type() === 'prompt' ? d.accept('ensaio-senha-pessoal-123') : d.accept());
    await entrarComo(page, amb.url(), 'Chris'); await page.waitForTimeout(2500); await abrirMenuSeMovel(page);
    await page.evaluate(() => document.getElementById('navMensalidades')?.click());
    const grupo = page.locator('#mensalidadesBox [data-cobranca-agrupada] details');
    await grupo.waitFor({ state: 'attached', timeout: 30000 }); await grupo.scrollIntoViewIfNeeded();
    if (!(await grupo.evaluate(e => e.open))) await grupo.locator('summary').click();
    const desdeServidor = await page.inputValue('#cagDesde');
    await page.fill('#cagNome', 'J169 Grupo em edição'); await page.fill('#cagMembros', 'j169-a = 100\nj169-b = 200');
    await grupo.evaluate(e => { e.dataset.antesDoRedesenho = '1'; });
    await page.evaluate(() => window.renderMensalidades()); await page.waitForTimeout(800);
    const depois = await page.evaluate(() => { const d = document.querySelector('#mensalidadesBox [data-cobranca-agrupada] details'); const v = id => document.getElementById(id); return { redesenhou: !!d && !d.dataset.antesDoRedesenho, aberta: !!d?.open, nome: v('cagNome')?.value, membros: v('cagMembros')?.value, desde: v('cagDesde')?.value, desdePadrao: v('cagDesde')?.defaultValue }; });
    await foto(page, 'J169-editar-grupo');
    caso('1 a lista continua aberta e o digitado continua depois do redesenho', depois.redesenhou && depois.aberta && depois.nome === 'J169 Grupo em edição' && depois.membros === 'j169-a = 100\nj169-b = 200',
      `redesenhou: ${depois.redesenhou} · aberta: ${depois.aberta} · nome: ${depois.nome} · empresas: ${JSON.stringify(depois.membros)}`);
    caso('2 campo não mexido continua vindo do servidor', depois.desde === desdeServidor && depois.desde === depois.desdePadrao, `desde: ${depois.desde} · servidor: ${desdeServidor}`);
    caso('3 abrir, digitar e redesenhar não gravam nada', assinatura(await seed.get('config_financeiro', 'cobranca_agrupada')) === antes, 'grupo igual ao de antes');
    const graves = erros.filter(erroGrave); caso('sem erro grave (Chris)', !graves.length, graves[0] || 'ok');
  } catch (e) { await foto(page, 'J169-falha').catch(() => {}); caso('execução (Chris)', false, String(e).replace(/\s+/g, ' ')); }
  finally { await fechar(); }
}
