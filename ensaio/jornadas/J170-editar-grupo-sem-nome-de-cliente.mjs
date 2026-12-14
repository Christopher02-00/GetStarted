// J170 — CP318 (14/12/2026, Chris: "Sim, troque"): o «Editar grupo» em Mensalidades trazia nome de cliente escrito no código
// (catálogo E05): o pagador de exemplo era um cliente, as empresas de exemplo também, e o nome do grupo vinha preenchido com o
// nome de um grupo real quando o servidor não tinha nome. Esperado, pelo clique, para qualquer cliente:
//  1. Nenhum exemplo do formulário usa o slug de um cliente cadastrado.
//  2. O nome do grupo mostra só o que vem do servidor (vazio quando o servidor não tem nome).
//  3. Abrir o formulário não grava nada.
import { entrarComo, foto, abrirMenuSeMovel } from '../lib/navegador.mjs';
export const id = 'J170';
export const nome = 'Mensalidades: «Editar grupo» sem nome de cliente escrito no código';

const assinatura = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(c => [c, x[c]])) : x);

export async function executar({ seed, amb, nav, erroGrave, registrar }) {
  const t0 = Date.now(), caso = (c, ok, detalhe) => registrar({ jornada: id, caso: c, ok: !!ok, ms: Date.now() - t0, detalhe: String(detalhe).slice(0, 400) });
  const config = await seed.get('config_financeiro', 'cobranca_agrupada');
  const antes = assinatura(config);
  const grupoServidor = (config?.grupos || []).find(g => g?.ativo !== false && g?.excluido !== true) || null;
  const slugs = (await seed.listar('clientes_config')).map(c => String(c.id).toLowerCase()).filter(Boolean);
  const { page, erros, fechar } = await nav.novaPagina();
  try {
    page.on('dialog', d => d.type() === 'prompt' ? d.accept('ensaio-senha-pessoal-123') : d.accept());
    await entrarComo(page, amb.url(), 'Chris'); await page.waitForTimeout(2500); await abrirMenuSeMovel(page);
    await page.evaluate(() => document.getElementById('navMensalidades')?.click());
    const grupo = page.locator('#mensalidadesBox [data-cobranca-agrupada] details');
    await grupo.waitFor({ state: 'attached', timeout: 30000 }); await grupo.scrollIntoViewIfNeeded();
    if (!(await grupo.evaluate(e => e.open))) await grupo.locator('summary').click();
    const form = await page.evaluate(() => Object.fromEntries(['cagPagador', 'cagNome', 'cagMembros'].map(id => { const el = document.getElementById(id); return [id, { exemplo: el?.placeholder || '', inicial: el?.defaultValue || '' }]; })));
    await foto(page, 'J170-editar-grupo');
    const exemplos = Object.entries(form).map(([id, v]) => `${id}: ${v.exemplo}`).join(' · ');
    const comCliente = slugs.filter(s => Object.values(form).some(v => new RegExp(`(^|[^a-z0-9-])${s}([^a-z0-9-]|$)`, 'i').test(v.exemplo)));
    caso('1 nenhum exemplo usa o slug de um cliente cadastrado', slugs.length && !comCliente.length, `clientes: ${slugs.length} · no exemplo: ${comCliente.join(', ') || 'nenhum'} · ${exemplos}`);
    const nomeServidor = String(grupoServidor?.nome || '').trim();
    caso('2 o nome do grupo vem só do servidor', form.cagNome.inicial === nomeServidor, `na tela: ${JSON.stringify(form.cagNome.inicial)} · servidor: ${JSON.stringify(nomeServidor)}`);
    caso('3 abrir o formulário não grava nada', assinatura(await seed.get('config_financeiro', 'cobranca_agrupada')) === antes, 'grupo igual ao de antes');
    const graves = erros.filter(erroGrave); caso('sem erro grave (Chris)', !graves.length, graves[0] || 'ok');
  } catch (e) { await foto(page, 'J170-falha').catch(() => {}); caso('execução (Chris)', false, String(e).replace(/\s+/g, ' ')); }
  finally { await fechar(); }
}
