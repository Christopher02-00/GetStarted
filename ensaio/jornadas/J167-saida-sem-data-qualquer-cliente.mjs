// J167 — CP314 (12/12/2026, regra nº 1): a J166 tirou o aviso falso de saída da Zeiss pela regra da família dela; a mesma marca de
// arquivo (registro sem nenhuma data) em outro cliente ainda apagaria a saída verdadeira e travaria o Financeiro.
// Esperado, na tela do Chris, para clientes sem nenhuma regra própria:
//  1. Cliente com a saída datada + uma marca sem data: sem conflito, e a saída aparece no mês.
//  2. Cliente com duas marcas sem data + saída só com a última competência: igual.
//  3. Duas saídas datadas diferentes continuam acusadas (o sistema não escolhe por ninguém).
import { entrarComo, foto, abrirMenuSeMovel } from '../lib/navegador.mjs';
export const id = 'J167';
export const nome = 'Saída: marca sem data não vira registro divergente, em qualquer cliente';
const MES = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()).slice(0, 7);
const A = ['j167-marca', 'J167 Marca'], B = ['j167-duas-marcas', 'J167 Duas Marcas'], C = ['j167-divergente', 'J167 Divergente'];
const contrato = (nome, extra = {}) => ({ clienteNome: nome, plano: 'Intermediário', valorCheio: 100, valorVigente: 100, diaVencimento: 10, status: 'ativo', ativo: true, excluido: false, primeiraCompetencia: '2026-07', cortesiaMeses: [], ...extra });
const base = ([slug, nome]) => ({ slug, nome, statusSaida: 'programada', tipoCliente: 'mensalista', excluido: false, origemCentralEntrada: true });
const marca = ([slug, nome]) => ({ slug, nome, motivoDetalhe: 'Registro duplicado — unificado no cadastro atual' });
const SAIDAS = {
  j167_a: { ...base(A), dataSaida: `${MES}-28`, ultimaCompetenciaPagamento: MES }, j167_a_marca: marca(A),
  j167_b: { ...base(B), dataSaida: `${MES}-27`, ultimaCompetenciaPagamento: MES }, j167_b_marca1: marca(B), j167_b_marca2: { ...marca(B), dataSaida: '', statusSaida: 'encerrada' },
  j167_c1: { ...base(C), dataSaida: `${MES}-26`, ultimaCompetenciaPagamento: MES }, j167_c2: { ...base(C), dataSaida: `${MES}-27`, ultimaCompetenciaPagamento: MES },
};

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const t0 = Date.now(), caso = (c, ok, detalhe) => registrar({ jornada: id, caso: c, ok: !!ok, ms: Date.now() - t0, detalhe });
  for (const [s, n] of [A, B, C]) await seed.set('contratos_cliente', s, contrato(n));
  for (const [d, v] of Object.entries(SAIDAS)) await seed.set('clientes_encerrados', d, v);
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
    await foto(page, 'J167-financeiro');
    const det = `conflitos: ${r.conflitos.join() || 'nenhum'} · saídas: ${r.saidas || 'nenhuma'}`;
    caso('1 saída datada + marca sem data: sem conflito, e a saída aparece no mês', !r.conflitos.includes(A[0]) && r.saidas.includes(A[1]), det);
    caso('2 duas marcas sem data: também não disputam com a saída', !r.conflitos.includes(B[0]) && r.saidas.includes(B[1]), det);
    caso('3 duas saídas datadas diferentes continuam acusadas', r.conflitos.includes(C[0]) && !r.saidas.includes(C[1]), det);
    const graves = erros.filter(erroGrave); caso('sem erro grave', !graves.length, graves[0] || 'ok');
  } catch (e) { await foto(page, 'J167-falha').catch(() => {}); caso('execução', false, String(e).replace(/\s+/g, ' ').slice(0, 300)); }
  finally {
    await fechar();
    for (const [d, v] of Object.entries(SAIDAS)) await seed.set('clientes_encerrados', d, { ...v, excluido: true, statusSaida: 'cancelada' });
    for (const [s, n] of [A, B, C]) await seed.set('contratos_cliente', s, contrato(n, { excluido: true, ativo: false, status: 'encerrado' }));
  }
}
