// J163 — CP307 (12/12/2026, Chris: "arquivar janeiro/2027 de clientes que saíram"; "1 sim"; arquivamento "Automático").
// Cliente com saída datada (Fedalto 31/12, Juliane 30/12): janeiro/2027 continuava `liberado` no Portal e os pedidos do cliente abertos
// a partir do mês da saída não tinham saída (o editor e o cancelamento CP143 recusam quem saiu da carteira).
// Esperado (volta `executarSaidasCp307`, a mesma do tick):
//  1. O mês DEPOIS da saída fica `arquivado` (arquivadoPor, arquivadoEm, arquivamentoManual, motivo "Saída do cliente em 30/12/2026",
//     marca anterior guardada); o mês da saída fica intacto; os itens não mudam.
//  2. Pedido aberto nos meses depois da saída é encerrado no formato do CP143 nos 4 lugares (demanda, revisão, calendário, aviso);
//     o pedido aberto do mês da saída continua aberto (CP324: saída 28/12 → dezembro ainda é do cliente); o já publicado não muda.
//  3. Repetir não muda nada; o vigia não acusa o cliente que saiu.
//  4. Cliente sem saída não muda; simulação (somenteLer) não grava.
//  5. Com a saída cancelada (reativação), nada muda sozinho e "Reabrir por 30 dias" encontra o mês arquivado com conteúdo.
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { RAIZ, PROJETO } from '../lib/emulador.mjs';
import { mesEnsaio } from '../lib/meses.mjs';
export const id = 'J163';
export const nome = 'Saída do cliente: meses depois da saída arquivados e pedidos abertos encerrados, sem apagar nada';
const SAIU = 'j163-saiu', FICA = 'j163-fica', DEZ = mesEnsaio(), JAN = mesEnsaio(1);

export async function executar({ amb, registrar }) {
  const t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const req = createRequire(path.join(RAIZ, 'functions-get/package.json'));
  process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:' + amb.portas.firestore;
  const { initializeApp, getApps } = req('firebase-admin/app'), { getFirestore } = req('firebase-admin/firestore');
  const app = getApps().find(a => a.name === 'ensaio-j163') || initializeApp({ projectId: PROJETO }, 'ensaio-j163');
  const db = getFirestore(app);
  const cp307 = await import(pathToFileURL(path.join(RAIZ, 'functions-get/saida-cliente-cp307.mjs')).href);
  const { idDemandaAjusteCp112 } = await import(pathToFileURL(path.join(RAIZ, 'functions-get/ajustes-calendarios-cp112.mjs')).href);
  const vigia = await import(pathToFileURL(path.join(RAIZ, '.github/scripts/vigia-liberacao.mjs')).href);

  const op = n => 'cal_ajuste_v113_' + String(n).repeat(48).slice(0, 48);
  const ABERTO = op('a'), PUBLICADO = op('b'), JANP = op('c');
  const item = (n, mes) => ({ itemId: 'calitem_j163_' + n, name: 'Conteúdo ' + n + ' J163', desc: 'Roteiro ' + n + ' preservado', mes, day: 5 + n });
  const marca = mes => ({ status: 'liberado', mes, por: 'Amanda', em: '2026-11-20T12:00:00.000Z', retratoLiberadoV115: { items: [], ajustesAprovadosCp112: {} } });
  const pedido = (o, mes, itemId) => ({ operationId: o, calendarId: SAIU, competencia: mes, itemId, texto: 'Pedido J163', criadoEm: '2026-11-25T12:00:00.000Z' });
  const demanda = (o, mes, itemId, status) => ({ cliente: SAIU, competencia: mes, operationId: o, itemId, status, destinatario: 'Chris', origemAviso: 'avisos_do_cliente' });

  try {
    const calSaiu = { client: 'J163 Saiu', items: [item(1, DEZ), item(2, DEZ), item(3, JAN)], aprovacaoMeses: { [DEZ]: marca(DEZ), [JAN]: marca(JAN) },
      pedidosAjusteClienteI71: { [ABERTO]: pedido(ABERTO, DEZ, 'calitem_j163_1'), [PUBLICADO]: pedido(PUBLICADO, DEZ, 'calitem_j163_2'), [JANP]: pedido(JANP, JAN, 'calitem_j163_3') } };
    const idPub = idDemandaAjusteCp112(PUBLICADO);
    calSaiu.aprovacaoMeses[DEZ].retratoLiberadoV115.ajustesAprovadosCp112[idPub] = { versao: 1, hashConteudo: 'h-pub', operationId: PUBLICADO };
    const calFica = { client: 'J163 Fica', items: [item(4, JAN)], aprovacaoMeses: { [DEZ]: marca(DEZ), [JAN]: marca(JAN) } };
    const b = db.batch();
    b.set(db.doc('calendarios/' + SAIU), calSaiu); b.set(db.doc('calendarios/' + FICA), calFica);
    b.set(db.doc('clientes_config/' + SAIU), { tipoCliente: 'mensalista', dataSaida: DEZ + '-28' }); b.set(db.doc('clientes_config/' + FICA), { tipoCliente: 'mensalista' });
    for (const [o, mes, it, st] of [[ABERTO, DEZ, 'calitem_j163_1', 'pendente'], [PUBLICADO, DEZ, 'calitem_j163_2', 'aprovada'], [JANP, JAN, 'calitem_j163_3', 'pendente']]) {
      const idd = idDemandaAjusteCp112(o);
      b.set(db.doc('demandas/' + idd), demanda(o, mes, it, st));
      b.set(db.doc('revisoes_ajustes_cp112/' + idd), { schema: 1, ciclo: mes + '__' + SAIU, demandaId: idd, itemId: it, operationId: o, revisao: 1, versao: 1, estado: st === 'aprovada' ? 'aprovado' : 'pendente', hashConteudo: st === 'aprovada' ? 'h-pub' : 'h', historico: [] });
      b.set(db.doc('avisos_do_cliente/' + o), { tipo: 'ajuste_calendario', operationId: o, demandaInternaId: idd, cliente: SAIU, competencia: mes, itemId: it });
    }
    await b.commit();
    const ler = async () => ({ saiu: (await db.doc('calendarios/' + SAIU).get()).data(), fica: (await db.doc('calendarios/' + FICA).get()).data() });
    const doc3 = async o => { const idd = idDemandaAjusteCp112(o); return { d: (await db.doc('demandas/' + idd).get()).data(), s: (await db.doc('revisoes_ajustes_cp112/' + idd).get()).data(), a: (await db.doc('avisos_do_cliente/' + o).get()).data() }; };

    // 4a) simulação não grava
    const antes = await ler(), sim = await cp307.executarSaidasCp307(vigia.somenteLeitura(db), { somenteLer: true }), depoisSim = await ler();
    const simSaiu = sim.clientes.find(c => c.slug === SAIU);
    fim('4a simulação: mostra o plano e não grava', simSaiu?.meses.join() === JAN && simSaiu.pedidos.length === 1 && simSaiu.pedidos[0].competencia === JAN && isDeepStrictEqual(antes, depoisSim) && !sim.clientes.some(c => c.slug === FICA),
      `plano ${JSON.stringify(simSaiu ? { meses: simSaiu.meses, pedidos: simSaiu.pedidos.length } : null)}`);

    // 1) janeiro arquivado, dezembro intacto, itens intactos
    const r1 = await cp307.executarSaidasCp307(db, {}), d1 = await ler(), mj = d1.saiu.aprovacaoMeses[JAN];
    fim('1 mês depois da saída arquivado com as marcas; dezembro e itens intactos',
      mj.status === 'arquivado' && mj.arquivamentoManual === true && !!mj.arquivadoPor && !!mj.arquivadoEm && mj.motivoArquivamento === `Saída do cliente em 28/${DEZ.slice(5)}/${DEZ.slice(0, 4)}` && mj.saidaCp307?.anterior?.status === 'liberado'
      && isDeepStrictEqual(d1.saiu.aprovacaoMeses[DEZ], antes.saiu.aprovacaoMeses[DEZ]) && isDeepStrictEqual(d1.saiu.items, antes.saiu.items),
      `jan ${mj.status} · ${mj.motivoArquivamento} · dez ${d1.saiu.aprovacaoMeses[DEZ].status}`);

    // 2) pedidos abertos encerrados nos 4 lugares; publicado intacto
    const [a, j, p] = await Promise.all([doc3(ABERTO), doc3(JANP), doc3(PUBLICADO)]);
    const ok4 = (x, o) => { const m = d1.saiu.pedidosAjusteClienteI71[o].cancelamentoCp143; return m?.saidaCp307 === true && x.d.status === 'cancelada' && x.s.estado === 'cancelado' && x.a.cancelado === true && isDeepStrictEqual(m, x.d.cancelamentoCp143) && isDeepStrictEqual(m, x.s.cancelamentoCp143) && isDeepStrictEqual(m, x.a.cancelamentoCp143); };
    fim('2 pedido aberto de janeiro encerrado nos 4 lugares; o aberto de dezembro (mês da saída, CP324) e o já publicado não mudam', !d1.saiu.pedidosAjusteClienteI71[ABERTO].cancelamentoCp143 && a.d.status === 'pendente' && a.s.estado === 'pendente' && !a.a.cancelado && ok4(j, JANP) && p.d.status === 'aprovada' && p.s.estado === 'aprovado' && !p.a.cancelado && !d1.saiu.pedidosAjusteClienteI71[PUBLICADO].cancelamentoCp143,
      `aberto ${a.d.status}/${a.s.estado} · jan ${j.d.status}/${j.s.estado} · publicado ${p.d.status}/${p.s.estado}`);

    // 3) idempotente; 4b) quem não saiu não muda
    const r2 = await cp307.executarSaidasCp307(db, {}), d2 = await ler();
    // CP324: o mês da saída (dezembro) ainda é do cliente e o vigia o avalia como mês normal (aqui sem preparação semeada);
    // o que este caso protege é o mês DEPOIS da saída, que não pode acusar nada.
    const linhas = (await vigia.vigiarLiberacoesCp240(db, { agora: new Date() })).filter(l => l.ciclo === JAN + '__' + SAIU);
    fim('3 repetir não muda nada; o vigia não acusa o mês depois da saída', !r2.clientes.some(c => c.slug === SAIU) && isDeepStrictEqual(d1.saiu, d2.saiu) && !linhas.some(l => l.nivel === 'vermelho'),
      `2ª volta: ${JSON.stringify(r2.clientes.filter(c => c.slug.startsWith('j163')))} · vigia ${linhas.map(l => l.nivel + ' ' + l.ciclo + ' ' + JSON.stringify(l).slice(0, 300)).join(' | ') || 'nada'}`);
    fim('4b cliente sem saída não muda', isDeepStrictEqual(antes.fica, d2.fica) && !r1.clientes.some(c => c.slug === FICA), `fica jan ${d2.fica.aprovacaoMeses[JAN].status}`);

    // 5) reativação: saída cancelada → o mês arquivado continua reabrível (tem conteúdo); nenhuma volta nova mexe; vigia sem vermelho
    await db.doc('clientes_config/' + SAIU).set({ statusSaida: 'cancelada' }, { merge: true });
    const r3 = await cp307.executarSaidasCp307(db, {}), d3 = await ler();
    const reabrivel = d3.saiu.aprovacaoMeses[JAN].status === 'arquivado' && d3.saiu.items.some(i => i.mes === JAN);
    fim('5 reativação: nada muda sozinho e o mês segue reabrível ("Reabrir por 30 dias": arquivado e com conteúdo)', reabrivel && !r3.clientes.some(c => c.slug === SAIU),
      `jan ${d3.saiu.aprovacaoMeses[JAN].status}`);
  } catch (e) { fim('fluxo', false, String(e?.stack || e).replace(/\s+/g, ' ').slice(0, 400)); }
  finally {
    for (const c of ['calendarios', 'clientes_config']) for (const s of [SAIU, FICA]) await db.doc(c + '/' + s).delete().catch(() => {});
    for (const o of [ABERTO, PUBLICADO, JANP]) { const idd = idDemandaAjusteCp112(o); for (const r of ['demandas/' + idd, 'revisoes_ajustes_cp112/' + idd, 'avisos_do_cliente/' + o]) await db.doc(r).delete().catch(() => {}); }
  }
}
