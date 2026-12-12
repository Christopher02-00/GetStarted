// J166 — CP310 (12/12/2026): o Financeiro acusava "registros de saída diferentes" da Zeiss. O segundo registro é a marca de uma unificação
// antiga (`otica-visao-araucaria`, sem data nem competência), não uma saída. A Central já ignora pela regra R4 (alias histórico não
// completa dados da cliente ativa); o Financeiro canonizava o alias e criava o conflito, e a Zeiss sumia da lista de saídas do mês.
// Esperado, na tela do Chris:
//  1. Nenhum conflito de saída da Zeiss, e a Zeiss aparece entre as saídas do mês.
//  2. Duas saídas de verdade diferentes do mesmo cliente continuam acusadas.
import { entrarComo, foto, abrirMenuSeMovel } from '../lib/navegador.mjs';
export const id = 'J166';
export const nome = 'Saída da Zeiss: a marca da unificação antiga não vira registro de saída divergente';
const MES = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()).slice(0, 7);
const contrato = (nome, extra = {}) => ({ clienteNome: nome, plano: 'Intermediário', valorCheio: 100, valorVigente: 100, diaVencimento: 10, status: 'ativo', ativo: true, excluido: false, primeiraCompetencia: '2026-07', cortesiaMeses: [], ...extra });
const saida = (slug, nome, dia) => ({ slug, nome, dataSaida: `${MES}-${dia}`, ultimaCompetenciaPagamento: MES, statusSaida: 'programada', tipoCliente: 'mensalista', excluido: false, origemCentralEntrada: true });
const OUTRO = 'j166-outro';

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const t0 = Date.now(), caso = (c, ok, detalhe) => registrar({ jornada: id, caso: c, ok: !!ok, ms: Date.now() - t0, detalhe });
  await seed.set('contratos_cliente', 'zeiss', contrato('Zeiss')); await seed.set('contratos_cliente', OUTRO, contrato('J166 Outro'));
  await seed.set('clientes_encerrados', 'otica-visao-araucaria', { slug: 'otica-visao-araucaria', nome: 'otica-visao-araucaria', motivoDetalhe: 'Registro duplicado — unificado em zeens' });
  await seed.set('clientes_encerrados', 'saida_j166_zeiss', saida('zeiss', 'Zeiss', '28'));
  await seed.set('clientes_encerrados', 'saida_j166_a', saida(OUTRO, 'J166 Outro', '27')); await seed.set('clientes_encerrados', 'saida_j166_b', saida(OUTRO, 'J166 Outro', '28'));
  const { page, erros, fechar } = await nav.novaPagina();
  try {
    page.on('dialog', d => d.type() === 'prompt' ? d.accept('ensaio-senha-pessoal-123') : d.accept());
    await entrarComo(page, amb.url(), 'Chris'); await page.waitForTimeout(2500);
    await abrirMenuSeMovel(page);
    await page.evaluate(() => document.getElementById('navFinanceiro')?.click());
    await page.waitForFunction(() => /Carteira da competência/.test(document.getElementById('financeiroBox')?.innerText || ''), null, { timeout: 30000 });
    const r = await page.evaluate(() => ({
      conflitos: [...document.querySelectorAll('#financeiroBox [data-conflito-financeiro="SAIDA_DUPLICADA_DIVERGENTE"]')].map(e => e.dataset.conflitoCliente),
      saidas: (document.getElementById('financeiroBox').innerText.match(/Saídas: ([^\n]*)/) || [])[1] || '' }));
    await foto(page, 'J166-financeiro');
    caso('1 sem conflito de saída da Zeiss, e ela aparece entre as saídas do mês', !r.conflitos.includes('zeiss') && /Zeiss/.test(r.saidas), `conflitos: ${r.conflitos.join() || 'nenhum'} · saídas: ${r.saidas || 'nenhuma'}`);
    caso('2 duas saídas diferentes do mesmo cliente continuam acusadas', r.conflitos.includes(OUTRO), r.conflitos.join() || 'nenhum');
    const graves = erros.filter(erroGrave); caso('sem erro grave', !graves.length, graves[0] || 'ok');
  } catch (e) { await foto(page, 'J166-falha').catch(() => {}); caso('execução', false, String(e).replace(/\s+/g, ' ').slice(0, 300)); }
  finally {
    await fechar();
    for (const s of ['otica-visao-araucaria', 'saida_j166_zeiss', 'saida_j166_a', 'saida_j166_b']) await seed.set('clientes_encerrados', s, { slug: s, excluido: true, statusSaida: 'cancelada' });
    for (const [s, n] of [['zeiss', 'Zeiss'], [OUTRO, 'J166 Outro']]) await seed.set('contratos_cliente', s, contrato(n, { excluido: true, ativo: false, status: 'encerrado' }));
  }
}
