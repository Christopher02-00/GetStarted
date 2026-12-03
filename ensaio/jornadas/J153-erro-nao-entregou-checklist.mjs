// J153 — CP293 (03/12/2026, pedido da Amanda aprovado pelo Chris). Aba Capacidade: novo erro "Não entregou o checklist do dia"
// (grupo Todos, 5%), lançado à mão pela Amanda ou pelo Chris, no mesmo padrão dos outros erros. Pelo clique real:
//  1. O erro novo aparece na lista de erros de qualquer pessoa (Cecília e Helo), e os erros que já existiam continuam lá.
//  2. A Amanda lança o erro para a Cecília (segurando o botão, com motivo): gravado com item, texto, 5% e o dia de hoje,
//     e aparece no histórico do gráfico dela.
import { entrarComo, foto, abrirMenuSeMovel } from '../lib/navegador.mjs';
export const id = 'J153';
export const nome = 'Capacidade: erro novo "Não entregou o checklist do dia", lançado pela Amanda e visto no gráfico';
const COL = 'capacidade_lancamentos_cp279';
const hojeSP = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const lanc = async () => (await seed.listar(COL)).map(x => x.data || x).filter(l => l.item === 'er_checklist');
  const { page, erros, fechar } = await nav.novaPagina();
  try {
    const abrir = async () => {
      await entrarComo(page, amb.url('escritorio.html', '&capPrimeiro=2026-12'), 'Amanda'); await page.waitForTimeout(1500);
      await abrirMenuSeMovel(page);
      await page.locator('#navCapacidade').click();
      await page.waitForFunction(() => { const b = document.getElementById('capacidadeBoxCp279'); return b && /Bônus|gráfico/i.test(b.textContent) && !/Abrindo/.test(b.textContent); }, null, { timeout: 30000 });
    };
    await abrir();
    const itensErro = async pessoa => {
      await page.locator(`[data-cap="abrir"][data-pessoa="${pessoa}"]`).click();
      await page.locator('[data-cap="tipo"][data-tipo="erro"]').click();
      return page.$$eval('[data-cap="item"]', bs => bs.map(b => b.dataset.item + '|' + b.textContent.replace(/\s+/g, ' ').trim()));
    };
    const cec = await itensErro('Cecília');
    const tem = (l, k) => l.some(x => x.startsWith(k + '|'));
    const textoNovo = (cec.find(x => x.startsWith('er_checklist|')) || '').split('|')[1] || '';
    await page.locator('[data-cap="item"][data-item="er_checklist"]').click();
    await page.locator('#cap279motivo').fill('Checklist de ontem não foi entregue até o fim do expediente (J153).');
    await page.locator('[data-cap="segurar"]').hover(); await page.mouse.down(); await page.waitForTimeout(1900); await page.mouse.up();
    let l = []; for (let i = 0; i < 15 && !l.length; i++) { await page.waitForTimeout(1000); l = await lanc(); }
    const e = l.find(x => x.pessoa === 'Cecília');
    await page.waitForTimeout(2000);
    const hist = await page.locator('#capacidadeBoxCp279').textContent();
    await foto(page, 'J153-erro-checklist');
    fim('2 a Amanda lança o erro para a Cecília: gravado (item, texto, 5%, hoje) e aparece no histórico',
      e && e.tipo === 'erro' && e.itemTexto === 'Não entregou o checklist do dia' && e.pontos === 5 && e.dia === hojeSP() && e.lancadoPor === 'Amanda' && /Não entregou o checklist do dia/.test(hist),
      e ? `${e.itemTexto} · −${e.pontos} · dia ${e.dia} · por ${e.lancadoPor} · histórico ${/Não entregou o checklist do dia/.test(hist) ? 'mostra' : 'NÃO mostra'}` : 'nada gravado');
    await abrir();
    const helo = await itensErro('Helo');
    fim('1 o erro novo aparece para qualquer pessoa e os antigos continuam', tem(cec, 'er_checklist') && tem(helo, 'er_checklist') && /Não entregou o checklist do dia/.test(textoNovo) && /5%/.test(textoNovo) && tem(cec, 'er_falta') && tem(cec, 'er_sem_resposta') && tem(helo, 'er_ed_atraso'),
      `Cecília: ${textoNovo || 'SEM o erro novo'} · Helo ${tem(helo, 'er_checklist') ? 'com' : 'SEM'} · antigos ${tem(cec, 'er_falta') && tem(cec, 'er_sem_resposta') ? 'ok' : 'FALTANDO'}`);
    const graves = erros.filter(erroGrave);
    fim('sem erro grave', !graves.length, graves[0] || 'ok');
  } catch (err) { await foto(page, 'J153-falha'); fim('execução', false, String(err).replace(/\s+/g, ' ').slice(0, 300)); }
  finally { await fechar(); }
}
