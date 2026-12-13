// J168 — CP315 (12/12/2026, Chris: "Pode criar"): duas saídas datadas diferentes do mesmo cliente travavam parte do Financeiro e só
// código resolvia. Agora o próprio aviso traz "Escolher a saída correta", para qualquer cliente. Esperado, pelo clique:
//  1. Chris abre a lista: as duas saídas, com o que confere com a ficha e o contrato; abrir não grava nada.
//  2. Desistir na confirmação não grava nada.
//  3. "Esta é a correta": o aviso some; a outra vai para o histórico com o estado anterior; a ficha aponta para a escolhida; contrato e
//     mensalidades ficam iguais.
//  4. Se uma das saídas mudou depois que a tela abriu, recusa sem gravar.
//  5. Escolhida diferente da ficha: a tela manda para "Revisar saída", que existe, abre com a data escolhida e acerta ficha e contrato.
//  6. Amanda, em Contratos: vê quem resolve e não tem o botão.
import { entrarComo, foto, abrirMenuSeMovel } from '../lib/navegador.mjs';
import { somarMes } from '../../gs-estado-mes.mjs';
export const id = 'J168';
export const nome = 'Financeiro: escolher a saída correta quando o cliente tem duas, sem apagar nada';
const dia = n => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(Date.now() + n * 864e5));
const esperar = async (fn, ms = 20000) => { const f = Date.now() + ms; while (Date.now() < f) { const r = await fn(); if (r) return r; await new Promise(r => setTimeout(r, 700)); } return null; };
const D1 = dia(20), M1 = D1.slice(0, 7), M2 = somarMes(M1, 1), D2 = `${M2}-15`, br = d => d.split('-').reverse().join('/');
const A = ['j168-confere', 'J168 Confere'], B = ['j168-revisar', 'J168 Revisar'], C = ['j168-mudou', 'J168 Mudou'], TODOS = [A, B, C];
const idSaida = (slug, n) => `saida_${slug}_${n}`.replace(/-/g, '_');
const saida = ([slug, nome], data, mes, por) => ({ slug, nome, dataAviso: dia(-5), dataSaida: data, ultimaCompetenciaPagamento: mes, statusSaida: 'programada', tipoCliente: 'mensalista', motivo: 'resultado', motivoDetalhe: 'Motivo ' + data, extraId: slug, criadoPor: por, excluido: false, origemCentralEntrada: true });

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const t0 = Date.now(), caso = (c, ok, detalhe) => registrar({ jornada: id, caso: c, ok: !!ok, ms: Date.now() - t0, detalhe: String(detalhe).slice(0, 400) });
  for (const c of TODOS) {
    const [slug, nome] = c;
    await seed.set('clientes_extras', slug, { slug, nome, casta: 'mensalista', ativo: true, excluido: false, criadoEm: '2026-05-01T12:00:00.000Z' });
    await seed.set('clientes_config', slug, { nome, tipoCliente: 'mensalista', tipoEntrega: 'postagem_completa', modoAprovacaoCliente: 'manual', prazoTacitaHorasUteis: 24, excluido: false, clienteInativo: false, saidaProgramadaPara: D1, saidaMotivo: 'resultado' });
    await seed.set('contratos_cliente', slug, { clienteNome: nome, plano: 'Mensalista', status: 'ativo', ativo: true, excluido: false, valorCheio: 100, valorVigente: 100, diaVencimento: 10, primeiraCompetencia: '2026-05', ultimaCompetenciaPagamento: M1, vigencias: [{ inicio: '2026-05', fim: M1, valor: 100, cicloId: 'legado-inicial' }], cortesiaMeses: [], saidaProgramadaPara: D1 });
    await seed.set('pagamentos_mensais', `${slug}_${M1}`, { cliente: slug, clienteNome: nome, competencia: M1, valorDevido: 100, diaVencimento: 10, status: 'aberto', pagoEm: '', comprovante: '' });
    await seed.set('clientes_encerrados', idSaida(slug, 1), saida(c, D1, M1, 'Amanda'));
    await seed.set('clientes_encerrados', idSaida(slug, 2), saida(c, D2, M2, 'Chris'));
  }
  await amb.aguardarFunctionsOciosas?.();
  const estado = async ([slug]) => JSON.stringify(await Promise.all([seed.get('clientes_config', slug), seed.get('contratos_cliente', slug), seed.get('pagamentos_mensais', `${slug}_${M1}`), seed.get('clientes_encerrados', idSaida(slug, 1)), seed.get('clientes_encerrados', idSaida(slug, 2))]));
  const { page, erros, fechar } = await nav.novaPagina(); let aceitar = true;
  const avisoDe = slug => page.locator(`#financeiroBox [data-conflito-financeiro="SAIDA_DUPLICADA_DIVERGENTE"][data-conflito-cliente="${slug}"]`);
  const toast = () => page.evaluate(() => [...document.querySelectorAll('.toast, #toast')].map(e => e.textContent.trim()).filter(Boolean).join(' | '));
  const abrir = async slug => { const d = avisoDe(slug).locator('details'); await d.waitFor({ timeout: 10000 }); if (!(await d.evaluate(e => e.open))) await d.locator('summary').click(); return d; };
  const escolher = async (slug, n) => { const d = await abrir(slug); await d.locator(`[data-saida-correta-cp315="${idSaida(slug, n)}"]`).click(); };
  try {
    page.on('dialog', d => d.type() === 'prompt' ? d.accept('ensaio-senha-pessoal-123') : aceitar ? d.accept() : d.dismiss());
    await entrarComo(page, amb.url(), 'Chris'); await page.waitForTimeout(2500); await abrirMenuSeMovel(page);
    await page.evaluate(() => document.getElementById('navFinanceiro')?.click());
    await avisoDe(A[0]).waitFor({ timeout: 30000 });

    const antesA = await estado(A), lista = await (await abrir(A[0])).innerText(); await foto(page, 'J168-lista');
    caso('1 a lista mostra as duas saídas e o que confere; abrir não grava', lista.includes(br(D1)) && lista.includes(br(D2)) && /Confere com a ficha e o contrato/.test(lista) && lista.includes(`a ficha diz saída em ${br(D1)}`) && await estado(A) === antesA, lista.replace(/\s+/g, ' '));

    // CP316: dado novo redesenha o Financeiro; a lista que o Chris abriu continua aberta.
    await avisoDe(A[0]).locator('details').evaluate(e => { e.dataset.antesDoRedesenho = '1'; });
    await page.evaluate(() => window.renderFinanceiro()); await page.waitForTimeout(1000);
    const depois = await avisoDe(A[0]).locator('details').evaluate(e => ({ redesenhou: !e.dataset.antesDoRedesenho, aberta: e.open }));
    caso('1b a lista aberta continua aberta quando o Financeiro se redesenha', depois.redesenhou && depois.aberta, `redesenhou: ${depois.redesenhou} · aberta: ${depois.aberta}`);

    aceitar = false; await escolher(A[0], 1); await page.waitForTimeout(3000); aceitar = true;
    caso('2 desistir na confirmação não grava nada', await estado(A) === antesA && await avisoDe(A[0]).count() === 1, 'estado igual');

    await escolher(A[0], 1);
    const okA = await esperar(async () => (await seed.get('clientes_encerrados', idSaida(A[0], 2)))?.statusSaida === 'cancelada');
    await avisoDe(A[0]).waitFor({ state: 'detached', timeout: 20000 }).catch(() => {});
    const [cfgA, ctA, pgA, s1, s2] = JSON.parse(await estado(A)), [, ctAntes, pgAntes, s1Antes] = JSON.parse(antesA);
    caso('3 escolhida fica, a outra vai para o histórico; ficha aponta; contrato e mensalidade iguais', okA && cfgA.saidaAtivaId === idSaida(A[0], 1) && JSON.stringify([ctA, pgA, s1]) === JSON.stringify([ctAntes, pgAntes, s1Antes])
      && s2.excluido === true && s2.unificadoNoId === idSaida(A[0], 1) && s2.escolhaSaidaCp315?.anterior?.statusSaida === 'programada' && s2.dataSaida === D2 && await avisoDe(A[0]).count() === 0,
      `outra ${s2.statusSaida}/${s2.excluido} · ponteiro ${cfgA.saidaAtivaId} · aviso na tela: ${await avisoDe(A[0]).count()}`);

    await abrir(C[0]); const outra = saida(C, `${M2}-16`, M2, 'Chris'); await seed.set('clientes_encerrados', idSaida(C[0], 3), outra);
    const antesC = await estado(C); await escolher(C[0], 1);
    const recusa = await esperar(async () => { const t = await toast(); return /Saída não alterada/.test(t) ? t : null; }, 15000);
    caso('4 uma saída surgiu depois que a tela abriu: recusa, explica e não grava', /mudaram desde que a tela abriu/.test(recusa || '') && await estado(C) === antesC, recusa || 'sem recusa na tela');

    await escolher(B[0], 2);
    const aviso = await esperar(async () => { const t = await toast(); return /Saída correta confirmada/.test(t) ? t : null; }, 20000) || '';
    await page.evaluate(() => irPara('cadastro', document.getElementById('navCadastro')));
    const botao = page.locator(`button[onclick="abrirSaidaClienteCentral('${B[0]}')"]`).first(); await botao.waitFor({ state: 'attached', timeout: 30000 });
    const rotulo = (await botao.innerText()).trim(); await botao.evaluate(b => { for (let e = b.parentElement; e; e = e.parentElement) if (e.tagName === 'DETAILS') e.open = true; b.scrollIntoView({ block: 'center' }); }); await botao.click();
    await page.waitForSelector('#saidaData', { timeout: 20000 }); const naTela = [await page.inputValue('#saidaData'), await page.inputValue('#saidaUltimaCompetencia')];
    await foto(page, 'J168-revisar-saida'); await page.click('#btnSalvarSaidaCliente');
    const certoB = await esperar(async () => { const [c, k] = await Promise.all([seed.get('clientes_config', B[0]), seed.get('contratos_cliente', B[0])]); return c?.saidaProgramadaPara === D2 && k?.ultimaCompetenciaPagamento === M2 ? c : null; }, 25000);
    caso('5 escolhida diferente da ficha: o aviso leva a "Revisar saída", que abre com a data escolhida e acerta ficha e contrato', /Revisar saída/.test(aviso) && rotulo === 'Revisar saída' && naTela[0] === D2 && naTela[1] === M2 && !!certoB,
      `aviso: ${aviso} · botão "${rotulo}" · abriu com ${naTela.join(' / ')} · salvou: ${!!certoB}`);
    const graves = erros.filter(erroGrave); caso('sem erro grave (Chris)', !graves.length, graves[0] || 'ok');
  } catch (e) { await foto(page, 'J168-falha').catch(() => {}); caso('execução (Chris)', false, String(e).replace(/\s+/g, ' ')); }
  finally { await fechar(); }

  const am = await nav.novaPagina();
  try {
    am.page.on('dialog', d => d.type() === 'prompt' ? d.accept('ensaio-senha-pessoal-123') : d.accept());
    await entrarComo(am.page, amb.url(), 'Amanda'); await am.page.waitForTimeout(2500);
    await am.page.evaluate(() => irPara('contratos', document.getElementById('navContratosAmanda')));
    const av = am.page.locator(`#contratosBox [data-conflito-cliente="${C[0]}"]`); await av.waitFor({ timeout: 30000 });
    const t = await av.innerText(), botoes = await am.page.locator('[data-saida-correta-cp315], [data-escolher-saida-cp315]').count();
    await foto(am.page, 'J168-amanda');
    caso('6 Amanda, em Contratos, vê quem resolve e não tem o botão', /Quem resolve é o Chris/.test(t) && botoes === 0, t.replace(/\s+/g, ' '));
  } catch (e) { await foto(am.page, 'J168-amanda-falha').catch(() => {}); caso('6 Amanda', false, String(e).replace(/\s+/g, ' ')); }
  finally {
    await am.fechar();
    for (const [slug, nome] of TODOS) {
      for (const n of [1, 2, 3]) await seed.set('clientes_encerrados', idSaida(slug, n), { slug, nome, excluido: true, statusSaida: 'cancelada' });
      await seed.set('contratos_cliente', slug, { clienteNome: nome, excluido: true, ativo: false, status: 'encerrado' });
      await seed.set('clientes_config', slug, { nome, tipoCliente: 'mensalista', excluido: true, ativo: false, clienteInativo: true });
      await seed.set('clientes_extras', slug, { slug, nome, ativo: false, excluido: true });
      await seed.set('pagamentos_mensais', `${slug}_${M1}`, { cliente: slug, clienteNome: nome, competencia: M1, valorDevido: 100, status: 'cancelado', excluido: true });
    }
  }
}
