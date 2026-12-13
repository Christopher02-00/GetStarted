// J164 — CP308 (12/12/2026, Chris: "Calendários arquivados" não mostrava janeiro/2027 dos clientes que saíram, arquivado pelo CP307).
// A lista passava pelo filtro da carteira (V127), e mês depois da saída está sempre fora da carteira.
// Esperado, pelo clique, como Chris e como Amanda (Central de Calendários → Revisar e enviar → Calendários arquivados):
//  1. O mês arquivado de quem saiu aparece com "Abrir para conferência" e a orientação, sem "Reabrir por 30 dias" (a reabertura recusa quem saiu).
//  2. "Abrir para conferência" mostra o conteúdo daquele mês.
//  3. Cliente da carteira continua com "Reabrir por 30 dias".
//  4. Mês não arquivado de quem saiu continua fora de tudo, e cliente excluído não aparece.
import { entrarComo, foto } from '../lib/navegador.mjs';
import { mesEnsaio, mesEscrito } from '../lib/meses.mjs';
export const id = 'J164';
export const nome = 'Calendários arquivados mostra também os meses de clientes que saíram (consulta, sem reabrir)';
const DEZ = mesEnsaio(), JAN = mesEnsaio(1), EM = DEZ + '-01T12:00:00.000Z';
const SAIU = 'j164-saiu', FICA = 'j164-fica', LIVRE = 'j164-livre', EXCL = 'j164-excluido';
const NOMES = { [SAIU]: 'J164 Saiu', [FICA]: 'J164 Fica', [LIVRE]: 'J164 Livre', [EXCL]: 'J164 Excluído' };
const TITULO = 'Conteúdo de janeiro J164';

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const cal = (slug, status) => ({ client: NOMES[slug], updatedAt: EM, items: [{ itemId: 'calitem_' + slug.replace('-', '_'), name: TITULO, desc: 'Roteiro J164 preservado', mes: JAN, day: 8, fmt: 'Reels' }],
    aprovacaoMeses: { [JAN]: { status, mes: JAN, por: 'Amanda', em: EM, ...(status === 'arquivado' ? { arquivadoPor: 'Sistema · saída do cliente', arquivadoEm: EM, arquivamentoManual: true } : {}) } } });
  const saida = { tipoCliente: 'mensalista', dataSaida: DEZ + '-28' };
  const config = { [SAIU]: saida, [FICA]: { tipoCliente: 'mensalista' }, [LIVRE]: saida, [EXCL]: { ...saida, excluido: true } };
  for (const s of Object.keys(NOMES)) {
    await seed.set('clientes_config', s, { nome: NOMES[s], modoAprovacaoCliente: 'manual', excluido: false, ...config[s] });
    await seed.set('calendarios', s, cal(s, s === LIVRE ? 'liberado' : 'arquivado'));
  }
  await amb.aguardarFunctionsOciosas?.();

  for (const pessoa of ['Chris', 'Amanda']) {
    const { page, erros, fechar } = await nav.novaPagina(), t0 = Date.now();
    const fim = (caso, ok, detalhe) => registrar({ jornada: id, caso: `${pessoa}: ${caso}`, ok: !!ok, ms: Date.now() - t0, detalhe });
    try {
      await entrarComo(page, amb.url(), pessoa); await page.waitForTimeout(2500);
      await page.evaluate(() => irPara('calendarios', document.getElementById('navCalendarios')));
      await page.locator('#view-calendarios [data-calsub="envio"]').click({ timeout: 20000 });
      const arquivo = page.locator('#filaEnvioCalendarios [data-calendarios-arquivo-historico]');
      await arquivo.waitFor({ timeout: 30000 });
      await arquivo.locator('summary').click();
      const linha = slug => arquivo.locator('.item').filter({ hasText: NOMES[slug] });
      const texto = async slug => (await linha(slug).count()) ? (await linha(slug).first().innerText()).replace(/\s+/g, ' ') : '';
      await foto(page, `J164-${pessoa}-arquivados`);

      const saiu = await texto(SAIU), fica = await texto(FICA);
      fim('1 mês arquivado de quem saiu aparece, com consulta e orientação, sem reabrir',
        saiu.toLowerCase().includes(mesEscrito(JAN)) && /Abrir para conferência/.test(saiu) && /fora da carteira/i.test(saiu) && !/Reabrir por 30 dias/.test(saiu), saiu || 'não aparece na lista');
      fim('3 cliente da carteira continua com "Reabrir por 30 dias"', /Reabrir por 30 dias/.test(fica) && !/fora da carteira/i.test(fica), fica || 'não aparece na lista');
      const tudo = await page.locator('#filaEnvioCalendarios').innerText();
      fim('4 mês não arquivado de quem saiu e cliente excluído continuam fora', !tudo.includes(NOMES[LIVRE]) && !tudo.includes(NOMES[EXCL]), `contador: ${(await arquivo.locator('summary').innerText()).trim()}`);

      if (!saiu) { fim('2 "Abrir para conferência" mostra o conteúdo', false, 'sem a linha não há o que clicar'); continue; }
      await linha(SAIU).first().getByRole('button', { name: 'Abrir para conferência' }).click();
      await page.waitForFunction(t => (document.getElementById('arquivoCalendarioInterno')?.innerText || '').includes(t), TITULO, { timeout: 20000 });
      const aberto = (await page.locator('#arquivoCalendarioInterno').innerText()).replace(/\s+/g, ' ');
      const graves = erros.filter(erroGrave);
      await foto(page, `J164-${pessoa}-aberto`);
      fim('2 "Abrir para conferência" mostra o conteúdo', aberto.includes(NOMES[SAIU]) && aberto.includes('Roteiro J164 preservado') && !graves.length, graves[0] || aberto.slice(0, 160));
    } catch (e) { await foto(page, `J164-${pessoa}-falha`).catch(() => {}); fim('fluxo', false, String(e).replace(/\s+/g, ' ').slice(0, 400)); }
    finally { await fechar(); }
  }
  // não deixa clientes fictícios para as jornadas seguintes
  for (const s of Object.keys(NOMES)) { await seed.set('clientes_config', s, { nome: NOMES[s], excluido: true, ativo: false }); await seed.set('calendarios', s, { client: NOMES[s], items: [], excluido: true, updatedAt: EM }); }
}
