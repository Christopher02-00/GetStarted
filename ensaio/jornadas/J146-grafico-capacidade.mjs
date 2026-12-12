// J146 — CP279 (30/11/2026, Chris aprovou a proposta: "Aprovo como está"). Gráfico de Capacidade: bônus de R$ 300/mês,
// ciclo do dia 15 ao 14; acertos sobem, erros descem e são definitivos. Esperado, pelo clique real:
//  1. Amanda abre "Capacidade": vê a equipe (sem o próprio cartão), lança um acerto para a Cecília → +5% / R$ 15 gravado.
//  2. Amanda começa um acerto e toca "Cancelar" → nada é gravado.
//  3. Amanda lança um erro (segurando o botão, com motivo) → gravado com o valor da tabela e o Chris recebe o aviso.
//  4. Chris lança para a Amanda e escolhe outro valor de erro (só ele pode).
//  5. Cecília vê só o próprio gráfico no Escritório: sem cartões, sem painel de lançar, com motivo e quem lançou.
//  6. Rules: Cecília não lança; a Amanda não muda nem apaga um erro, não muda o valor, não lança para si e não volta a data.
//  7. Link capacidade.html: a Cecília vê o mesmo gráfico; a Helo não lê os lançamentos da Cecília.
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ } from '../lib/emulador.mjs';
import { entrarComo, foto, abrirMenuSeMovel, emailDe } from '../lib/navegador.mjs';
export const id = 'J146';
export const nome = 'Gráfico de Capacidade: lançar, cancelar, erro definitivo e cada um vê só o seu';
const COL = 'capacidade_lancamentos_cp279';
const hojeSP = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const cicloDe = dia => { const [a, m, d] = dia.split('-').map(Number), mm = m + (d >= 15 ? 1 : 0); return (a + (mm > 12 ? 1 : 0)) + '-' + String(mm > 12 ? 1 : mm).padStart(2, '0'); };

function linhasRegra() {
  const L = fs.readFileSync(path.join(RAIZ, 'firestore.rules'), 'utf8').split('\n');
  const a = L.findIndex(l => l.startsWith('match/capacidade_lancamentos_cp279/')); if (a < 0) return null;
  let prof = 0; for (let i = a; i < L.length; i++) { prof += (L[i].match(/{/g) || []).length - (L[i].match(/}/g) || []).length; if (prof === 0) return [a + 1, i + 1]; }
  return null;
}

function linhaGenerica() {
  const L = fs.readFileSync(path.join(RAIZ, 'firestore.rules'), 'utf8').split('\n');
  const a = L.findIndex(l => l.startsWith('match/{AC}/{AE}{')); return a < 0 ? null : a + 2;
}

export async function executar({ amb, seed, nav, erroGrave, registrar, esperarNegacao }) {
  const t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const ciclo = cicloDe(hojeSP());
  const faixa = linhasRegra();
  // Sem `allow update/delete` na coleção: o alterar é negado na linha do bloco genérico match/{AC}/{AE} (que não lista esta coleção)
  // e o apagar não deixa linha no log. O caso 6 prova os dois pelo resultado (permission-denied + erro intacto).
  if (faixa) { esperarNegacao(id, 'create', faixa, 4); const g = linhaGenerica(); if (g) esperarNegacao(id, 'update', [g, g + 1], 1); }
  const lanc = async () => (await seed.listar(COL)).map(x => x.data || x);
  const graves = [];
  let aba = await nav.novaPagina();
  const trocar = async () => { graves.push(...aba.erros.filter(erroGrave)); await aba.fechar(); aba = await nav.novaPagina(); };
  // CP282: a tela só mostra de 15/12/2026 em diante; casos 1–10 usam o gancho de ensaio para lançar no ciclo de hoje.
  const GANCHO = '&capPrimeiro=2026-12';
  const abrirCapacidade = async (pessoa, extra = GANCHO) => {
    const { page } = aba;
    await entrarComo(page, amb.url('escritorio.html', extra), pessoa); await page.waitForTimeout(1500);
    await abrirMenuSeMovel(page);
    await page.locator('#navCapacidade').click();
    await page.waitForFunction(() => { const b = document.getElementById('capacidadeBoxCp279'); return b && /Bônus|gráfico/i.test(b.textContent) && !/Abrindo/.test(b.textContent); }, null, { timeout: 30000 });
  };
  const esperarGravado = async (antes, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { const l = await lanc(); if (l.length > antes) return l; await new Promise(r => setTimeout(r, 1000)); } return lanc(); };
  try {
    if (!faixa) { fim('regra da coleção existe', false, 'firestore.rules sem match/capacidade_lancamentos_cp279'); }
    // 1. Amanda lança um acerto para a Cecília
    await abrirCapacidade('Amanda');
    const { page } = aba;
    const cartoes = await page.$$eval('[data-cap="abrir"]', bs => bs.map(b => b.dataset.pessoa));
    await page.locator('[data-cap="abrir"][data-pessoa="Cecília"]').click();
    await page.locator('[data-cap="item"][data-item="ac_post_hora"]').click();
    await page.locator('[data-cap="gravar"]').click();
    const l1 = await esperarGravado(0);
    const a1 = l1.find(x => x.tipo === 'acerto' && x.pessoa === 'Cecília');
    await page.waitForFunction(() => /R\$ 15/.test(document.querySelector('[data-cap-reais]')?.textContent || '') && /5%/.test(document.querySelector('[data-cap-pct]')?.textContent || ''), null, { timeout: 10000 }).catch(() => {});
    const tela1 = await page.locator('[data-cap-pct]').textContent().catch(() => '');
    fim('1 Amanda vê a equipe (o próprio cartão primeiro, CP284) e lança um acerto para a Cecília', a1 && a1.pontos === 5 && a1.ciclo === ciclo && a1.lancadoPor === 'Amanda' && cartoes[0] === 'Amanda' && cartoes.includes('Cecília') && /5%/.test(tela1),
      `cartões: ${cartoes.join(', ')} · gravado: ${a1 ? a1.itemTexto + ' +' + a1.pontos + ' ciclo ' + a1.ciclo : 'nada'} · tela ${tela1}`);
    // 2. Cancelar não grava
    await page.locator('[data-cap="item"][data-item="ac_cal_conf"]').click();
    await page.locator('[data-cap="gravar"]').click();
    await page.locator('[data-cap="cancelar"]').click();
    await page.waitForTimeout(7000);
    const l2 = await lanc();
    fim('2 "Cancelar" nos 5 segundos não grava nada', l2.length === 1 && /Cancelado/.test(await page.locator('[data-cap-msg]').textContent()), `lançamentos: ${l2.length}`);
    // 3. Erro segurando o botão
    await page.locator('[data-cap="tipo"][data-tipo="erro"]').click();
    await page.locator('[data-cap="item"][data-item="er_sem_resposta"]').click(); // CP281: story saiu da Cecília
    const segurar = page.locator('[data-cap="segurar"]');
    await segurar.click({ trial: true }).catch(() => {});
    await segurar.hover(); await page.mouse.down(); await page.waitForTimeout(400); await page.mouse.up();
    const curto = (await lanc()).length;
    const msgSemMotivo = await page.locator('[data-cap-msg]').textContent().catch(() => '');
    await page.locator('#cap279motivo').fill('Story da Vitalle de terça ficou na fila (J146).');
    await page.locator('[data-cap="segurar"]').hover(); await page.mouse.down(); await page.waitForTimeout(1900); await page.mouse.up();
    const l3 = await esperarGravado(1);
    const e1 = l3.find(x => x.tipo === 'erro' && x.pessoa === 'Cecília');
    await page.waitForTimeout(2500);
    const tela3 = await page.locator('[data-cap-pct]').textContent().catch(() => '');
    const rq = await fetch(`http://127.0.0.1:${amb.portas.firestore}/v1/projects/get-started-4956d/databases/(default)/documents:runQuery`, { method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
      body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'demandas' }], where: { fieldFilter: { field: { fieldPath: 'destinatario' }, op: 'EQUAL', value: { stringValue: 'Chris' } } } } }) }).then(r => r.json());
    const avisos = rq.filter(x => x.document).map(x => x.document.fields?.titulo?.stringValue || '').filter(t => /^Capacidade: erro lançado para Cecília/.test(t));
    await foto(page, 'J146-amanda-erro');
    fim('3 Erro só grava segurando o botão; vale a tabela e o Chris é avisado', curto === 1 && e1 && e1.pontos === 5 && /fila/.test(e1.motivo) && /0%/.test(tela3) && avisos.length === 1,
      `toque curto: ${curto === 1 ? 'não gravou' : 'GRAVOU'} (${msgSemMotivo || '—'}) · erro: ${e1 ? '−' + e1.pontos + ' "' + e1.motivo.slice(0, 30) + '"' : 'nada'} · tela ${tela3} · avisos ao Chris: ${avisos.length}`);
    // 4. Chris lança erro para a Amanda com outro valor
    await trocar();
    await abrirCapacidade('Chris');
    const p4 = aba.page;
    await p4.locator('[data-cap="abrir"][data-pessoa="Amanda"]').click();
    await p4.locator('[data-cap="tipo"][data-tipo="erro"]').click();
    await p4.locator('[data-cap="item"][data-item="er_cal_erro"]').click();
    await p4.locator('#cap279valor').selectOption('50');
    await p4.locator('#cap279motivo').fill('Calendário da Bluefit liberado com o mês errado (J146).');
    await p4.locator('[data-cap="segurar"]').hover(); await p4.mouse.down(); await p4.waitForTimeout(1900); await p4.mouse.up();
    const l4 = await esperarGravado(2);
    const e2 = l4.find(x => x.tipo === 'erro' && x.pessoa === 'Amanda');
    fim('4 Chris lança para a Amanda e muda o valor do erro (R$ 150)', e2 && e2.pontos === 50 && e2.lancadoPor === 'Chris', e2 ? `−${e2.pontos} por ${e2.lancadoPor}` : 'nada gravado');
    // 5. Cecília vê só o seu
    await trocar();
    await abrirCapacidade('Cecília');
    const p5 = aba.page;
    const v5 = await p5.evaluate(() => ({ cartoes: document.querySelectorAll('[data-cap="abrir"]').length, painel: !!document.querySelector('[data-cap-lancar]'),
      texto: document.getElementById('capacidadeBoxCp279').textContent, pct: document.querySelector('[data-cap-pct]')?.textContent || '' }));
    await foto(p5, 'J146-cecilia');
    fim('5 Cecília vê só o próprio gráfico, com motivo e quem lançou', v5.cartoes === 0 && !v5.painel && /Story da Vitalle/.test(v5.texto) && /lançado por Amanda/.test(v5.texto) && !/Bluefit liberado/.test(v5.texto) && /0%/.test(v5.pct),
      `cartões ${v5.cartoes} · painel de lançar ${v5.painel ? 'PRESENTE' : 'ausente'} · ${v5.pct}`);
    // 6. Rules
    const tentar = async (pessoa, fn, arg, extra = GANCHO) => {
      await trocar();
      const pg = aba.page;
      await pg.goto(amb.url('capacidade.html', extra), { waitUntil: 'domcontentloaded' });
      await pg.waitForFunction(() => typeof window.__ensaioLogin === 'function' && !!window.__capFbEnsaio, null, { timeout: 20000 });
      await pg.evaluate(([e, n]) => window.__ensaioLogin(e, n), [emailDe(pessoa), pessoa]);
      await pg.waitForFunction(e => window.__capacidadeEmailCp279 === e, emailDe(pessoa), { timeout: 20000 });
      return pg.evaluate(fn, arg);
    };
    const base = (alvo, alvoEmail, autor, autorEmail, extra = {}) => {
      const dia = hojeSP();
      return { schema: 1, ciclo, dia, pessoa: alvo, pessoaEmail: alvoEmail, tipo: 'acerto', item: 'ac_semana', itemTexto: 'Semana em dia', pontos: 15, motivo: '', lancadoPor: autor, lancadoPorEmail: autorEmail, ...extra };
    };
    const rc = await tentar('Cecília', async ([reg]) => {
      const f = window.__capFbEnsaio; const id = 'cap279_j146cecilia0001';
      try { await f.setDoc(f.doc(f.db, 'capacidade_lancamentos_cp279', id), { ...reg, id, criadoEm: f.serverTimestamp() }); return 'permitido'; } catch (e) { return String(e.code || e.message); }
    }, [base('Helo', emailDe('Helo'), 'Amanda', emailDe('Cecília'))]);
    const passado = cicloDe(hojeSP()) === '2026-12' ? '2026-11' : '2026-12';
    const ra = await tentar('Amanda', async ([erroId, regs]) => {
      const f = window.__capFbEnsaio, out = {};
      const r = async p => { try { await p; return 'permitido'; } catch (e) { return String(e.code || e.message); } };
      out.mudar = await r(f.updateDoc(f.doc(f.db, 'capacidade_lancamentos_cp279', erroId), { pontos: 0 }));
      out.apagar = await r(f.deleteDoc(f.doc(f.db, 'capacidade_lancamentos_cp279', erroId)));
      for (const [k, reg] of Object.entries(regs)) { const id = 'cap279_j146' + k.padEnd(10, '0'); out[k] = await r(f.setDoc(f.doc(f.db, 'capacidade_lancamentos_cp279', id), { ...reg, id, criadoEm: f.serverTimestamp() })); }
      return out;
    }, [e1?.id || 'x', {
      valor: base('Cecília', emailDe('Cecília'), 'Amanda', emailDe('Amanda'), { tipo: 'erro', item: 'er_sem_resposta', itemTexto: 'Não respondeu', pontos: 50, motivo: 'tentativa J146' }),
      propria: base('Amanda', emailDe('Amanda'), 'Amanda', emailDe('Amanda')),
      passado: base('Cecília', emailDe('Cecília'), 'Amanda', emailDe('Amanda'), { ciclo: passado, dia: passado + '-10' }),
    }]);
    const depois = await lanc();
    const erroIntacto = depois.find(x => x.id === e1?.id)?.pontos === 5;
    const todasNegadas = [rc, ...Object.values(ra)].every(x => /permission/i.test(x));
    fim('6 Rules: Cecília não lança; Amanda não muda/apaga erro, não muda valor, não lança para si nem no ciclo passado', todasNegadas && erroIntacto && depois.length === 3,
      `Cecília→Helo ${rc} · ${Object.entries(ra).map(([k, v]) => k + ' ' + (/permission/i.test(v) ? 'negado' : v)).join(' · ')} · erro ${erroIntacto ? 'intacto' : 'ALTERADO'} · total ${depois.length}`);
    // 7. Link: Cecília vê o seu; Helo não lê o da Cecília
    const r7 = await tentar('Cecília', async () => { await new Promise(r => { const t = Date.now(); const i = setInterval(() => { if (document.querySelector('[data-cap-pct]') || Date.now() - t > 20000) { clearInterval(i); r(); } }, 300); });
      return { pct: document.querySelector('[data-cap-pct]')?.textContent || '', painel: !!document.querySelector('[data-cap-lancar]'), motivo: /Story da Vitalle/.test(document.body.textContent), entrar: getComputedStyle(document.getElementById('entrar')).display !== 'none' }; });
    await foto(aba.page, 'J146-link-cecilia');
    const r8 = await tentar('Helo', async ([email]) => { const f = window.__capFbEnsaio;
      try { const s = await f.getDocs(f.query(f.collection(f.db, 'capacidade_lancamentos_cp279'), f.where('pessoaEmail', '==', email))); return 'leu ' + s.size; } catch (e) { return String(e.code || e.message); } }, [emailDe('Cecília')]);
    graves.push(...aba.erros.filter(erroGrave));
    fim('7 Link capacidade.html: Cecília vê o seu (só leitura); Helo não lê o da Cecília', /0%/.test(r7.pct) && !r7.painel && r7.motivo && !r7.entrar && /permission/i.test(r8) && !graves.length,
      `Cecília: ${r7.pct}, painel ${r7.painel ? 'PRESENTE' : 'ausente'}, quadro de entrar ${r7.entrar ? 'VISÍVEL' : 'escondido'} · Helo lendo a Cecília: ${r8}${graves.length ? ' · erro: ' + graves[0] : ''}`);
    // 8. CP280 (30/11, Chris): a Yas saiu da equipe do gráfico; editores e filmmakers têm "Qualidade da entrega".
    await trocar();
    await abrirCapacidade('Amanda');
    const p8 = aba.page;
    const cart8 = await p8.$$eval('[data-cap="abrir"]', bs => bs.map(b => b.dataset.pessoa));
    const grupos = async pessoa => { await p8.locator(`[data-cap="abrir"][data-pessoa="${pessoa}"]`).click();
      const r = {}; for (const t of ['acerto', 'erro']) { await p8.locator(`[data-cap="tipo"][data-tipo="${t}"]`).click();
        r[t] = await p8.$$eval('[data-cap="item"]', bs => bs.map(b => b.dataset.item + '|' + (b.querySelector('small')?.textContent || ''))); }
      return r; };
    const helo = await grupos('Helo');
    const qual = l => l.filter(x => /qualidade da entrega/i.test(x.split("|")[1] || "")).map(x => x.split('|')[0]);
    await p8.locator('[data-cap="tipo"][data-tipo="acerto"]').click();
    const antes8 = (await lanc()).length;
    const temQual = (await p8.locator('[data-cap="item"][data-item="ac_ed_qualidade"]').count()) > 0;
    if (temQual) { await p8.locator('[data-cap="item"][data-item="ac_ed_qualidade"]').click(); await p8.locator('[data-cap="gravar"]').click(); }
    const l8 = temQual ? await esperarGravado(antes8) : await lanc();
    const q8 = l8.find(x => x.pessoa === 'Helo' && x.item === 'ac_ed_qualidade');
    await p8.locator('[data-cap="voltar"]').click();
    const luis = await grupos('Luís');
    fim('8 CP280: Yas fora; Helo e Luís com "Qualidade da entrega"; acerto de qualidade gravado', !cart8.includes('Yas') && qual(helo.acerto).length >= 2 && qual(helo.erro).length >= 2 && qual(luis.acerto).length >= 2 && qual(luis.erro).length >= 2 && q8?.pontos === 5,
      `cartões: ${cart8.join(', ')} · Helo qualidade ${qual(helo.acerto).length}+${qual(helo.erro).length} · Luís qualidade ${qual(luis.acerto).length}+${qual(luis.erro).length} · gravado ${q8 ? '+' + q8.pontos : 'nada'}`);
    await trocar();
    await abrirCapacidade('Yas').catch(() => {});
    const t9 = await aba.page.locator('#capacidadeBoxCp279').textContent().catch(() => '');
    fim('9 CP280: a Yas abre a aba e vê que não participa (nada quebra)', /não participa/i.test(t9) && !/R\$/.test(t9), t9.replace(/\s+/g, ' ').slice(0, 120));
    // 10. CP281 (30/11, Chris): itens pela função real.
    await trocar();
    await abrirCapacidade('Chris');
    const p10 = aba.page;
    const itensDe = async pessoa => { await p10.locator(`[data-cap="abrir"][data-pessoa="${pessoa}"]`).click(); const r = [];
      for (const t of ['acerto', 'erro']) { await p10.locator(`[data-cap="tipo"][data-tipo="${t}"]`).click();
        r.push(...await p10.$$eval('[data-cap="item"]', bs => bs.map(b => b.dataset.item + '|' + (b.querySelector('small')?.textContent || '')))); }
      await p10.locator('[data-cap="voltar"]').click(); return r; };
    const ids = l => l.map(x => x.split('|')[0]);
    const ama = ids(await itensDe('Amanda')), cec = ids(await itensDe('Cecília')), hel = ids(await itensDe('Helo'));
    const nat = await itensDe('Nathan'), natIds = ids(nat), luiIds = ids(await itensDe('Luís'));
    const natEdicao = nat.filter(x => /Edição/.test(x.split('|')[1] || ''));
    const tem = (l, ...k) => k.every(x => l.includes(x));
    const ok10 = tem(ama, 'ac_gestao_sozinha') && !cec.includes('er_story') && tem(cec, 'er_reuniao_data', 'er_avisos_cal', 'ac_avisos_cal')
      && tem(hel, 'ac_ed_responde', 'ac_ed_seq_boa', 'er_ed_seq_ruim') && !natEdicao.length && tem(natIds, 'ac_fi_seq_boa', 'er_fi_seq_ruim', 'ac_fi_resultado', 'ac_fi_qualidade')
      && tem(luiIds, 'ac_fi_seq_boa', 'er_fi_seq_ruim', 'ac_fi_resultado');
    await foto(p10, 'J146-itens-cp281');
    fim('10 CP281: Amanda resolve sozinha; Cecília sem story e com reuniões/avisos; editores respondem e têm sequência; Nathan e Luís só filmmakers', ok10,
      `Amanda sozinha ${ama.includes('ac_gestao_sozinha')} · Cecília story ${cec.includes('er_story') ? 'AINDA' : 'fora'}, reunião ${cec.includes('er_reuniao_data')}, avisos ${cec.includes('er_avisos_cal')}/${cec.includes('ac_avisos_cal')} · Helo responde ${hel.includes('ac_ed_responde')}, sequência ${hel.includes('ac_ed_seq_boa')}/${hel.includes('er_ed_seq_ruim')} · Nathan itens de Edição ${natEdicao.length}, sequência ${natIds.includes('ac_fi_seq_boa')}, resultado ${natIds.includes('ac_fi_resultado')} · Luís resultado ${luiIds.includes('ac_fi_resultado')}`);
    // 11. CP282 + CP283 (30/11, Chris): só de dezembro em diante, mas o treino (15/11 → 14/12) fica aberto para lançar enquanto for o ciclo de hoje.
    const PRIMEIRO = '2027-01', TREINO = '2026-12', emTreino = ciclo === TREINO;
    const rot = c => { const [, m] = c.split('-').map(Number); return `15/${String((m + 10) % 12 + 1).padStart(2, '0')} → 14/${String(m).padStart(2, '0')}`; };
    const abre = emTreino ? TREINO : (ciclo > PRIMEIRO ? ciclo : PRIMEIRO);
    await trocar();
    await abrirCapacidade('Chris', '');
    const p11 = aba.page;
    const lerCiclo = pg => pg.evaluate(() => ({ txt: document.querySelector('[data-cap-ciclo]')?.textContent || '', ant: !!document.querySelector('[data-cap="ciclo-ant"]')?.disabled, prox: !!document.querySelector('[data-cap="ciclo-prox"]')?.disabled }));
    const c11a = await lerCiclo(p11);
    await p11.locator('[data-cap="abrir"][data-pessoa="Cecília"]').click();
    const painel11 = await p11.locator('[data-cap-lancar]').count();
    await p11.locator('[data-cap="voltar"]').click();
    await p11.locator('[data-cap="ciclo-ant"]').click({ force: true }).catch(() => {}); await p11.waitForTimeout(1200);
    const c11b = await lerCiclo(p11);
    let c11p = { txt: '' };
    // 12/12 (CI do PR #307, celular): o clique à força se perdeu na máquina lenta e o erro era engolido. Clique normal (espera o botão
    // estar pronto para receber) e espera pelo ciclo novo; se não vier, o caso fica vermelho dizendo o que houve.
    if (emTreino) {
      const falha = await p11.locator('[data-cap="ciclo-prox"]').click({ timeout: 15000 })
        .then(() => p11.waitForFunction(t => (document.querySelector('[data-cap-ciclo]')?.textContent || '').startsWith(t), rot(PRIMEIRO), { timeout: 15000 }))
        .then(() => '', e => String(e).replace(/\s+/g, ' ').slice(0, 160));
      c11p = await lerCiclo(p11); if (falha) c11p.txt += ` [${falha}]`;
    }
    const c11c = await tentar('Cecília', async () => { await new Promise(r => { const t = Date.now(); const i = setInterval(() => { if (document.querySelector('[data-cap-ciclo]') || Date.now() - t > 20000) { clearInterval(i); r(); } }, 300); });
      return { txt: document.querySelector('[data-cap-ciclo]')?.textContent || '' }; }, undefined, '');
    const ok11 = c11a.txt.startsWith(rot(abre)) && c11a.ant && c11b.txt.startsWith(rot(abre)) && c11c.txt.startsWith(rot(abre)) && painel11 === 1
      && (emTreino ? /treino/.test(c11a.txt) && c11p.txt.startsWith(rot(PRIMEIRO)) : !/treino/.test(c11a.txt + c11c.txt));
    fim('11 CP282/CP283: treino aberto para lançar até 14/12; nada antes dele; depois de 15/12 só dezembro em diante', ok11,
      `hoje ${ciclo} · abre "${c11a.txt}" (‹ ${c11a.ant ? 'desligada' : 'ligada'}) · painel de lançar ${painel11 ? 'presente' : 'AUSENTE'} · depois do ‹ "${c11b.txt}"${emTreino ? ` · › "${c11p.txt}"` : ''} · Cecília no link "${c11c.txt}"`);
    // 12. CP284 (01/12, Chris): valores claros em % e R$; a Amanda vê o próprio gráfico; itens novos da Amanda (gestão de equipe) e dos editores.
    await trocar();
    await abrirCapacidade('Amanda');
    const p12 = aba.page;
    const topo12 = await p12.locator('#capacidadeBoxCp279').textContent();
    const ehTreino12 = ciclo < '2027-01';
    const meu = await p12.locator('[data-cap="abrir"][data-pessoa="Amanda"]').first().textContent().catch(() => '');
    await p12.locator('[data-cap="abrir"][data-pessoa="Amanda"]').click().catch(() => {});
    await p12.waitForTimeout(800);
    const v12 = await p12.evaluate(() => ({ txt: document.getElementById('capacidadeBoxCp279').textContent, painel: !!document.querySelector('[data-cap-lancar]') }));
    await foto(p12, 'J146-amanda-meu-grafico');
    await trocar();
    await abrirCapacidade('Chris');
    const p12c = aba.page;
    const itensChris = async pessoa => { await p12c.locator(`[data-cap="abrir"][data-pessoa="${pessoa}"]`).click(); const r = [];
      for (const t of ['acerto', 'erro']) { await p12c.locator(`[data-cap="tipo"][data-tipo="${t}"]`).click();
        r.push(...await p12c.$$eval('[data-cap="item"]', bs => bs.map(b => b.dataset.item + '|' + b.textContent.replace(/\s+/g, ' ')))); }
      await p12c.locator('[data-cap="voltar"]').click(); return r; };
    const am = await itensChris('Amanda'), he = await itensChris('Helo');
    const idsA = am.map(x => x.split('|')[0]), idsH = he.map(x => x.split('|')[0]);
    const temA = ['ac_gestao_elogio', 'ac_gestao_equipe_org', 'ac_gestao_destravou', 'ac_gestao_retorno', 'ac_gestao_antecipou', 'ac_gestao_sozinha', 'er_gestao_chris', 'er_gestao_sem_direcao', 'er_gestao_problema'].every(k => idsA.includes(k));
    const semCal = !am.some(x => /aprovado pelo cliente sem/i.test(x));
    const temH = ['ac_ed_dificil', 'ac_ed_criatividade', 'ac_ed_cor', 'er_ed_cor'].every(k => idsH.includes(k)) && !idsH.includes('er_ed_criatividade');
    const formato = am.some(x => /\+5% \(\+R\$ 15\)/.test(x)) && am.some(x => /−5% \(−R\$ 15\)/.test(x));
    const textos = /Cada 1% = R\$ 3/.test(topo12) && /Meu gráfico/.test(meu) && /Seu bônus até agora/.test(v12.txt) && /Máximo possível agora: R\$ 150 \(perdeu R\$ 150 em erros\)/.test(v12.txt) && /cada uma vale \+15% = R\$ 45/.test(v12.txt) && (ehTreino12 ? /Total do treino \(não é pago\)/ : /Total de bônus da equipe neste ciclo/).test(topo12);
    fim('12 CP284: textos em % e R$; Amanda vê "Meu gráfico" sem painel; itens novos da Amanda e dos editores; sem "calendário aprovado"', textos && !v12.painel && temA && semCal && temH && formato,
      `textos ${textos} · cartão "${meu.replace(/\s+/g, ' ').slice(0, 40)}" · painel ${v12.painel ? 'PRESENTE' : 'ausente'} · Amanda itens ${temA} (sem calendário ${semCal}) · Helo itens ${temH} · formato % e R$ ${formato}`);
  } catch (e) { await foto(aba.page, 'J146-falha').catch(() => {}); fim('Gráfico de Capacidade', false, (String(e) + (e?.cause ? ' · causa: ' + String(e.cause) : '') + ' · ' + String(e?.stack || '').split('\n').slice(1, 3).join(' ')).replace(/\s+/g, ' ').slice(0, 420)); }
  finally { await aba.fechar(); }
}
