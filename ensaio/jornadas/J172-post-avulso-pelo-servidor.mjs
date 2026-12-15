// J172 — CP325 (14/12/2026, Amanda: "não consigo subir arte para a Cecília"). Post que não está no sistema › «+ Adicionar» › «✔ Criar post».
// Caso real: desde a CP303 (05/12) as rules recusam gravar `postagens` pelo navegador, e o post avulso ainda usava addDoc → permission-denied
// para todos. Agora a tela chama o servidor (`postagem_avulsa_criar_cp325`), com os mesmos status de antes.
// Cliente próprio (j172-avulso), pelo clique, com as rules reais:
//  1. Amanda cria uma Arte só com cliente, título e link → nasce `aguardando_legenda`, com a linha do tempo, e nunca na fila da Cecília.
//  2. A postagem aparece na fila de legendas do Chris.
//  3. Chris cria com legenda → nasce `aguardando_agendamento` (fila da Cecília), não `agendado`.
//  4. Clique duplo não cria dois.
import { entrarComo } from '../lib/navegador.mjs';
export const id = 'J172';
export const nome = 'Post avulso (arte) grava pelo servidor: Amanda cadastra, Chris legenda, Cecília agenda';
const SLUG = 'j172-avulso', NOME = 'J172 Avulso';
const esperar = async (fn, ms = 30000) => { const f = Date.now() + ms; while (Date.now() < f) { const r = await fn(); if (r) return r; await new Promise(r => setTimeout(r, 800)); } return null; };

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  await seed.set('clientes_extras', SLUG, { slug: SLUG, nome: NOME, casta: 'mensalista', ativo: true, excluido: false, criadoEm: '2026-05-01T12:00:00.000Z' });
  await seed.set('clientes_config', SLUG, { tipoCliente: 'mensalista', modoAprovacaoCliente: 'manual', excluido: false, clienteInativo: false });
  await amb.aguardarFunctionsOciosas?.();
  const graves = [], toasts = [];
  const postagensDoCliente = async () => (await seed.listar('postagens')).filter(p => p.cliente === SLUG && p.excluido !== true);
  const comoPessoa = async (pessoa, fn) => {
    const { page, erros, fechar } = await nav.novaPagina();
    try { page.on('dialog', d => d.accept()); await entrarComo(page, amb.url(), pessoa); await page.waitForTimeout(2500); return await fn(page); }
    finally { graves.push(...erros.filter(erroGrave)); await fechar(); }
  };
  const criarPeloFormulario = async (page, { titulo, link, legenda, duplo = false }) => {
    await page.evaluate(() => irPara('postagens', document.getElementById('navPostagens')));
    await page.evaluate(() => { try { setPostagensSub('agendar', null); } catch (e) {} });
    const adicionar = page.locator('button[onclick="abrirFormPostAvulso()"]').first();
    await adicionar.waitFor({ timeout: 60000 }); await adicionar.click();
    await page.waitForFunction(s => [...document.querySelectorAll('#avulsoCliente option')].some(o => o.value === s), SLUG, { timeout: 20000 });
    await page.selectOption('#avulsoCliente', SLUG);
    await page.selectOption('#avulsoTipo', 'Arte');
    await page.fill('#avulsoTitulo', titulo);
    await page.fill('#avulsoLink', link);
    if (legenda != null) await page.fill('#avulsoLegenda', legenda);
    if (duplo) await page.dblclick('#btnSalvarAvulso'); else await page.click('#btnSalvarAvulso');
    const t = await esperar(() => page.evaluate(() => [...document.querySelectorAll('.toast,#toast')].map(x => x.innerText).join(' | ')).then(s => /Post criado|Não consegui|Confira|Escolhe|Escreve/.test(s) ? s : null), 30000);
    toasts.push(t || '(sem aviso)');
    return t || '';
  };
  try {
    // 1. Amanda cria a arte só com o essencial
    const tA = await comoPessoa('Amanda', p => criarPeloFormulario(p, { titulo: 'J172 Arte da Amanda', link: 'https://drive.google.com/j172-arte' }));
    const pA = await esperar(async () => (await postagensDoCliente()).find(p => p.titulo === 'J172 Arte da Amanda') || null, 20000);
    fim('1 Amanda cria a arte: nasce aguardando legenda, com a linha do tempo',
      pA?.status === 'aguardando_legenda' && pA.origemManual === true && pA.tipoManual === 'Arte' && pA.criadoPor === 'Amanda' && pA.legenda === '' && pA.linkVideo === 'https://drive.google.com/j172-arte'
        && Array.isArray(pA.historico) && pA.historico.length === 1 && /Post avulso criado por Amanda/.test(pA.historico[0].acao || ''),
      pA ? `${pA.status} · ${pA.tipoManual} · por ${pA.criadoPor} · histórico ${pA.historico?.length || 0}` : 'NÃO criada · aviso: ' + String(tA).slice(0, 160));

    // 2. aparece na fila de legendas do Chris
    const naFila = await comoPessoa('Chris', async page => {
      await page.evaluate(() => irPara('postagens', document.getElementById('navPostagens')));
      await page.evaluate(() => setPostagensSub('legenda', null));
      await page.waitForTimeout(1500); await page.evaluate(() => mudarEtapaLegendasI66('videos'));
      return !!await esperar(() => page.evaluate(() => document.body.innerText.includes('J172 Arte da Amanda')), 20000);
    });
    fim('2 a arte aparece na fila de legendas do Chris', naFila, naFila ? 'na fila' : 'NÃO aparece');

    // 3. Chris cria com legenda → fila da Cecília
    const tC = await comoPessoa('Chris', p => criarPeloFormulario(p, { titulo: 'J172 Arte do Chris', link: 'https://drive.google.com/j172-chris', legenda: 'Legenda completa da arte J172 para publicar.' }));
    const pC = await esperar(async () => (await postagensDoCliente()).find(p => p.titulo === 'J172 Arte do Chris') || null, 20000);
    fim('3 Chris cria com legenda: nasce aguardando agendamento, nunca agendado',
      pC?.status === 'aguardando_agendamento' && pC.legendaPor === 'Chris' && /Legenda completa/.test(pC.legenda || '') && !pC.dataAgendada,
      pC ? `${pC.status} · legenda por ${pC.legendaPor}` : 'NÃO criada · aviso: ' + String(tC).slice(0, 160));

    // 4. clique duplo não cria dois
    await comoPessoa('Amanda', p => criarPeloFormulario(p, { titulo: 'J172 Clique duplo', link: 'https://drive.google.com/j172-duplo', duplo: true }));
    await new Promise(r => setTimeout(r, 4000));
    const duplos = (await postagensDoCliente()).filter(p => p.titulo === 'J172 Clique duplo');
    fim('4 clique duplo cria uma postagem só', duplos.length === 1, `${duplos.length} postagem(ns)`);
    fim('sem erro grave', !graves.length, graves[0] || 'ok');
  } catch (e) { fim('execução', false, String(e).replace(/\s+/g, ' ').slice(0, 300) + ' · avisos: ' + toasts.join(' / ').slice(0, 200)); }
  finally {
    // quem semeia, fecha (T01): as postagens e o cliente da jornada saem das filas
    for (const p of await postagensDoCliente().catch(() => [])) await seed.set('postagens', p.id, { ...p, excluido: true }).catch(() => {});
    await seed.set('clientes_extras', SLUG, { slug: SLUG, nome: NOME, ativo: false, excluido: true }).catch(() => {});
  }
}
