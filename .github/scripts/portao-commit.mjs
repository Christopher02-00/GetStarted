// Padrão 2.0 (Chris, 14/12/2026): as regras de commit não dependem de leitura — a máquina confere e barra.
// Roda sozinho em todo commit local (.githooks/pre-commit e commit-msg) e em todo PR (qa-get.yml).
// Uso: node .github/scripts/portao-commit.mjs --staged | --mensagem <arquivo> | --pr <commit-do-pr> <n-commits> | --autoteste
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const PROIBIDOS = [/^TRANSFERENCIA\//i, /(^|\/)CLAUDE\.local\.md$/, /(^|\/)\.env(\.|$)/, /service[-_]?account.*\.json$/i, /(^|\/)sa\.json$/, /(^|\/)memory\//, /exporta(cao|ção)[^/]*\.(json|ndjson|csv)$/i];
const MODELO = /\b(opus|sonnet|haiku|fable)\b|\bclaude[- ](opus|sonnet|haiku|fable|code)\b|co-authored-by:[^\n]*(claude|anthropic)|\bgpt-?\d|\bgemini\b/i;
const CONFLITO = /^(<<<<<<< |>>>>>>> |<<<<<<<$|>>>>>>>$)/m;
const SEGREDO = /-----BEGIN [A-Z ]*PRIVATE KEY-----|"private_key_id"\s*:/;
const CODIGO = a => /\.(mjs|js|html)$/.test(a) && !/^(ensaio|\.qa-get|\.github|node_modules)\//.test(a) && !a.includes('/node_modules/');

// Confere uma mudança. Tudo entra pronto (arquivos, linhas novas, mensagens, leitores) para o autoteste não depender do git.
export function conferir({ arquivos = [], novas = {}, mensagens = [], ler, sintaxe, existeGlobal, htmls = [] }) {
  const erros = [];
  for (const a of arquivos) if (PROIBIDOS.some(r => r.test(a))) erros.push(`${a}: arquivo que nunca entra no repositório (público).`);
  for (const m of mensagens) if (MODELO.test(m)) erros.push(`Mensagem com nome de modelo de IA: "${m.split('\n').find(l => MODELO.test(l)).trim()}".`);
  for (const [a, linhas] of Object.entries(novas)) {
    const texto = linhas.join('\n');
    if (CONFLITO.test(texto)) erros.push(`${a}: marca de conflito do git.`);
    if (SEGREDO.test(texto) && a !== '.github/scripts/portao-commit.mjs') erros.push(`${a}: chave privada ou credencial.`);
    if (CODIGO(a)) for (const [, nome] of texto.matchAll(/\bwindow\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)) if (!existeGlobal(nome)) erros.push(`${a}: window.${nome} novo (proibido criar global novo).`);
  }
  for (const a of arquivos.filter(a => /\.(mjs|js)$/.test(a) && !a.includes('node_modules/'))) { const e = sintaxe(a); if (e) erros.push(`${a}: erro de sintaxe — ${e}`); }
  for (const h of htmls) {
    const texto = ler(h)?.toString(); if (texto == null) continue;
    for (const [, mod, v] of texto.matchAll(/["'(]((?:\.\/)?[\w./-]+\.mjs)\?v=([0-9a-f]{8,64})/g)) {
      const alvo = path.posix.normalize(path.posix.join(path.posix.dirname(h), mod)), conteudo = ler(alvo);
      if (conteudo == null) { erros.push(`${h}: importa ${alvo}, que não existe.`); continue; }
      const sha = createHash('sha256').update(conteudo).digest('hex');
      if (!sha.startsWith(v)) erros.push(`${h}: ${alvo}?v=${v.slice(0, 12)}… não bate com o arquivo (${sha.slice(0, 12)}…). Atualize o ?v=.`);
    }
  }
  const cal = ler('calendario.html'), cals = ler('calendarios.html');
  if (cal != null && cals != null && !cal.equals(cals)) erros.push('calendario.html e calendarios.html precisam ser iguais byte a byte.');
  return erros;
}

// ---------- leitura do git ----------
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const lerDisco = a => { try { return fs.readFileSync(a); } catch { return null; } };
function linhasNovas(diff) {
  const out = {}; let atual = null;
  for (const l of diff.split('\n')) {
    if (l.startsWith('+++ ')) { atual = l.startsWith('+++ b/') ? l.slice(6) : null; if (atual) out[atual] ??= []; }
    else if (atual && l.startsWith('+') && !l.startsWith('+++')) out[atual].push(l.slice(1));
  }
  return out;
}
function sintaxeNode(a) {
  if (!fs.existsSync(a)) return '';
  try { execFileSync(process.execPath, ['--check', a], { stdio: 'pipe' }); return ''; }
  catch (e) { return String(e.stderr || e.message).split('\n').find(l => /Error/.test(l)) || 'falhou'; }
}
const htmlsDoRepo = () => git('ls-files', '*.html').split('\n').filter(h => h && !h.includes('node_modules/'));
const globalNaBase = base => nome => { try { git('grep', '-q', '-F', `window.${nome}`, base, '--', '*.html', '*.mjs', '*.js'); return true; } catch { return false; } };

function relatar(erros, onde) {
  if (!erros.length) { console.log(`✅ portão do commit (${onde}): nada a barrar`); return; }
  console.error(`❌ portão do commit (${onde}) barrou:`); for (const e of erros) console.error('  - ' + e);
  process.exitCode = 1;
}

function autoteste() {
  const caso = (nome, esperado, dados) => {
    const e = conferir({ ler: () => null, sintaxe: () => '', existeGlobal: () => false, ...dados });
    const ok = esperado ? e.some(x => x.includes(esperado)) : !e.length;
    console.log(`${ok ? '✅' : '❌'} ${nome}${ok ? '' : ' → ' + JSON.stringify(e)}`); if (!ok) process.exitCode = 1;
  };
  const buf = s => Buffer.from(s), sha = s => createHash('sha256').update(s).digest('hex');
  caso('mudança limpa passa', '', { arquivos: ['a.mjs'], novas: { 'a.mjs': ['const x = 1;'] }, mensagens: ['fix(CP1): conserta x'] });
  caso('nome de modelo na mensagem é barrado', 'nome de modelo', { mensagens: ['fix: x\n\nCo-Authored-By: Claude X <a@b>'] });
  caso('outro modelo na mensagem é barrado', 'nome de modelo', { mensagens: ['feito com gpt-5'] });
  caso('pasta .claude na mensagem passa', '', { mensagens: ['docs: atualiza .claude/docs/PASSAGEM'] });
  caso('marca de conflito é barrada', 'marca de conflito', { novas: { 'a.md': ['<<<<<<< HEAD', 'x'] } });
  caso('chave privada é barrada', 'credencial', { novas: { 'a.json': ['"private_key_id": "x"'] } });
  caso('pasta TRANSFERENCIA é barrada', 'nunca entra', { arquivos: ['TRANSFERENCIA/x.md'] });
  caso('CLAUDE.local.md é barrado', 'nunca entra', { arquivos: ['CLAUDE.local.md'] });
  caso('window novo é barrado', 'window.fazerTudo', { novas: { 'x.mjs': ['window.fazerTudo = () => 1;'] } });
  caso('window que já existe passa', '', { novas: { 'x.mjs': ['window.renderX = f;'] }, existeGlobal: () => true });
  caso('comparação com window passa', '', { novas: { 'x.mjs': ['if (window.a == 1) {}'] } });
  caso('window em jornada do ensaio passa', '', { novas: { 'ensaio/jornadas/J1.mjs': ['window.x = 1;'] } });
  caso('erro de sintaxe é barrado', 'erro de sintaxe', { arquivos: ['a.mjs'], sintaxe: () => 'SyntaxError: x' });
  const m = buf('export const a = 1;\n');
  caso('?v= certo passa', '', { htmls: ['e.html'], ler: a => ({ 'e.html': buf(`import('./m.mjs?v=${sha(m)}')`), 'm.mjs': m })[a] ?? null });
  caso('?v= velho é barrado', 'Atualize o ?v=', { htmls: ['e.html'], ler: a => ({ 'e.html': buf(`import('./m.mjs?v=${sha('outro')}')`), 'm.mjs': m })[a] ?? null });
  caso('?v= de módulo que sumiu é barrado', 'não existe', { htmls: ['e.html'], ler: a => ({ 'e.html': buf(`import('./m.mjs?v=${sha(m)}')`) })[a] ?? null });
  caso('calendários diferentes são barrados', 'byte a byte', { ler: a => ({ 'calendario.html': buf('a'), 'calendarios.html': buf('b') })[a] ?? null });
  caso('calendários iguais passam', '', { ler: a => ({ 'calendario.html': buf('a'), 'calendarios.html': buf('a') })[a] ?? null });
}

const [modo, a1, a2] = process.argv.slice(2);
if (modo === '--autoteste') autoteste();
else if (modo === '--mensagem') relatar(conferir({ mensagens: [fs.readFileSync(a1, 'utf8').split('\n').filter(l => !l.startsWith('#')).join('\n')], ler: lerDisco, sintaxe: () => '', existeGlobal: () => true }), 'mensagem');
else if (modo === '--staged') {
  const arquivos = git('diff', '--cached', '--name-only', '--diff-filter=ACMR').split('\n').filter(Boolean);
  relatar(conferir({ arquivos, novas: linhasNovas(git('diff', '--cached', '-U0', '--diff-filter=ACMR')), ler: lerDisco, sintaxe: sintaxeNode, existeGlobal: globalNaBase('HEAD'), htmls: htmlsDoRepo() }), 'commit');
} else if (modo === '--pr') {
  // no PR o checkout é o commit de merge: HEAD^1 é o main, HEAD é o resultado; a2 = quantos commits o PR tem
  const arquivos = git('diff', '--name-only', '--diff-filter=ACMR', 'HEAD^1', 'HEAD').split('\n').filter(Boolean);
  const mensagens = a1 ? git('log', '-n', String(Number(a2) || 1), '--format=%B%x00', a1).split('\0').map(s => s.trim()).filter(Boolean) : [];
  relatar(conferir({ arquivos, novas: linhasNovas(git('diff', '-U0', '--diff-filter=ACMR', 'HEAD^1', 'HEAD')), mensagens, ler: lerDisco, sintaxe: sintaxeNode, existeGlobal: globalNaBase('HEAD^1'), htmls: htmlsDoRepo() }), 'PR');
} else { console.error('uso: --staged | --mensagem <arquivo> | --pr <commit> <n> | --autoteste'); process.exitCode = 2; }
