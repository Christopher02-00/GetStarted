// J29 — Cobrança agrupada (empresas do Otávio, 09/11/2026): 1 cobrança no pagador (Zeiss, R$ 4.500) e as
// empresas cobertas mostram a sua parte, sem cobrança própria. O Chris monta o grupo em Mensalidades; a conta
// fecha (4.500 − 800 − 700 = 3.000 da Zeiss) e a Régua só mostra a Zeiss. Contraprova: no main não há editor.
// CP292 (03/12): as empresas cobertas aparecem só dentro do card do grupo; a linha da Zeiss diz "Empresas do Otávio (grupo · N empresas)".
import { entrarComo, foto, abrirMenuSeMovel } from '../lib/navegador.mjs';
export const id = 'J29';
export const nome = 'Cobrança agrupada: grupo salvo → empresas cobertas com a parte → Régua só cobra o pagador';

const hoje = new Date();
const MES = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()).slice(0, 7); // fuso do site
const contrato = (nome, valor) => ({ clienteNome: nome, plano: 'Intermediário', valorCheio: valor, valorVigente: valor, diaVencimento: 10, status: 'ativo', ativo: true, excluido: false, primeiraCompetencia: '2026-07', cortesiaMeses: [] });

async function abrir(page, navId, boxId, texto) {
  await abrirMenuSeMovel(page);
  await page.evaluate(n => document.getElementById(n)?.click(), navId);
  // 02/12/2026: do dia 1 ao 10 (vencimento semeado no dia 10) a Zeiss fica no bloco fechado "ainda a vencer"; innerText não lê <details> fechado.
  await page.waitForFunction(([b, t]) => (document.getElementById(b)?.textContent || '').includes(t), [boxId, texto], { timeout: 30000 });
}

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  await seed.set('contratos_cliente', 'zeiss', contrato('Zeiss', 4500));
  await seed.set('contratos_cliente', 'j29-otica', contrato('J29 Ótica Hauer', 800));
  await seed.set('contratos_cliente', 'j29-clinica', contrato('J29 Clínica São José', 1));
  // empresa nova entra com o 1º mês em cortesia (cadastro da Central): o documento isento também mostra a parte do grupo
  await seed.set('pagamentos_mensais', `j29-otica_${MES}`, { cliente: 'j29-otica', clienteNome: 'J29 Ótica Hauer', competencia: MES, valorDevido: 800, diaVencimento: 10, status: 'isento', cortesiaDoMes: true, motivoIsencao: 'cortesia combinada para este mês', pagoEm: '', comprovante: '', excluido: false });
  const { page, erros, fechar } = await nav.novaPagina();
  const t0 = Date.now();
  const caso = (c, ok, detalhe) => registrar({ jornada: id, caso: c, ok, ms: Date.now() - t0, detalhe });
  try {
    page.on('dialog', d => d.type() === 'prompt' ? d.accept('ensaio-senha-pessoal-123') : d.accept());
    await entrarComo(page, amb.url(), 'Chris'); await page.waitForTimeout(2500);
    await abrir(page, 'navMensalidades', 'mensalidadesBox', 'Dia 10');
    const temEditor = await page.locator('#cagPagador').count();
    caso('editor do grupo em Mensalidades', temEditor === 1, `#cagPagador: ${temEditor}`);
    if (!temEditor) { await foto(page, 'J29-sem-editor'); return; }
    await page.evaluate(() => document.querySelector('[data-cobranca-agrupada] details')?.setAttribute('open', ''));
    await page.fill('#cagPagador', 'zeiss'); await page.fill('#cagDesde', MES); await page.fill('#cagNome', 'Empresas do Otávio'); // CP318: o nome não vem mais preenchido pelo código
    await page.fill('#cagMembros', 'j29-otica = 800\nj29-clinica = 700');
    await page.evaluate(() => window.salvarCobrancaAgrupadaV104());
    await page.waitForSelector('[data-grupo-cobranca][data-grupo-fecha="true"]', { timeout: 30000 });
    const doc = await seed.get('config_financeiro', 'cobranca_agrupada');
    const gravou = doc?.revisao === 1 && doc?.grupos?.[0]?.pagador === 'zeiss' && doc.grupos[0].membros?.length === 2;
    caso('grupo gravado em config_financeiro', gravou, JSON.stringify(doc?.grupos?.[0] || null).slice(0, 160));
    const texto = await page.locator('#mensalidadesBox').innerText();
    const card = await page.locator('[data-cobranca-agrupada]').innerText();
    const lista = await page.locator('#mensalidadesBox .faixaItens').allInnerTexts().then(t => t.join('\n'));
    caso('conta fecha: Zeiss fica com R$ 3.000', /Conta fechada/i.test(texto) && /3\.000,00/.test(texto), texto.match(/Zeiss \(restante\)[^\n]*/)?.[0] || 'sem restante');
    // CP292 (03/12, Chris): o grupo aparece numa linha só — as empresas cobertas ficam dentro do card e não se repetem soltas na lista
    caso('grupo numa linha só: as 2 empresas só dentro do card; a linha da Zeiss diz que é o grupo',
      /J29 Ótica Hauer/.test(card) && /J29 Clínica São José/.test(card) && !/J29 Ótica Hauer|J29 Clínica São José/.test(lista) && /Zeiss · Empresas do Otávio \(grupo · 3 empresas\)/.test(lista),
      `card ${/J29 Ótica Hauer/.test(card) ? 'com as empresas' : 'SEM'} · lista ${/J29 Ótica Hauer|J29 Clínica São José/.test(lista) ? 'AINDA com as empresas soltas' : 'sem as empresas soltas'} · ${(lista.match(/Zeiss[^\n]*/) || ['sem Zeiss'])[0]}`);
    await foto(page, 'J29-mensalidades');
    await abrir(page, 'navCobranca', 'cobrancaBox', 'Zeiss');
    const regua = await page.locator('#cobrancaBox').textContent(); // lê também o bloco fechado: as empresas cobertas não podem aparecer em nenhum lugar
    caso('Régua cobra só o pagador', /Zeiss/.test(regua) && !/J29 Ótica Hauer|J29 Clínica São José/.test(regua), regua.replace(/\s+/g, ' ').slice(0, 160));
    await foto(page, 'J29-regua');
    const graves = erros.filter(erroGrave);
    caso('sem erro grave', !graves.length, graves[0] || 'ok');
  } catch (e) { await foto(page, 'J29-falha'); caso('execução', false, String(e).slice(0, 200)); }
  finally { await fechar(); }
}
