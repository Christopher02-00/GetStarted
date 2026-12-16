// J173 — CP326 (16/12/2026, Amanda: "não consigo saber o que os filmmakers já subiram, de qual empresa e se estão no prazo"; decisão do
// Chris: "Registro rápido da Cecília"). Caso real: em dezembro as 24 gravações da agenda foram abertas pelo filmmaker na hora do envio;
// nenhuma marcada antes. Sem a gravação registrada, ninguém sabe o que falta subir. Esperado, pelo clique, com as rules reais:
//  1. a Cecília registra 2 gravações (hoje com o Luís, amanhã com o Nathan) na aba «📋 Gravações dos filmmakers»: viram a MESMA sessão
//     do mensalista da CP273 (id cp273_<cliente>_<dia>_<pessoa>, aprovada, checklist do calendário), marcada como registro rápido;
//  2. a de hoje gera na hora a demanda "Subir as gravações no Drive" para o Luís, prazo hoje 23:59; a de amanhã ainda não;
//  3. registrar de novo a mesma linha não cria outra sessão nem outra demanda;
//  4. a Amanda vê por gravação: quem gravou, o cliente e a situação (hoje / combinada / atrasada);
//  5. o Luís envia os materiais pela sessão: a sessão fica realizada e a demanda fecha sozinha; a Amanda vê "Subiu";
//  6. volta do servidor no dia seguinte: a do Nathan ganha a demanda; sem subir, continua aberta e atrasada; retirada da agenda, fecha;
//     recuperada, reabre; repetir a volta não duplica;
//  7. o Nathan (filmmaker) não tem a aba no DOM.
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { RAIZ, PROJETO } from '../lib/emulador.mjs';
import { entrarComo, foto } from '../lib/navegador.mjs';
export const id = 'J173';
export const nome = 'Gravações dos filmmakers: a Cecília registra, o filmmaker recebe a demanda de subir no Drive e a Amanda acompanha';
const SLUG = 'j173-grava', NOME = 'J173 Grava', ITEM = 'calitem_j173';
const esperar = async (fn, ms = 30000) => { const f = Date.now() + ms; while (Date.now() < f) { const r = await fn(); if (r) return r; await new Promise(r => setTimeout(r, 1000)); } return null; };
const diaSP = (deslocDias = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(Date.now() + deslocDias * 864e5));

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const hoje = diaSP(), amanha = diaSP(1), ontem = diaSP(-1), mes = hoje.slice(0, 7);
  const AG_HOJE = `cp273_${SLUG}_${hoje}_luis`, AG_AMANHA = `cp273_${SLUG}_${amanha}_nathan`, AG_ONTEM = `j173_ontem_${ontem}`;
  const req = createRequire(path.join(RAIZ, 'functions-get/package.json'));
  process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:' + amb.portas.firestore;
  const { initializeApp, getApps } = req('firebase-admin/app'), { getFirestore } = req('firebase-admin/firestore');
  const app = getApps().find(a => a.name === 'ensaio-j173') || initializeApp({ projectId: PROJETO }, 'ensaio-j173');
  const db = getFirestore(app);
  const cp326 = await import(pathToFileURL(path.join(RAIZ, 'functions-get/gravacoes-subir-drive-cp326.mjs')).href);
  const volta = deslocDias => cp326.sincronizarGravacoesSubirCp326(db, { agora: new Date(Date.now() + deslocDias * 864e5) });

  await seed.set('clientes_extras', SLUG, { slug: SLUG, nome: NOME, casta: 'mensalista', ativo: true, excluido: false, criadoEm: '2026-05-01T12:00:00.000Z' });
  await seed.set('clientes_config', SLUG, { tipoCliente: 'mensalista', modoAprovacaoCliente: 'manual', excluido: false, clienteInativo: false });
  await seed.set('calendarios', SLUG, { cliente: SLUG, client: NOME, items: [{ itemId: ITEM, mes, day: Number(hoje.slice(8, 10)), name: 'Bastidores (J173)', desc: 'Roteiro J173', legenda: '', fmt: 'Reel', excluido: false }],
    aprovacaoMeses: { [mes]: { status: 'liberado', por: 'Amanda', em: new Date().toISOString() } } });
  await seed.set('calendarios_vinculos_controle', 'i28', { pronto: true, versao: 28, quantidade: 0, hashInventario: '0'.repeat(64), criadoEm: new Date().toISOString(), criadoPor: 'ensaio' });
  await amb.aguardarFunctionsOciosas?.();
  const graves = [];
  const pagina = async (pessoa, fn) => {
    const { page, erros, fechar } = await nav.novaPagina();
    try {
      page.on('dialog', d => d.accept());
      await entrarComo(page, amb.url(), pessoa); await page.waitForTimeout(2500);
      return await fn(page);
    } catch (e) { await foto(page, `J173-${pessoa}-falha`); throw e; } finally { graves.push(...erros.filter(erroGrave)); await fechar(); }
  };
  const abrirAba = async page => {
    await page.evaluate(() => irPara('agendamento', document.getElementById('navAgendamento')));
    const aba = page.locator('#subtabGravacoesCp326'); await aba.waitFor({ timeout: 30000 }); await page.waitForTimeout(2000); await aba.click();
    await page.waitForFunction(() => document.getElementById('agendamentoGravacoesCp326')?.style.display === 'block', null, { timeout: 30000 });
    await page.waitForFunction(() => !/Carregando/.test(document.getElementById('listaGravacoesCp326')?.innerText || 'Carregando'), null, { timeout: 30000 });
  };
  const preencher = async (page, i, { cliente, data, filmmaker }) => {
    const sel = c => `#registroGravacoesCp326 [data-campo-cp326="${c}"][data-linha-cp326="${i}"]`;
    await page.waitForFunction(s => [...document.querySelectorAll(s + ' option')].some(o => o.value), sel('cliente'), { timeout: 30000 });
    await page.selectOption(sel('cliente'), cliente); await page.fill(sel('data'), data); await page.dispatchEvent(sel('data'), 'change'); await page.selectOption(sel('filmmaker'), filmmaker);
  };
  const situacao = page => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-gravacao-cp326]')].map(tr => [tr.dataset.gravacaoCp326, { estado: tr.dataset.estadoCp326, texto: tr.innerText.replace(/\s+/g, ' ') }])));
  const dem = id => seed.get('demandas', 'cp326_' + id);
  try {
    // 1 a 3. a Cecília registra
    const r1 = await pagina('Cecília', async page => {
      await abrirAba(page);
      await preencher(page, 0, { cliente: SLUG, data: hoje, filmmaker: 'Luís' });
      await page.click('#registroGravacoesCp326 [data-acao-cp326="mais"]');
      await preencher(page, 1, { cliente: SLUG, data: amanha, filmmaker: 'Nathan' });
      await page.click('#btnRegistrarGravacoesCp326');
      const aviso1 = await esperar(() => page.evaluate(() => document.getElementById('avisoRegistroCp326')?.innerText || ''), 40000);
      await foto(page, 'J173-cecilia-registrou');
      // 3. a mesma linha de novo
      await preencher(page, 0, { cliente: SLUG, data: hoje, filmmaker: 'Luís' });
      await page.dblclick('#btnRegistrarGravacoesCp326');
      const aviso2 = await esperar(() => page.evaluate(() => /Já estava registrada/.test(document.getElementById('avisoRegistroCp326')?.innerText || '') ? document.getElementById('avisoRegistroCp326').innerText : ''), 30000);
      return { aviso1, aviso2 };
    });
    const agH = await seed.get('agendamentos', AG_HOJE), agA = await seed.get('agendamentos', AG_AMANHA);
    const ok1 = s => s && s.status === 'agendado' && s.aprovado === true && s.registroRapidoCp326?.por === 'Cecília' && s.criadoPor === 'Cecília' && s.mesCalendario === s.data.slice(0, 7);
    fim('1 a Cecília registra: viram a sessão do mensalista (aprovada, checklist do calendário, registro rápido)',
      ok1(agH) && ok1(agA) && agH.filmmaker === 'Luís' && agA.filmmaker === 'Nathan' && (agH.sessaoItensPlanejados || []).some(x => x.itemId === ITEM),
      `hoje: ${agH ? agH.status + ' · ' + agH.filmmaker + ' · checklist ' + (agH.sessaoItensPlanejados || []).length + ' · ' + agH.sessaoPlanejamento + ' · mês ' + agH.mesCalendario : 'NÃO criada'} · amanhã: ${agA ? agA.status + ' · ' + agA.filmmaker : 'NÃO criada'} · aviso: ${String(r1.aviso1).replace(/\s+/g, ' ').slice(0, 200)}`);
    const dH = await esperar(() => dem(AG_HOJE), 20000), dA = await dem(AG_AMANHA);
    fim('2 a de hoje gera na hora a demanda de subir para o Luís (prazo hoje 23:59); a de amanhã ainda não',
      dH && dH.destinatario === 'Luís' && dH.status === 'pendente' && dH.prazoData === hoje && dH.prazoHora === '23:59' && /Subir as gravações no Drive/.test(dH.titulo) && dH.gravacaoCp326Aberta === true && !dA,
      dH ? `${dH.titulo} · ${dH.destinatario} · ${dH.status} · prazo ${dH.prazoData} ${dH.prazoHora} · amanhã ${dA ? 'TEM demanda' : 'sem demanda'}` : 'demanda NÃO criada');
    const sessoes = (await seed.listar('agendamentos')).filter(a => a.cliente === SLUG && !a.excluido);
    const demandas = (await seed.listar('demandas')).filter(d => d.cliente === SLUG && d.gravacaoCp326);
    fim('3 registrar de novo (clique duplo) não cria outra sessão nem outra demanda',
      sessoes.filter(a => a.data === hoje).length === 1 && sessoes.length === 2 && demandas.filter(d => d.prazoData === hoje).length === 1 && /Já estava registrada/.test(r1.aviso2 || ''),
      `${sessoes.length} sessões do cliente · ${demandas.length} demanda(s) · aviso: ${String(r1.aviso2 || '(sem aviso)').replace(/\s+/g, ' ').slice(0, 160)}`);

    // gravação de ontem, marcada na agenda e não enviada (como o caso que a Amanda descreveu); depois do registro, para não ocupar a 1ª sessão do mês
    await seed.set('agendamentos', AG_ONTEM, { cliente: SLUG, clienteNome: NOME, data: ontem, hora: '10:00', filmmaker: 'Nathan', equipe: [{ nome: 'Nathan', papel: 'Filmmaker' }], status: 'agendado', aprovado: true, qtdVideosPlanejados: 1, mesCalendario: ontem.slice(0, 7), criadoPor: 'Cecília' });
    // 4. a Amanda acompanha
    const s4 = await pagina('Amanda', async page => { await abrirAba(page); await foto(page, 'J173-amanda-acompanha'); return situacao(page); });
    fim('4 a Amanda vê por gravação quem gravou, o cliente e a situação',
      s4[AG_HOJE]?.estado === 'hoje' && /Luís/.test(s4[AG_HOJE].texto) && /J173 Grava/.test(s4[AG_HOJE].texto) && s4[AG_AMANHA]?.estado === 'combinada' && /Nathan/.test(s4[AG_AMANHA].texto)
        && s4[AG_ONTEM]?.estado === 'atrasada' && /Atrasada há 1 dia/.test(s4[AG_ONTEM].texto),
      JSON.stringify({ hoje: s4[AG_HOJE]?.texto, amanha: s4[AG_AMANHA]?.texto, ontem: s4[AG_ONTEM]?.texto }).slice(0, 400));

    // 5. o Luís envia pela sessão (mesmo caminho da J128)
    let fimLuis = {};
    const luisVe = await pagina('Luís', async page => {
      await page.evaluate(() => irPara('minhasDemandasAtribuidas', document.getElementById('navMinhasDemandasAtribuidas')));
      const ve = await page.waitForFunction(() => /Subir as gravações no Drive — J173 Grava/.test(document.body.innerText), null, { timeout: 30000 }).then(() => true).catch(() => false);
      await foto(page, 'J173-luis-demanda');
      // abre a demanda: sem "Concluir" à mão; o botão leva ao envio com a sessão já escolhida
      await page.locator('.item', { hasText: 'Subir as gravações no Drive — J173 Grava' }).first().click();
      const botao = page.locator('#modalConteudo [data-cp326-enviar]'); await botao.waitFor({ timeout: 20000 });
      const semConcluir = await page.evaluate(() => ![...document.querySelectorAll('#modalConteudo button')].some(b => /Concluir/i.test(b.innerText)));
      await foto(page, 'J173-luis-abre-demanda');
      await botao.click();
      await page.locator('#sessaoEnvioI52').waitFor({ state: 'attached', timeout: 30000 });
      const escolhida = await page.waitForFunction(ag => document.getElementById('sessaoEnvioI52')?.value === ag, AG_HOJE, { timeout: 30000 }).then(() => true).catch(() => false);
      fimLuis = { semConcluir, escolhida };
      await page.waitForTimeout(2500);
      const sel = `.chkVideoCalendario_${AG_HOJE}[data-item-id="${ITEM}"]`;
      await page.locator(sel).waitFor({ state: 'attached', timeout: 30000 });
      await page.evaluate(s => { const c = document.querySelector(s); c?.scrollIntoView(); if (c && !c.checked) c.click(); }, sel); await page.waitForTimeout(800);
      await page.evaluate(ag => { const b = document.getElementById('btnConfirmarGravacao_' + ag); if (b) { b.disabled = false; b.click(); } }, AG_HOJE);
      const abriu = await page.waitForFunction(() => !!document.querySelector('dialog#identificarEnvioI106[open] [data-confirmar]'), null, { timeout: 15000 }).then(() => true).catch(() => false);
      if (abriu) await page.evaluate(() => [...document.querySelectorAll('dialog#identificarEnvioI106[open]')].pop()?.querySelector('[data-confirmar]')?.click());
      await esperar(async () => (await seed.get('agendamentos', AG_HOJE))?.status === 'realizado', 45000);
      await foto(page, 'J173-luis-enviou');
      return ve;
    });
    fim('5a o Luís vê a demanda em Minhas Demandas; ela não tem «Concluir» e leva ao envio com a sessão escolhida', luisVe && fimLuis.semConcluir && fimLuis.escolhida, `na lista ${luisVe} · sem Concluir ${fimLuis.semConcluir} · sessão escolhida ${fimLuis.escolhida}`);
    const agH5 = await seed.get('agendamentos', AG_HOJE), dH5 = await esperar(async () => { const d = await dem(AG_HOJE); return d?.status === 'aprovada' ? d : null; }, 30000) || await dem(AG_HOJE);
    const s5 = await pagina('Amanda', async page => { await abrirAba(page); return situacao(page); });
    fim('5 o Luís envia: sessão realizada, a demanda fecha sozinha e a Amanda vê "Subiu"',
      agH5?.status === 'realizado' && dH5?.status === 'aprovada' && dH5.fechadaCp326?.motivo === 'subiu' && dH5.gravacaoCp326Aberta === false && s5[AG_HOJE]?.estado === 'subiu' && /Subiu/.test(s5[AG_HOJE].texto),
      `sessão ${agH5?.status} · demanda ${dH5?.status} (${dH5?.fechadaCp326?.motivo || '-'}) · Amanda: ${s5[AG_HOJE]?.texto || '-'}`);

    // 6. a volta do servidor nos dias seguintes
    const v1 = await volta(1), dA1 = await dem(AG_AMANHA);
    const v1b = await volta(1), nDem = (await seed.listar('demandas')).filter(d => d.gravacaoCp326?.agendamentoId === AG_AMANHA).length;
    const v2 = await volta(2), dA2 = await dem(AG_AMANHA);
    const { id: _i, ...agA6 } = await seed.get('agendamentos', AG_AMANHA);
    await seed.set('agendamentos', AG_AMANHA, { ...agA6, excluido: true });
    await volta(2); const dA3 = await dem(AG_AMANHA);
    await seed.set('agendamentos', AG_AMANHA, { ...agA6, excluido: false });
    await volta(2); const dA4 = await dem(AG_AMANHA);
    fim('6 volta do servidor: no dia nasce a demanda do Nathan; sem subir continua aberta; retirada fecha; recuperada reabre; repetir não duplica',
      dA1?.destinatario === 'Nathan' && dA1.status === 'pendente' && dA1.prazoData === amanha && nDem === 1 && v1b.criadas === 0 && dA2?.status === 'pendente'
        && dA3?.status === 'aprovada' && dA3.fechadaCp326?.motivo === 'retirada' && dA4?.status === 'pendente' && dA4.gravacaoCp326Aberta === true && !v1.erros.length && !v2.erros.length,
      `dia+1: ${dA1?.status} (${dA1?.destinatario}) · repetida ${v1b.criadas} nova(s), ${nDem} demanda(s) · dia+2: ${dA2?.status} · retirada: ${dA3?.status}/${dA3?.fechadaCp326?.motivo || '-'} · recuperada: ${dA4?.status} · erros ${v1.erros.length + v2.erros.length}`);

    // 7. o filmmaker não tem a aba
    const temAba = await pagina('Nathan', async page => { await page.evaluate(() => irPara('agendamento', document.getElementById('navAgendamento'))); await page.waitForTimeout(2500); return page.evaluate(() => !!document.getElementById('subtabGravacoesCp326') || !!document.getElementById('agendamentoGravacoesCp326')); });
    fim('7 o Nathan (filmmaker) não tem a aba no DOM', !temAba, temAba ? 'aba presente' : 'ausente');
    fim('8 sem erro grave no console', !graves.length, graves[0] || 'nenhum');
  } catch (e) { fim('gravações dos filmmakers', false, String(e).replace(/\s+/g, ' ').slice(0, 300)); }
  finally {
    for (const a of (await seed.listar('agendamentos')).filter(a => a.cliente === SLUG)) { const { id: i, ...x } = a; await seed.set('agendamentos', i, { ...x, excluido: true }); }
    for (const d of (await seed.listar('demandas')).filter(d => d.cliente === SLUG)) { const { id: i, ...x } = d; await seed.set('demandas', i, { ...x, excluido: true, status: 'aprovada', gravacaoCp326Aberta: false }); }
    const { id: _c, ...cli } = (await seed.get('clientes_extras', SLUG)) || {}; await seed.set('clientes_extras', SLUG, { ...cli, excluido: true, ativo: false });
  }
}
