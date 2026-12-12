// J165 — CP309 (12/12/2026, Chris: "são vários de 750 mais o de 4.500, que acabou aumentando o faturamento de dezembro").
// Registrar a saída cria a mensalidade do último mês de cada cliente. Numa empresa coberta pela cobrança agrupada isso é uma segunda
// cobrança do mesmo dinheiro: o mês somava 4.500 do pagador + 750 de cada empresa, no previsto, no quitado e no caixa.
// Esperado, na tela do Chris:
//  1. Mensalidades do último mês: previsto e quitado contam só a cobrança do grupo; as empresas não aparecem soltas; o card explica.
//  2. Financeiro do mesmo mês: o caixa também conta uma vez só.
//  3. Mês seguinte (todas saíram): o grupo não aparece, não soma nada e não gera aviso vermelho.
//  4. Nenhum registro é alterado.
//  5. Núcleo: sem a cobrança do grupo no mês, a mensalidade da empresa continua contando; pagamento próprio que não nasceu da saída também.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { RAIZ } from '../lib/emulador.mjs';
import { entrarComo, foto, abrirMenuSeMovel } from '../lib/navegador.mjs';
export const id = 'J165';
export const nome = 'Saída das empresas do grupo: a cobrança agrupada conta uma vez só e o mês seguinte fica limpo';
const HOJE = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()), MES = HOJE.slice(0, 7);
const PAG = 'j165-pagador', EMPRESAS = ['j165-a', 'j165-b', 'j165-c'];
const contrato = (nome, valor) => ({ clienteNome: nome, plano: 'Intermediário', valorCheio: valor, valorVigente: valor, diaVencimento: 10, status: 'ativo', ativo: true, excluido: false, primeiraCompetencia: '2026-07', ultimaCompetenciaPagamento: MES, cortesiaMeses: [] });
const mensalidade = (cliente, valor, extra = {}) => ({ cliente, clienteNome: cliente.toUpperCase(), competencia: MES, valorDevido: valor, diaVencimento: 10, status: 'pago', pagoEm: HOJE, comprovante: '', excluido: false, ...extra });
const daSaida = { ultimaCompetenciaDoContrato: true, saidaFinanceiraId: 'saida_j165' };
const grupo = { id: 'grupo_' + PAG, nome: 'Grupo J165', pagador: PAG, desde: MES, ativo: true, membros: EMPRESAS.map(slug => ({ slug, parte: 750 })) };
const reais = t => { const m = String(t || '').match(/R\$\s*([\d.]+,\d{2})/); return m ? Number(m[1].replace(/\./g, '').replace(',', '.')) : NaN; };

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const t0 = Date.now(), caso = (c, ok, detalhe) => registrar({ jornada: id, caso: c, ok: !!ok, ms: Date.now() - t0, detalhe });
  // 5) núcleo: só deixa de contar o que é repetido
  const Core = await import(pathToFileURL(path.join(RAIZ, 'financeiro-core.mjs')).href);
  const ct = [{ slug: PAG, ...contrato('Pagador', 4500) }, ...EMPRESAS.map(s => ({ slug: s, ...contrato(s, 750) }))];
  const total = pagamentos => { const p = Core.projetarFinanceiroCompetencia({ contratos: ct, pagamentos: pagamentos.map(v => ({ id: v.cliente + '_' + MES, ...v })), competencia: MES, cobrancaAgrupada: { grupos: [grupo] } }); return [p.obrigacoes.totais.quitado, p.reconciliacao.caixa.recorrenteAgencia]; };
  const semGrupo = total([mensalidade(PAG, 4500, { status: 'cancelado', pagoEm: '' }), mensalidade('j165-a', 750, daSaida)]);
  const proprio = total([mensalidade(PAG, 4500), mensalidade('j165-a', 750)]);
  caso('5 sem a cobrança do grupo, ou com pagamento que não nasceu da saída, a empresa continua contando', semGrupo.join() === '750,750' && proprio.join() === '5250,5250', `sem grupo ${semGrupo} · próprio ${proprio}`);

  await seed.set('contratos_cliente', PAG, contrato('J165 Pagador', 4500));
  for (const s of EMPRESAS) await seed.set('contratos_cliente', s, contrato(s.toUpperCase(), 750));
  // linha de base: só o pagador pagou e o grupo está montado (o que o mês deve mostrar)
  await seed.set('config_financeiro', 'cobranca_agrupada', { grupos: [grupo], versaoAnterior: [], revisao: 1, atualizadoPor: 'Chris' });
  await seed.set('pagamentos_mensais', `${PAG}_${MES}`, mensalidade(PAG, 4500));
  const { page, erros, fechar } = await nav.novaPagina();
  try {
    page.on('dialog', d => d.type() === 'prompt' ? d.accept('ensaio-senha-pessoal-123') : d.accept());
    await entrarComo(page, amb.url(), 'Chris'); await page.waitForTimeout(2500);
    const abrir = async (navId, boxId) => {
      await abrirMenuSeMovel(page);
      await page.evaluate(n => document.getElementById(n)?.click(), navId);
      await page.waitForFunction(b => !!document.querySelector(`#${b} .painelResumo`), boxId, { timeout: 30000 }); await page.waitForTimeout(800);
    };
    const cartoes = box => page.locator(`#${box} .painelResumo`).first().locator('.resumoCard').allInnerTexts().then(l => l.map(reais));

    await abrir('navMensalidades', 'mensalidadesBox'); const certo = await cartoes('mensalidadesBox');
    await abrir('navFinanceiro', 'financeiroBox'); const caixaCerto = (await cartoes('financeiroBox'))[3];

    // o registro da saída criou uma mensalidade por empresa, e elas foram marcadas como pagas (estado real de 12/12)
    const docs = {}; for (const s of EMPRESAS) { docs[s] = mensalidade(s, 750, daSaida); await seed.set('pagamentos_mensais', `${s}_${MES}`, docs[s]); }
    await page.reload({ waitUntil: 'domcontentloaded' }); await entrarComo(page, amb.url(), 'Chris'); await page.waitForTimeout(2500);
    await abrir('navMensalidades', 'mensalidadesBox');
    const depois = await cartoes('mensalidadesBox');
    const lista = (await page.locator('#mensalidadesBox .faixaItens').allInnerTexts()).join('\n'), card = await page.locator('[data-cobranca-agrupada]').innerText();
    await foto(page, 'J165-mensalidades');
    caso('1 Mensalidades: previsto e quitado contam só a cobrança do grupo', certo[0] >= 4500 && isDeepStrictEqual(certo, depois), `certo ${certo} · com a saída ${depois}`);
    caso('1b as empresas não aparecem soltas e o card explica', !/J165-[ABC]/.test(lista) && /3 mensalidade\(s\) criada\(s\) pela saída/.test(card), (card.match(/[^\n]*criada\(s\) pela saída[^\n]*/) || ['sem explicação'])[0]);
    await abrir('navFinanceiro', 'financeiroBox');
    const caixa = (await cartoes('financeiroBox'))[3];
    caso('2 Financeiro: o caixa conta uma vez só', caixaCerto >= 4500 && caixa === caixaCerto, `certo ${caixaCerto} · com a saída ${caixa}`);

    await abrir('navMensalidades', 'mensalidadesBox');
    await page.evaluate(() => window.mudarMesMensalidades(1)); await page.waitForTimeout(2000);
    const prox = await page.locator('#mensalidadesBox').innerText();
    await foto(page, 'J165-mes-seguinte');
    caso('3 mês seguinte: sem grupo, sem cobrança e sem aviso vermelho do grupo', /Nenhum grupo vale para este mês/.test(prox) && !/Grupo J165|J165-|não tem contrato ativo neste mês|não tem cobrança neste mês/.test(prox), prox.replace(/\s+/g, ' ').slice(0, 220));
    const agora = {}; for (const s of EMPRESAS) agora[s] = await seed.get('pagamentos_mensais', `${s}_${MES}`);
    caso('4 nenhum registro foi alterado', EMPRESAS.every(s => Object.entries(docs[s]).every(([k, v]) => agora[s]?.[k] === v)), EMPRESAS.map(s => agora[s]?.status).join());
    const graves = erros.filter(erroGrave); caso('sem erro grave', !graves.length, graves[0] || 'ok');
  } catch (e) { await foto(page, 'J165-falha').catch(() => {}); caso('execução', false, String(e).replace(/\s+/g, ' ').slice(0, 300)); }
  finally {
    await fechar();
    // a J29 espera montar o primeiro grupo (revisão 1) e nenhum contrato desta jornada
    await seed.set('config_financeiro', 'cobranca_agrupada', { grupos: [], revisao: 0 });
    for (const s of [PAG, ...EMPRESAS]) { await seed.set('contratos_cliente', s, { ...contrato(s, 0), excluido: true, ativo: false, status: 'encerrado' }); await seed.set('pagamentos_mensais', `${s}_${MES}`, { ...mensalidade(s, 0), excluido: true, status: 'cancelado' }); }
  }
}
