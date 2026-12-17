// J175 — CP328 (17/12/2026, Amanda ao devolver a demanda da CP326: "não está aparecendo aqui essa aba de gravações"). Caso real: com a
// Central R87 ativa (estado real, seed padrão), o item "Gravações" (#navAgendamento) some da barra da Amanda e do Chris; a aba
// «📋 Gravações dos filmmakers» só se abria por Calendários e conteúdos › Publicar › Captação. Esperado, pelo clique na barra:
//  1. Amanda: "Gravações" está na barra; o clique abre direto o acompanhamento com cliente, dia, filmmaker e situação (Subiu / Hoje / Atrasada);
//  2. Chris: o mesmo;
//  3. Central › Captação continua caindo onde caía (Amanda: «Minha agenda»), sem mudar o outro caminho;
//  4. Cecília: a barra dela continua como antes (sem "Gravações"; os atalhos amarelos seguem); Helo não tem o item nem a aba no DOM.
import { entrarComo, foto, menuVisivel, abrirMenuSeMovel } from '../lib/navegador.mjs';
export const id = 'J175';
export const nome = 'Gravações dos filmmakers: a gestão abre pela barra lateral com a Central ativa';
const SLUG = 'j175-grava', NOME = 'J175 Grava';
const diaSP = (d = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(Date.now() + d * 864e5));

export async function executar({ seed, amb, nav, erroGrave, registrar }) {
  const hoje = diaSP(), ontem = diaSP(-1), mes = hoje.slice(0, 7), temOntem = ontem.slice(0, 7) === mes;
  const agora = new Date().toISOString();
  await seed.set('clientes_extras', SLUG, { slug: SLUG, nome: NOME, casta: 'mensalista', ativo: true, excluido: false, criadoEm: '2026-05-01T12:00:00.000Z' });
  const ag = (sid, campos) => seed.set('agendamentos', sid, { cliente: SLUG, clienteNome: NOME, hora: '10:00', status: 'agendado', aprovado: true, qtdVideosPlanejados: 1, criadoPor: 'Cecília', excluido: false, ...campos });
  await ag('j175_hoje', { data: hoje, mesCalendario: mes, filmmaker: 'Luís', equipe: [{ nome: 'Luís', papel: 'Filmmaker' }] });
  await ag('j175_subiu', { data: hoje, mesCalendario: mes, filmmaker: 'Nathan', equipe: [{ nome: 'Nathan', papel: 'Filmmaker' }], status: 'realizado', finalizadoEm: agora });
  if (temOntem) await ag('j175_ontem', { data: ontem, mesCalendario: mes, filmmaker: 'Nathan', equipe: [{ nome: 'Nathan', papel: 'Filmmaker' }] });
  await amb.aguardarFunctionsOciosas?.();
  const esperado = { j175_hoje: 'hoje', j175_subiu: 'subiu', ...(temOntem ? { j175_ontem: 'atrasada' } : {}) };

  const passo = async (caso, pessoa, fn) => {
    const t0 = Date.now(); const { page, erros, fechar } = await nav.novaPagina();
    try {
      page.on('dialog', d => d.accept());
      await entrarComo(page, amb.url(), pessoa); await page.waitForTimeout(3500);
      const r = await fn(page); const graves = erros.filter(erroGrave);
      registrar({ jornada: id, caso, ok: !!r?.ok && !graves.length, ms: Date.now() - t0, detalhe: (r?.detalhe || 'sem resultado') + (graves.length ? ' | ' + graves[0] : '') });
    } catch (e) { await foto(page, `J175-${pessoa}-falha`); registrar({ jornada: id, caso, ok: false, ms: Date.now() - t0, detalhe: String(e).slice(0, 260) }); }
    finally { await fechar(); }
  };
  const pelaBarra = async page => {
    const centralAtiva = await page.evaluate(() => !!document.getElementById('centralUnificadaR87') || document.querySelector('[data-central-r87-oculto]') !== null);
    const menu = await menuVisivel(page);
    if (!menu.includes('navAgendamento')) return { ok: false, detalhe: `"Gravações" não está na barra lateral (Central ${centralAtiva ? 'ativa' : '?'})` };
    await abrirMenuSeMovel(page); await page.click('#navAgendamento');
    await page.waitForFunction(() => document.getElementById('agendamentoGravacoesCp326')?.style.display === 'block', null, { timeout: 30000 });
    await page.waitForFunction(() => !/Carregando/.test(document.getElementById('listaGravacoesCp326')?.innerText || 'Carregando'), null, { timeout: 30000 });
    const t = await page.evaluate(() => ({
      ativa: document.getElementById('subtabGravacoesCp326')?.classList.contains('active'),
      linhas: Object.fromEntries([...document.querySelectorAll('[data-gravacao-cp326]')].map(tr => [tr.dataset.gravacaoCp326, { estado: tr.dataset.estadoCp326, texto: tr.innerText.replace(/\s+/g, ' ') }])),
    }));
    const f = [];
    if (!t.ativa) f.push('a aba «📋 Gravações dos filmmakers» não ficou ativa');
    for (const [sid, est] of Object.entries(esperado)) {
      const l = t.linhas[sid];
      if (!l) { f.push(`${sid} não apareceu`); continue; }
      if (l.estado !== est) f.push(`${sid} ${l.estado} (esperado ${est})`);
      if (!l.texto.includes(NOME)) f.push(`${sid} sem o cliente`);
      if (!/Luís|Nathan/.test(l.texto)) f.push(`${sid} sem o filmmaker`);
    }
    return { ok: !f.length, detalhe: f.length ? f.join(' · ') : `barra → aba aberta · ${Object.entries(esperado).map(([k, v]) => k.replace('j175_', '') + '=' + v).join(', ')}` };
  };

  try {
    await passo('1 Amanda abre «Gravações dos filmmakers» pela barra lateral', 'Amanda', pelaBarra);
    await passo('2 Chris abre pela barra lateral', 'Chris', pelaBarra);
    await passo('3 Central › Captação continua caindo em «Minha agenda» (Amanda)', 'Amanda', async page => {
      await page.evaluate(() => window.abrirEntradaCentralR87());
      await page.waitForSelector('#centralUnificadaR87:not([hidden]) [data-grupo-r87="publicar"]', { timeout: 30000 });
      await page.click('#centralUnificadaR87 [data-grupo-r87="publicar"]');
      await page.waitForSelector('#centralUnificadaR87 [data-area-r87="captacao"]', { timeout: 20000 });
      await page.click('#centralUnificadaR87 [data-area-r87="captacao"]');
      await page.waitForFunction(() => document.getElementById('agendamentoMinhaAgenda')?.style.display === 'block', null, { timeout: 30000 });
      const grav = await page.evaluate(() => document.getElementById('agendamentoGravacoesCp326')?.style.display === 'block');
      return { ok: !grav, detalhe: grav ? 'Captação abriu o acompanhamento em vez da agenda' : 'Captação → «Minha agenda», como antes' };
    });
    await passo('4a Cecília: barra como antes (sem "Gravações"; atalhos amarelos seguem)', 'Cecília', async page => {
      const menu = await menuVisivel(page);
      const textos = await page.evaluate(() => Array.from(document.querySelectorAll('#navgroupDia .navitem, #atalhoDestaque div')).filter(el => el.offsetParent !== null).map(el => el.textContent.trim()));
      const atalho = textos.some(x => x.startsWith('Controle de gravações'));
      return { ok: !menu.includes('navAgendamento') && atalho, detalhe: `"Gravações" ${menu.includes('navAgendamento') ? 'APARECEU' : 'fora da barra'} · atalho "Controle de gravações" ${atalho ? 'sim' : 'NÃO'}` };
    });
    await passo('4b Helo não tem o item nem a aba', 'Helo', async page => {
      const menu = await menuVisivel(page);
      const aba = await page.evaluate(() => !!document.getElementById('subtabGravacoesCp326'));
      return { ok: !menu.includes('navAgendamento') && !aba, detalhe: `item ${menu.includes('navAgendamento') ? 'VISÍVEL' : 'ausente'} · aba ${aba ? 'NO DOM' : 'fora do DOM'}` };
    });
  } finally {
    for (const a of (await seed.listar('agendamentos')).filter(a => a.cliente === SLUG)) { const { id: i, ...x } = a; await seed.set('agendamentos', i, { ...x, excluido: true }); }
    for (const d of (await seed.listar('demandas')).filter(d => d.cliente === SLUG)) { const { id: i, ...x } = d; await seed.set('demandas', i, { ...x, excluido: true, status: 'aprovada' }); }
    const { id: _c, ...cli } = (await seed.get('clientes_extras', SLUG)) || {}; await seed.set('clientes_extras', SLUG, { ...cli, excluido: true, ativo: false });
  }
}
