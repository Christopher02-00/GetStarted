// J174 — CP327 (16/12/2026, Chris: "coloque eu, Christopher, como opção de editor no site … para que a Amanda possa direcionar
// vídeos para mim e eu possa subir os vídeos"). O Chris entra na lista de editores atuais (a mesma de Helo e João Victor):
//  1. Amanda, "Sem editor — distribuir agora": o seletor oferece o Chris; ela escolhe e salva pelo «Editar envio».
//  2. O vídeo fica com o Chris e ele recebe o aviso "🎬 Vídeo para editar".
//  3. O resumo por editor mostra o Chris sem "revisar responsável" e sem alvo inventado.
//  4. O Chris entra, vê o vídeo em «Meus Vídeos» e envia pelo «📤 Enviar pra aprovação»: o vídeo vai para aprovação.
//  5. Servidor (somente edição, CP194) e Raio-X aceitam o Chris: um vídeo dele não vira "C2 vídeo com quem não edita".
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RAIZ } from '../lib/emulador.mjs';
import { entrarComo, entrarGerencia, foto } from '../lib/navegador.mjs';
export const id = 'J174';
export const nome = 'Chris como editor: a Amanda direciona o vídeo para ele, ele vê em Meus Vídeos e envia para aprovação';
const V = 'j174-para-o-chris', T = 'Mochi — Vídeo J174 para o Chris editar', LINK = 'https://drive.google.com/file/d/j174-final/view';

export async function executar({ amb, seed, nav, erroGrave, registrar }) {
  const agora = new Date().toISOString(), hoje = agora.slice(0, 10), t0 = Date.now();
  const fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok, ms: Date.now() - t0, detalhe });
  await seed.set('videos_producao', V, { cliente: 'mochi', clienteNome: 'Mochi', data: hoje, criadoEm: new Date(), excluido: false, avulso: true,
    enviadoPor: 'Nathan', filmmaker: 'Nathan', linkOriginal: 'https://drive.google.com/file/d/j174/view', titulo: T, status: 'aguardando_edicao', editorAtribuido: '' });
  await amb.aguardarFunctionsOciosas?.();
  try {
    // 1–3) Amanda direciona para o Chris
    { const { page, erros, fechar } = await nav.novaPagina();
      try { page.on('dialog', d => d.accept());
        await entrarComo(page, amb.url(), 'Amanda'); await page.waitForTimeout(2500);
        await entrarGerencia(page); await page.evaluate(() => navegarGerenciaSub('videos'));
        const sel = page.locator(`#gerenciaVideos select.editorSelect[onchange*="${V}"]`);
        await sel.waitFor({ timeout: 20000 });
        const opcoes = (await sel.locator('option').evaluateAll(os => os.map(o => o.value))).filter(Boolean);
        await sel.selectOption('Chris');
        const dlg = page.locator('#correcaoVideoI53'); await dlg.waitFor({ timeout: 15000 });
        const escolhido = await dlg.locator('#i53-editor').inputValue();
        await dlg.locator('button[type="submit"]').click();
        await page.waitForFunction(() => !document.getElementById('correcaoVideoI53'), null, { timeout: 20000 });
        const v = await seed.get('videos_producao', V);
        const avisos = (await seed.listar('demandas')).filter(d => d.destinatario === 'Chris' && /Vídeo para editar/.test(d.titulo || '') && (d.titulo || '').includes(T) && !d.excluido);
        fim('1 a Amanda vê o Chris no seletor e direciona o vídeo para ele', opcoes.includes('Chris') && escolhido === 'Chris' && v?.editorAtribuido === 'Chris' && v?.editorAtribuidoPor === 'Amanda',
          `opções: ${opcoes.join(', ') || 'nenhuma'} · no formulário: ${escolhido || '-'} · gravado: ${v?.editorAtribuido || '-'} por ${v?.editorAtribuidoPor || '-'}`);
        fim('2 o Chris recebe o aviso "Vídeo para editar"', avisos.length === 1, `avisos: ${avisos.length}`);
        await page.evaluate(async () => { await window.renderGerenciaVideos(); });
        const card = await page.evaluate(() => [...document.querySelectorAll('#gerenciaVideos .resumoCard')].map(x => ({ t: x.textContent.replace(/\s+/g, ' ').trim(), red: x.classList.contains('red') })).find(x => /^\d+ ?Chris · pra editar/.test(x.t)) || null);
        fim('3 resumo por editor: o Chris aparece como editor atual, sem "revisar responsável" e sem alvo 0', !!card && !/revisar responsável|alvo 0/.test(card.t) && !card.red, card ? card.t.slice(0, 90) + (card.red ? ' · vermelho' : '') : 'sem cartão do Chris');
        const graves = erros.filter(erroGrave); if (graves.length) fim('1–3 console da Amanda sem erro grave', false, graves[0]);
        await foto(page, 'J174-amanda');
      } catch (e) { await foto(page, 'J174-falha-amanda'); fim('1–3 Amanda direciona para o Chris', false, String(e).replace(/\s+/g, ' ').slice(0, 260)); } finally { await fechar(); } }

    // 4) Chris edita e envia
    { const { page, erros, fechar } = await nav.novaPagina();
      try { page.on('dialog', d => d.accept());
        await entrarComo(page, amb.url(), 'Chris'); await page.waitForTimeout(2500);
        await page.evaluate(() => { irPara('videos', document.getElementById('navVideos')); return setVideosSub('meus', document.getElementById('subtabMeusVideos')); });
        await page.waitForFunction(t => (document.getElementById('view-videos')?.innerText || '').includes(t), T, { timeout: 20000 });
        await page.locator(`#link_${V}`).fill(LINK);
        await page.locator(`button[onclick="enviarVideoParaAprovacao('${V}')"]`).click();
        let v; for (let i = 0; i < 30; i++) { v = await seed.get('videos_producao', V); if (v?.status === 'aguardando_aprovacao') break; await page.waitForTimeout(500); }
        const graves = erros.filter(erroGrave);
        fim('4 o Chris vê o vídeo em Meus Vídeos e envia para aprovação', v?.status === 'aguardando_aprovacao' && v?.linkFinalizado === LINK && !graves.length,
          `status: ${v?.status} · link: ${v?.linkFinalizado ? 'ok' : '-'}${graves.length ? ' · erro: ' + graves[0] : ''}`);
        await foto(page, 'J174-chris');
      } catch (e) { await foto(page, 'J174-falha-chris'); fim('4 Chris envia o vídeo', false, String(e).replace(/\s+/g, ' ').slice(0, 260)); } finally { await fechar(); } }

    // 5) servidor e Raio-X aceitam o Chris
    { const { EDITORES_SOMENTE_EDICAO_CP194 } = await import(pathToFileURL(path.join(RAIZ, 'functions-get/encaminhamento-somente-edicao-cp194.mjs')).href);
      const { EDITORES_RAIO_X } = await import(pathToFileURL(path.join(RAIZ, '.github/scripts/raio-x-operacao.mjs')).href);
      fim('5 somente edição (servidor) e Raio-X aceitam o Chris', EDITORES_SOMENTE_EDICAO_CP194.includes('Chris') && EDITORES_RAIO_X.includes('Chris'),
        `servidor: ${EDITORES_SOMENTE_EDICAO_CP194.join(', ')} · Raio-X: ${EDITORES_RAIO_X.join(', ')}`); }
  } finally {
    const x = await seed.get('videos_producao', V);
    if (x) { const { id: _i, ...dados } = x; await seed.set('videos_producao', V, { ...dados, excluido: true, excluidoPor: 'ensaio-j174', excluidoEm: new Date().toISOString() }); }
    for (const d of (await seed.listar('demandas')).filter(d => (d.titulo || '').includes(T) && !d.excluido)) { const { id: k, ...dados } = d; await seed.set('demandas', k, { ...dados, excluido: true, status: 'cancelada' }); }
  }
}
