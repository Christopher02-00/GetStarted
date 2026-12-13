// CP313 — Regra nº 1 (Chris, 12/12/2026): todo PR de código traz a ficha com o bloco "Regra nº 1" preenchido e o catálogo de erros
// atualizado, e o catálogo só cita botão que existe no site. Uso: node .github/scripts/regra-principal.mjs [--base <commit>] | --autoteste
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const CATALOGO = '.claude/docs/CATALOGO_DE_ERROS.md';
const ITENS = ['Catálogo', 'Ponta a ponta', 'Todos os clientes', 'Não volta', 'Saída pelo site'];
// só documento não é código; o resto (site, servidor, regras, testes, rotinas do GitHub) é
const soDocumento = a => a.startsWith('.claude/') || a.startsWith('fichas/') || a.endsWith('.md');

export function conferir({ arquivos, ler, site }) {
  const erros = [];
  for (const [, botao] of (ler(CATALOGO) || '').matchAll(/«([^»]+)»/g)) if (botao !== 'aspas angulares' && !site.includes(botao)) erros.push(`O catálogo cita o botão «${botao}», que não existe no site.`);
  if (!arquivos.some(a => !soDocumento(a))) return erros;
  if (!arquivos.includes(CATALOGO)) erros.push(`Falta atualizar ${CATALOGO}: todo pedido registra o erro corrigido, visto ou previsto.`);
  const fichas = arquivos.filter(a => a.startsWith('fichas/') && a.endsWith('.md'));
  const faltas = fichas.map(f => {
    const bloco = (ler(f) || '').split(/^## Regra nº 1.*$/m)[1]?.split(/^## /m)[0];
    if (bloco === undefined) return { f, falta: ['o bloco "## Regra nº 1"'] };
    return { f, falta: ITENS.filter(i => !new RegExp(`^- (?:\\*\\*)?${i}(?:\\*\\*)?:(?:\\*\\*)? *\\S.{14,}`, 'm').test(bloco)) };
  });
  if (!fichas.length) erros.push('Falta a ficha do pedido em fichas/.');
  else if (!faltas.some(x => !x.falta.length)) for (const x of faltas) erros.push(`${x.f}: falta preencher ${x.falta.join(', ')}.`);
  return erros;
}

function autoteste() {
  const bloco = '# X\n## Regra nº 1\n' + ITENS.map(i => `- ${i}: conferido em todas as telas`).join('\n') + '\n## Fim\n';
  const caso = (nome, esperado, arquivos, textos, site = 'Salvar') => {
    const e = conferir({ arquivos, ler: a => textos[a] ?? '', site });
    const ok = esperado ? e.some(x => x.includes(esperado)) : !e.length;
    console.log(`${ok ? '✅' : '❌'} ${nome}${ok ? '' : ' → ' + JSON.stringify(e)}`); if (!ok) process.exitCode = 1;
  };
  const F = 'fichas/a.md', C = CATALOGO;
  caso('só documento passa', '', ['AGENTS.md'], {});
  caso('código com ficha e catálogo passa', '', ['escritorio.html', F, C], { [F]: bloco });
  caso('código sem catálogo é barrado', 'Falta atualizar', ['escritorio.html', F], { [F]: bloco });
  caso('código sem ficha é barrado', 'Falta a ficha', ['ensaio/rodar.mjs', C], {});
  caso('ficha sem o bloco é barrada', 'o bloco', ['a.mjs', F, C], { [F]: '# X' });
  caso('item vazio é barrado', 'Todos os clientes', ['a.mjs', F, C], { [F]: bloco.replace('Todos os clientes: conferido em todas as telas', 'Todos os clientes:') });
  caso('botão inexistente é barrado', 'não existe no site', [C], { [C]: 'use «Botão fantasma»' });
  caso('botão existente passa', '', [C], { [C]: 'use «Salvar»' });
}

const args = process.argv.slice(2);
if (args.includes('--autoteste')) autoteste();
else {
  const base = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'HEAD^1'; // no PR do GitHub, HEAD^1 é o main
  const arquivos = execFileSync('git', ['-c', 'core.quotepath=off', 'diff', '--name-only', base, 'HEAD'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const site = fs.readdirSync('.').filter(a => /\.(html|mjs)$/.test(a)).map(a => fs.readFileSync(a, 'utf8')).join('\n');
  const erros = conferir({ arquivos, ler: a => fs.existsSync(a) ? fs.readFileSync(a, 'utf8') : '', site });
  for (const e of erros) console.log('❌ ' + e);
  console.log(erros.length ? 'REGRA Nº 1 NÃO CUMPRIDA' : `✅ regra nº 1 cumprida (${arquivos.length} arquivos)`);
  if (erros.length) process.exitCode = 1;
}
