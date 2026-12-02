// J147 — CP285 (01/12/2026, ok do Chris "Sim, pode publicar"). A rotina de 30 min rodava em São Paulo com o banco nos EUA: ~2.000 idas ao
// banco em série, 7–9 min por volta (metade estourava 540 s) e ~60% do custo. Agora o agendamento só pede a volta (sistema/tick_cp285_pedido)
// e a função tickOperacionalGetCp285 (us-central1, perto do banco) roda a rodada completa.
// Esperado (emulador):
//  1. Gravar o pedido dispara a volta inteira (recepção, acompanhamento, central) na função nova, que registra "CP285 volta".
//  2. Regravar o mesmo pedido (mesmo `em`) não roda de novo.
//  3. O código mantém a rede de segurança: sem volta concluída há 75 min, o agendamento roda a volta ele mesmo.
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ } from '../lib/emulador.mjs';
export const id = 'J147';
export const nome = 'Rotina de 30 min roda perto do banco (pedido → função nova), sem repetir e com rede de segurança';
const LOG = path.join(RAIZ, 'ensaio/.runtime/emulator.log');
const voltas = () => (fs.readFileSync(LOG, 'utf8').match(/CP285 volta/g) || []).length;
const esperar = async (fn, ms = 90000) => { const f = Date.now() + ms; let r; while (Date.now() < f) { r = await fn(); if (r) return r; await new Promise(x => setTimeout(x, 1000)); } return r; };

export async function executar({ amb, seed, registrar }) {
  const t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  try {
    await amb.aguardarFunctionsOciosas?.();
    const antes = voltas(), em = new Date().toISOString();
    await seed.set('sistema', 'tick_cp285_pedido', { em });
    const depois = await esperar(() => voltas() > antes ? voltas() : 0);
    const linha = (fs.readFileSync(LOG, 'utf8').match(/CP285 volta[^\n]*/g) || []).pop() || '';
    fim('1 O pedido dispara a volta completa na função perto do banco', depois === antes + 1 && /processadas/.test(linha), `voltas ${antes} → ${depois || antes} · ${linha.slice(0, 160) || 'sem registro'}`);
    await amb.aguardarFunctionsOciosas?.();
    await seed.set('sistema', 'tick_cp285_pedido', { em });
    await new Promise(x => setTimeout(x, 8000)); await amb.aguardarFunctionsOciosas?.();
    fim('2 O mesmo pedido gravado de novo não roda outra volta', voltas() === antes + 1, `voltas depois de regravar: ${voltas()}`);
    const idx = fs.readFileSync(path.join(RAIZ, 'functions-get/index.mjs'), 'utf8');
    const ag = (idx.match(/export const acompanhamentoOperacionalGetI165=onSchedule\([^\n]*/) || [''])[0];
    fim('3 O agendamento só pede a volta e tem rede de segurança de 75 min', /PEDIDO_TICK_CP285/.test(ag) && /SEM_NOTICIA_CP285/.test(ag) && /return rodarTickI165\(\)/.test(ag) && /region:'us-central1'/.test(idx),
      ag ? 'pede a volta; sem notícia há 75 min roda aqui' : 'agendamento não encontrado');
  } catch (e) { fim('Rotina perto do banco', false, String(e).replace(/\s+/g, ' ').slice(0, 260)); }
}
