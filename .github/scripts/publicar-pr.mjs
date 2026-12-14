// Padrão 2.0 (Chris, 14/12/2026): publicar um PR em um comando, sem passo esquecido.
// Espera as verificações → recusa se alguma falhou → merge squash do commit conferido → espera o Pages → confere no ar,
// arquivo por arquivo, o hash igual ao do main → roda os dois vigias → volta a pasta ao main → imprime o resumo para o Chris.
// Uso: node .github/scripts/publicar-pr.mjs <número do PR> [--ok-rules]
// firestore.rules publica no merge: só com ok nominal do Chris (--ok-rules). functions-get/ não publica aqui (workflow próprio, com ok).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { setTimeout as esperar } from 'node:timers/promises';

const SITE = 'https://get-started.agency';
const gh = (...a) => execFileSync('gh', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const gitBuf = (...a) => execFileSync('git', a, { maxBuffer: 256 * 1024 * 1024 });
const log = m => console.log(`[publicar] ${m}`);
const parar = m => { console.error(`❌ ${m}`); process.exit(1); };
// arquivo servido pelo Pages: tudo que não é ferramenta, teste, documento ou servidor
export const servidoNoSite = a => !/^(\.github|\.githooks|\.claude|\.qa-get|ensaio|fichas|functions-get|ferramentas|scripts|TRANSFERENCIA)\//.test(a) && !/\.md$/.test(a) && !/^(firestore\.rules|firebase\.json|\.firebaserc|\.gitignore|package(-lock)?\.json)$/.test(a);

// falha no preparo da máquina do GitHub (baixar navegador, Java, dependências) não é do código: repete uma vez, sozinho (14/12: repositório da Microsoft respondeu 403)
const PREPARO = /^(Set up job|Run actions\/|Cache |Firebase CLI|Dependências)/;
export function falhaDePreparo(link) {
  const m = String(link || '').match(/runs\/(\d+)\/job\/(\d+)/); if (!m) return null;
  const passo = gh('api', `repos/{owner}/{repo}/actions/jobs/${m[2]}`, '-q', '[.steps[]|select(.conclusion=="failure")][0].name // ""');
  return passo && PREPARO.test(passo) ? { run: m[1], passo } : null;
}

async function esperarVerificacoes(n) {
  const repetidos = new Set();
  // as exigidas pelo main vêm do próprio GitHub; a cobertura (P10) só aparece depois da bateria: exige duas leituras seguidas sem nada pendente
  let exigidas = []; try { exigidas = gh('api', 'repos/{owner}/{repo}/branches/main/protection/required_status_checks', '-q', '.contexts[]').split('\n').filter(Boolean); } catch { log('não li as verificações exigidas; sigo pelas que aparecem'); }
  for (let i = 0, quietas = 0; ; i++) {
    const v = JSON.parse(gh('pr', 'checks', n, '--json', 'name,bucket,link'));
    const pendentes = v.filter(c => c.bucket === 'pending'), falhas = v.filter(c => c.bucket === 'fail' || c.bucket === 'cancel');
    if (falhas.length) {
      const preparo = falhas.map(c => falhaDePreparo(c.link));
      if (preparo.some(f => !f || repetidos.has(f.run))) parar(`verificação vermelha: ${falhas.map(c => c.name).join(', ')}. Nada foi publicado.`);
      const runs = [...new Set(preparo.map(f => f.run))];
      if (runs.every(r => gh('run', 'view', r, '--json', 'status', '-q', '.status') === 'completed')) {
        for (const r of runs) { gh('run', 'rerun', r, '--failed'); repetidos.add(r); }
        log(`falha no preparo da máquina do GitHub (${preparo[0].passo}), não no código: repetindo uma vez`);
      } else if (i % 5 === 0) log(`falha no preparo da máquina do GitHub (${preparo[0].passo}); repito quando o resto terminar`);
      await esperar(60_000); continue;
    }
    const faltam = exigidas.filter(e => !v.some(c => c.name === e && c.bucket === 'pass'));
    quietas = v.length && !pendentes.length && !faltam.length ? quietas + 1 : 0;
    if (quietas >= 2) return v;
    if (i % 5 === 0) log(`esperando ${pendentes.length || '?'} verificação(ões)…`);
    await esperar(quietas ? 30_000 : 60_000);
  }
}

async function rodarVigia(arquivo) {
  const antes = new Date(Date.now() - 5_000).toISOString();
  gh('workflow', 'run', arquivo);
  let id = '';
  for (let i = 0; i < 30 && !id; i++) { await esperar(5_000); id = gh('run', 'list', '--workflow', arquivo, '-L', '1', '--created', `>=${antes}`, '--json', 'databaseId', '-q', '.[0].databaseId'); }
  if (!id) return `${arquivo}: não começou`;
  try { gh('run', 'watch', id, '--exit-status'); } catch { /* o resultado vem do log abaixo */ }
  const conclusao = gh('run', 'view', id, '--json', 'conclusion', '-q', '.conclusion');
  const texto = gh('run', 'view', id, '--log');
  const resumo = [...new Set([...texto.matchAll(/\d+ vermelho\(s\) · \d+ amarelo\(s\)|\d+ travado\(s\)/g)].map(m => m[0]))].join(' · ');
  return `${arquivo}: ${conclusao}${resumo ? ' — ' + resumo : ''}`;
}

async function main() {
  const [n, ...flags] = process.argv.slice(2);
  if (!/^\d+$/.test(n || '')) parar('uso: node .github/scripts/publicar-pr.mjs <número do PR> [--ok-rules]');
  const pr = JSON.parse(gh('pr', 'view', n, '--json', 'state,headRefOid,headRefName,title,files'));
  if (pr.state !== 'OPEN') parar(`PR #${n} está ${pr.state}.`);
  const arquivos = pr.files.map(f => f.path);
  if (arquivos.includes('firestore.rules') && !flags.includes('--ok-rules')) parar('o PR muda firestore.rules, que publica no merge: precisa do ok nominal do Chris (--ok-rules).');
  log(`PR #${n} — ${pr.title} (${arquivos.length} arquivo(s))`);
  const verificacoes = await esperarVerificacoes(n);
  const cabeca = gh('pr', 'view', n, '--json', 'headRefOid', '-q', '.headRefOid');
  if (cabeca !== pr.headRefOid) parar('o PR recebeu commit novo durante a espera; rode de novo.');
  gh('pr', 'merge', n, '--squash', '--match-head-commit', cabeca);
  const merge = gh('pr', 'view', n, '--json', 'mergeCommit', '-q', '.mergeCommit.oid');
  log(`merge ${merge.slice(0, 7)}`);
  git('fetch', '-q', 'origin');

  const site = arquivos.filter(servidoNoSite);
  const conferidos = [];
  if (site.length) {
    let estado = '';
    for (let i = 0; i < 60 && !/^completed/.test(estado); i++) { await esperar(20_000); estado = gh('run', 'list', '--commit', merge, '--workflow', 'pages build and deployment', '--json', 'status,conclusion', '-q', '.[0] | .status + " " + .conclusion'); }
    if (estado !== 'completed success') parar(`o Pages não terminou bem (${estado || 'sem notícia'}). O merge está feito; confira antes de seguir.`);
    for (const a of site) {
      let main = ''; try { main = createHash('sha256').update(gitBuf('show', `${merge}:${a}`)).digest('hex'); } catch { conferidos.push(`${a}: removido no PR`); continue; }
      let noAr = '';
      for (let i = 0; i < 6 && noAr !== main; i++) { if (i) await esperar(20_000); const r = await fetch(`${SITE}/${a}?nc=${Date.now()}`, { cache: 'no-store' }); noAr = r.ok ? createHash('sha256').update(Buffer.from(await r.arrayBuffer())).digest('hex') : `HTTP ${r.status}`; }
      conferidos.push(`${a}: ${noAr === main ? 'igual ao main' : `DIFERENTE (main ${main.slice(0, 12)}, no ar ${noAr.slice(0, 12)})`}`);
    }
  }
  const vigias = [await rodarVigia('vigia-operacao.yml'), await rodarVigia('vigia-liberacao.yml')];
  try { if (git('rev-parse', '--abbrev-ref', 'HEAD').trim() === pr.headRefName) git('checkout', '-q', 'main'); if (git('rev-parse', '--abbrev-ref', 'HEAD').trim() === 'main') git('merge', '-q', '--ff-only', 'origin/main'); }
  catch (e) { log(`pasta local não voltou ao main sozinha: ${e.message.split('\n')[0]}`); }

  const diferente = conferidos.some(c => c.includes('DIFERENTE'));
  console.log(`\n=== RESUMO para o Chris ===
PR #${n}: ${pr.title}
Verificações: ${verificacoes.length}/${verificacoes.length} verdes
Merge: ${merge.slice(0, 7)}
No ar: ${site.length ? conferidos.join(' · ') : 'nada do site mudou (só repositório)'}
Vigias: ${vigias.join(' | ')}
${arquivos.some(a => a.startsWith('functions-get/')) ? 'ATENÇÃO: muda functions-get/ — o servidor só muda com o deploy, com ok do Chris.\n' : ''}${diferente ? 'ATENÇÃO: arquivo no ar diferente do main (cache ou Pages atrasado) — conferir de novo.' : 'Tudo conferido.'}`);
  if (diferente) process.exitCode = 1;
}

if (process.argv[1]?.endsWith('publicar-pr.mjs')) main().catch(e => parar(e.message));
