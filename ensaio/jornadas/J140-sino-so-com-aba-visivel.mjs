// J140 — C1 custo (29/11/2026): o sino de avisos chamava o servidor (config_avisos + listar_avisos) a cada 60 s em toda aba aberta,
// inclusive escondida — ~6 mil chamadas/dia, o maior gasto do Google em novembro (R$ 488 em Functions).
// Esperado: com a aba escondida, nenhuma chamada; com a aba visível, uma rodada a cada 5 min; ao voltar para a aba depois de 1 min
// sem conferir, confere na hora (e não confere de novo se acabou de conferir). Ao fechar, para o relógio e a escuta da aba.
// Prova sem servidor: monta o módulo real no navegador com relógio e aba falsos e conta as chamadas ao `io`.
export const id = 'J140';
export const nome = 'Sino de avisos só chama o servidor com a aba visível, a cada 5 min';

export async function executar({ amb, nav, erroGrave, registrar }) {
  const t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok, ms: Date.now() - t0, detalhe });
  const base = amb.url().split('?')[0].replace(/[^/]*$/, '');
  const { page, erros, fechar } = await nav.novaPagina();
  try {
    await page.goto(base + 'index.html', { waitUntil: 'domcontentloaded' });
    const r = await page.evaluate(async base => {
      const mod = await import(base + 'gs-avisos-canal-i165.mjs?j140=' + Date.now());
      const espera = () => new Promise(r => setTimeout(r, 60));
      let agora = 1_000_000, tick = null, intervalo = 0, limpou = false, chamadas = 0;
      const doc = new EventTarget(); doc.visibilityState = 'visible';
      const mudarAba = v => { doc.visibilityState = v; doc.dispatchEvent(new Event('visibilitychange')); };
      const ambiente = { window: { location: { href: base + 'escritorio.html' }, document: doc, history: { replaceState() {} }, navigator: {} },
        setInterval: (fn, ms) => { tick = fn; intervalo = ms; return 1; }, clearInterval: () => { limpou = true; }, agora: () => agora };
      const ctx = { uid: 'u-j140', papel: 'Amanda', atorReal: 'Amanda', sessao: 's', geracao: 1, email: 'amanda@j140.test' };
      const root = document.createElement('div'); document.body.appendChild(root);
      const io = { configAvisos: async () => { chamadas++; throw Error('sem servidor no J140'); }, listarAvisos: async () => { chamadas++; return null; } };
      const canal = mod.montarAvisosCanalI165(root, { io, contexto: () => ctx, abrirEditor() {}, abrirPostagem() {}, abrirCentral() {}, ambiente });
      await espera();
      const out = { intervalo, aoMontar: chamadas };
      // aba escondida: o relógio bate e nada é chamado
      mudarAba('hidden'); agora += 5 * 60000; const a = chamadas; tick?.(); await espera(); out.escondida = chamadas - a;
      // aba visível: o relógio bate e confere uma vez
      doc.visibilityState = 'visible'; agora += 5 * 60000; const b = chamadas; tick?.(); await espera(); out.visivel = chamadas - b;
      // voltar logo depois de conferir (menos de 1 min): não chama de novo
      mudarAba('hidden'); agora += 20000; const c = chamadas; mudarAba('visible'); await espera(); out.voltaRapida = chamadas - c;
      // voltar depois de muito tempo escondida: confere na hora
      mudarAba('hidden'); agora += 30 * 60000; const d = chamadas; mudarAba('visible'); await espera(); out.voltaDemorada = chamadas - d;
      canal.destroy(); const e = chamadas; agora += 30 * 60000; mudarAba('hidden'); mudarAba('visible'); await espera(); out.depoisDeParar = chamadas - e; out.limpou = limpou;
      root.remove();
      return out;
    }, base);
    fim('1 O relógio do sino é de 5 minutos (era 1 minuto)', r.intervalo === 300000, `intervalo ${r.intervalo / 1000} s`);
    fim('2 Aba escondida: o relógio bate e o servidor NÃO é chamado', r.aoMontar >= 1 && r.escondida === 0, `ao abrir ${r.aoMontar} chamada(s) · com a aba escondida ${r.escondida}`);
    fim('3 Aba visível: o relógio bate e o sino confere', r.visivel >= 1, `com a aba visível ${r.visivel} chamada(s)`);
    fim('4 Voltar para a aba: confere na hora se passou tempo, e não repete se acabou de conferir', r.voltaDemorada >= 1 && r.voltaRapida === 0, `volta rápida ${r.voltaRapida} · volta depois de 30 min ${r.voltaDemorada}`);
    const graves = erros.filter(erroGrave);
    fim('5 Ao fechar o sino, nada mais é chamado', r.limpou && r.depoisDeParar === 0 && !graves.length, `relógio parado ${r.limpou ? 'sim' : 'NÃO'} · chamadas depois de fechar ${r.depoisDeParar}${graves.length ? ' · erro: ' + graves[0] : ''}`);
  } catch (e) { fim('Sino de avisos', false, String(e).replace(/\s+/g, ' ').slice(0, 220)); } finally { await fechar(); }
}
