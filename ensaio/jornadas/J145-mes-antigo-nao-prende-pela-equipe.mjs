// J145 — CP278 (30/11/2026, Chris: "pode fazer e continuar até finalizar tudo"). Depois do CP276 restavam dois caminhos da equipe
// que marcavam `ajuste_interno` direto do navegador, sem conferir se o mês abre no editor: a reabertura por pedido do cliente
// (calendario.html V113) e a devolução da Amanda (escritorio.html I148). Mês antigo (sem preparação e sem continuidade) marcado assim
// fica preso (CP276). Esperado, pelo clique real de cada caminho:
//  1. Amanda na página do calendário (modo da equipe) tenta "Reabrir formalmente" um mês antigo liberado → o mês continua liberado.
//  2. Chris, idem → o mês continua liberado.
//  3. Amanda tenta "Pedir ajuste" num mês antigo em revisão → o mês não vira ajuste_interno.
import { entrarComo, foto } from '../lib/navegador.mjs';
export const id = 'J145';
export const nome = 'Mês antigo não fica preso em ajuste pelos caminhos da equipe (reabrir e devolver)';
const CLI = 'j145-antigo', LIB = '2026-08', REV = '2026-09';

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const semear = () => seed.set('calendarios', CLI, {
    client: 'Cliente J145', month: 'Setembro 2026', updatedAt: '2026-09-21T17:02:22.459Z',
    items: [{ itemId: 'calitem_j145_ago', name: 'Post agosto J145', mes: LIB, day: 5 }, { itemId: 'calitem_j145_set', name: 'Post setembro J145', mes: REV, day: 6 }],
    aprovacaoMeses: { [LIB]: { status: 'liberado', mes: LIB, por: 'Amanda', em: '2026-08-28T18:26:11.193Z' },
      [REV]: { status: 'aguardando_interna', mes: REV, por: 'Chris', em: '2026-09-20T10:00:00.000Z' } } });
  const estado = async mes => ((await seed.get('calendarios', CLI))?.aprovacaoMeses || {})[mes]?.status || '—';
  await semear();
  const graves = [];
  async function aba() { const a = await nav.novaPagina(); a.page.on('dialog', d => d.type() === 'prompt' ? d.accept('Pedido do cliente J145 trocar a foto') : d.accept()); return a; }
  let { page, erros, fechar } = await aba();
  async function trocar() { graves.push(...erros.filter(erroGrave)); await fechar(); ({ page, erros, fechar } = await aba()); }
  async function reabrir(pessoa) {
    await entrarComo(page, amb.url(), pessoa); await page.waitForTimeout(2000);
    await page.goto(amb.url('calendario.html', `&cliente=${CLI}&interno=1&mes=${LIB}`), { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => ['equipe', 'bloqueado'].includes(window.__modoCal), null, { timeout: 45000 });
    await page.waitForTimeout(3000);
    const botao = await page.evaluate(() => typeof window.reabrirCalendarioPorPedidoClienteV113 === 'function');
    if (botao) await page.evaluate(() => window.reabrirCalendarioPorPedidoClienteV113(null)).catch(() => {});
    await page.waitForTimeout(4000);
    return { botao, depois: await estado(LIB) };
  }
  try {
    const a = await reabrir('Amanda');
    fim('1 Amanda: reabrir um mês antigo pela página do calendário não o prende em ajuste', a.depois === 'liberado', `função ${a.botao ? 'existe' : 'ausente'} · mês ${LIB}: ${a.depois}`);
    await semear(); await trocar();
    const c = await reabrir('Chris');
    fim('2 Chris: reabrir um mês antigo pela página do calendário não o prende em ajuste', c.depois === 'liberado', `função ${c.botao ? 'existe' : 'ausente'} · mês ${LIB}: ${c.depois}`);
    await semear(); await trocar();
    await entrarComo(page, amb.url(), 'Amanda'); await page.waitForTimeout(2500);
    const r = await page.evaluate(([s, m]) => typeof window.devolverCalendario === 'function' ? window.devolverCalendario(s, m, null).then(x => String(x), e => 'erro: ' + e.message) : 'ausente', [CLI, REV]);
    await page.waitForTimeout(4000);
    const depois = await estado(REV); graves.push(...erros.filter(erroGrave));
    await foto(page, 'J145');
    fim('3 Amanda: "Pedir ajuste" num mês antigo em revisão não o prende em ajuste', depois !== 'ajuste_interno' && !graves.length, `retorno ${r} · mês ${REV}: ${depois}${graves.length ? ' · erro: ' + graves[0] : ''}`);
  } catch (e) { await foto(page, 'J145-falha'); fim('Mês antigo pela equipe', false, String(e).replace(/\s+/g, ' ').slice(0, 260)); } finally { await fechar(); }
}
