// Publica firestore.rules no Firebase pela API de Rules (sem firebase-tools):
// cria um ruleset com a fonte e aponta a release `cloud.firestore` para ele. Só exige o papel Firebase Rules Admin.
// Uso (GitHub Actions): GOOGLE_APPLICATION_CREDENTIALS=sa.json node .github/scripts/publicar-rules.mjs get-started-4956d firestore.rules
import fs from 'node:fs';
import crypto from 'node:crypto';
import { GoogleAuth } from 'google-auth-library';
const [projeto, arquivo] = process.argv.slice(2);
if (!projeto || !arquivo) { console.error('uso: publicar-rules.mjs <projeto> <firestore.rules>'); process.exit(2); }
const fonte = fs.readFileSync(arquivo, 'utf8');
const sha = crypto.createHash('sha256').update(fonte).digest('hex');
const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/firebase'] });
const client = await auth.getClient();
const base = `https://firebaserules.googleapis.com/v1/projects/${projeto}`;
/* CP295 (03/12/2026): o arquivo (~121 KB) fica no limite do prazo de compilação do Google e o serviço devolve 503 em boa parte das
   tentativas (medido: passa ~1 em cada 3). Em vez de desistir em 45 min, insiste até PRAZO_MS (padrão 4 h 30) com espera de 30 s a
   3 min; o token é renovado a cada tentativa. Erro que não é transitório (ex.: 400 de compilação) para na hora. */
const PRAZO_MS = Number(process.env.PRAZO_MS || 4.5 * 3600 * 1000), inicio = Date.now();
async function chamada(metodo, caminho, corpo) {
  let ultimo, tentativa = 0;
  while (true) {
    tentativa++;
    const token = (await client.getAccessToken()).token;
    const r = await fetch(base + caminho, { method: metodo, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined });
    const txt = await r.text();
    if (r.ok) { if (tentativa > 1) console.log(`${metodo} ${caminho}: ok na tentativa ${tentativa}`); return txt ? JSON.parse(txt) : {}; }
    ultimo = `${metodo} ${caminho} → ${r.status} ${txt.replace(/\s+/g, ' ').slice(0, 400)}`;
    if (![500, 502, 503, 504, 429].includes(r.status)) break;
    const espera = Math.min(30 + tentativa * 15, 180);
    if (Date.now() - inicio + espera * 1000 > PRAZO_MS) break;
    console.log(`tentativa ${tentativa} falhou (${r.status}); aguardando ${espera}s…`); await new Promise(res => setTimeout(res, espera * 1000));
  }
  throw new Error(ultimo);
}
// 1. (CP295) sem o `:test` separado: criar o ruleset já compila e devolve 400 se houver erro, e o CI valida as rules no emulador.
//    Uma porta a menos no Google que pode dar 503.
// 2. ruleset novo
const ruleset = await chamada('POST', '/rulesets', { source: { files: [{ name: 'firestore.rules', content: fonte }] } });
console.log('ruleset criado:', ruleset.name);
// 3. release cloud.firestore aponta para o ruleset
const release = await chamada('PATCH', '/releases/cloud.firestore', { release: { name: `projects/${projeto}/releases/cloud.firestore`, rulesetName: ruleset.name }, updateMask: 'rulesetName' });
console.log('release atualizada:', release.name, '→', release.rulesetName, 'em', release.updateTime);
// 4. confere
const atual = await chamada('GET', '/releases/cloud.firestore');
if (atual.rulesetName !== ruleset.name) { console.error('A release não aponta para o ruleset novo:', atual.rulesetName); process.exit(1); }
console.log(`OK · firestore.rules ${fonte.length} bytes · sha256 ${sha} · ativo em produção`);
