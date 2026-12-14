// CP307 (12/12/2026, Chris: "arquivar janeiro/2027 de clientes que saíram"; "1 sim" para fechar os pedidos antigos dos ex-clientes;
// arquivamento "Automático"). Cliente com saída datada (clientes_config: dataSaida / saidaProgramadaPara / inativoDesde, a mesma regra
// V127 da carteira canônica) não tem editor nos meses a partir do mês da saída: o servidor recusa por regra, e os pedidos do cliente
// abertos nesses meses ficavam sem saída (o próprio cancelamento CP143 passa pelo editor e também recusa).
// Na volta operacional (tick), para cada cliente com saída datada:
// CP324 (14/12/2026, Chris): a data é o 1º dia fora da operação; o mês que começa antes dela é o último do cliente e fica intacto
// (saída 30/12 → dezembro fica, pedidos de dezembro seguem; saída 01/01 → dezembro é o último). Antes, o mês da saída já saía.
//   1) meses que começam na data da saída ou depois, com marca pública (liberado, ajuste…) → `arquivado`, com arquivadoPor/arquivadoEm/arquivamentoManual,
//      motivo "Saída do cliente em DD/MM/AAAA" e a marca anterior em `saidaCp307.anterior`. Itens e histórico ficam intactos;
//      "Reabrir por 30 dias" (reabrirCalendarioArquivado) continua desfazendo depois de registrada a reativação.
//   2) pedidos do cliente abertos nesses mesmos meses → encerrados no formato do CP143 (mesma `cancelamentoCp143` na demanda, na
//      revisão privada, no pedido do calendário e no aviso do cliente), com `saidaCp307: true`. O calendário do mês da saída não muda.
// Idempotente: a segunda volta não encontra nada. Saída com datas em conflito, ilegível ou cancelada não move nada.
import {idDemandaAjusteCp112} from './ajustes-calendarios-cp112.mjs';
import {carteiraCanonicaI164} from './central/lib/gs-carteira-calendarios-i164.mjs';

export const POR_CP307 = 'Sistema · saída do cliente';
const MES = /^20\d{2}-(0[1-9]|1[0-2])$/;
const FINAIS_DEMANDA = ['cancelada', 'cancelado'];

/** Data da saída (AAAA-MM-DD) na mesma prioridade da carteira (V127), ou '' quando não há data legível e única. */
export function dataSaidaCp307(cfg) {
  if (!cfg || cfg.excluido === true || String(cfg.statusSaida || '').toLowerCase() === 'cancelada' || cfg.__conflitoSaidaCalendarioV127 === true) return '';
  const v = cfg.__saidaCalendarioV127 || cfg.dataSaida || cfg.saidaProgramadaPara || cfg.inativoDesde;
  let s = '';
  if (typeof v === 'string') s = v.trim();
  else if (v && typeof v.toDate === 'function') s = v.toDate().toISOString();
  else if (v instanceof Date) s = v.toISOString();
  else if (v && Number.isFinite(v._seconds ?? v.seconds)) s = new Date((v._seconds ?? v.seconds) * 1000).toISOString();
  return /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])/.test(s) ? s.slice(0, 10) : '';
}
const dataBr = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);

/** O que a saída pede para um calendário (puro). */
export function planejarSaidaCp307(slug, dataSaida, cal) {
  const mesSaida = dataSaida.slice(0, 7), meses = [], pedidos = [];
  for (const [m, marca] of Object.entries(cal?.aprovacaoMeses || {})) if (MES.test(m) && m + '-01' >= dataSaida && marca && marca.status && marca.status !== 'arquivado') meses.push(m);
  const mapa = {...(cal?.pedidosAjusteClienteI71 || {})};
  if (cal?.pedidoAjusteCliente?.operationId) mapa[cal.pedidoAjusteCliente.operationId] ??= cal.pedidoAjusteCliente;
  for (const [k, p] of Object.entries(mapa)) if (p && MES.test(p.competencia || '') && p.competencia + '-01' >= dataSaida && !p.cancelamentoCp143) pedidos.push({chave: k, operationId: p.operationId || k, competencia: p.competencia, itemId: p.itemId || ''});
  return {slug, dataSaida, mesSaida, meses: meses.sort(), pedidos};
}

/** Clientes com saída datada (mesma fusão de clientes_config da carteira canônica). */
export function saidasDatadasCp307(extras, configs, hoje) {
  const {configuracoes} = carteiraCanonicaI164({extras, configs, hoje, competencia: ''});
  return Object.entries(configuracoes || {}).map(([slug, cfg]) => ({slug, dataSaida: dataSaidaCp307(cfg)})).filter(x => x.dataSaida).sort((a, b) => a.slug.localeCompare(b.slug));
}

/** Aplica a saída de um cliente numa transação. Devolve o que mudou ({meses, pedidos}); nada a fazer = listas vazias. */
async function aplicarClienteCp307(db, slug, dataSaida, em, {somenteLer = false} = {}) {
  const calRef = db.doc('calendarios/' + slug);
  return db.runTransaction(async tx => {
    const cs = await tx.get(calRef);
    if (!cs.exists) return {slug, dataSaida, meses: [], pedidos: []};
    const cal = cs.data() || {}, plano = planejarSaidaCp307(slug, dataSaida, cal), motivoMes = 'Saída do cliente em ' + dataBr(dataSaida);
    const lidos = await Promise.all(plano.pedidos.map(async p => {
      const id = idDemandaAjusteCp112(p.operationId), [d, s, a] = await Promise.all([tx.get(db.doc('demandas/' + id)), tx.get(db.doc('revisoes_ajustes_cp112/' + id)), tx.get(db.doc('avisos_do_cliente/' + p.operationId))]);
      return {p, id, d, s, a};
    }));
    const marcaAprov = mes => (cal.aprovacaoMeses?.[mes]?.retratoLiberadoV115?.ajustesAprovadosCp112) || {};
    const fechar = lidos.filter(({p, id, d, s}) => {
      const dd = d.exists ? d.data() : null, ss = s.exists ? s.data() : null;
      if (dd && FINAIS_DEMANDA.includes(dd.status)) return false;
      const pub = marcaAprov(p.competencia)[id];
      if (dd?.status === 'aprovada' && ss && pub && pub.versao === ss.versao && pub.hashConteudo === ss.hashConteudo) return false; // já publicado ao cliente: histórico
      if (dd?.status === 'aprovada' && !ss) return false; // histórico do processo anterior
      return true;
    });
    if (somenteLer || (!plano.meses.length && !fechar.length)) return {slug, dataSaida, meses: plano.meses, pedidos: fechar.map(x => ({competencia: x.p.competencia, operationId: x.p.operationId, demanda: x.d.exists ? x.d.data().status : 'sem demanda'}))};
    const patch = {updatedAt: em}, mapa = {...(cal.pedidosAjusteClienteI71 || {})};
    for (const {p, id, d, s, a} of fechar) {
      const meta = {schema: 1, estado: 'cancelado', ciclo: p.competencia + '__' + slug, demandaId: id, operationId: p.operationId, itemId: p.itemId,
        motivo: motivoMes + ': o pedido foi encerrado sem execução.', por: POR_CP307, atorReal: POR_CP307, uid: '', em, operacao: 'saida_cp307_' + dataSaida, saidaCp307: true};
      if (mapa[p.chave]) mapa[p.chave] = {...mapa[p.chave], cancelamentoCp143: meta};
      if (cal.pedidoAjusteCliente?.operationId === p.operationId) patch.pedidoAjusteCliente = {...cal.pedidoAjusteCliente, cancelamentoCp143: meta};
      if (d.exists) tx.update(d.ref, {status: 'cancelada', cancelamentoCp143: meta});
      if (s.exists) { const ss = s.data(); tx.update(s.ref, {estado: 'cancelado', cancelamentoCp143: meta, historico: [...(Array.isArray(ss.historico) ? ss.historico : []), {acao: 'saida_cp307', em, por: POR_CP307, estadoAnterior: ss.estado || ''}].slice(-499)}); }
      if (a.exists && a.data().cancelado !== true) tx.update(a.ref, {cancelado: true, cancelamentoCp143: meta});
    }
    if (fechar.length) patch.pedidosAjusteClienteI71 = mapa;
    for (const m of plano.meses) {
      const marca = cal.aprovacaoMeses[m];
      patch['aprovacaoMeses.' + m] = {...marca, status: 'arquivado', arquivamentoManual: true, arquivadoPor: POR_CP307, arquivadoEm: em, por: POR_CP307, em, motivoArquivamento: motivoMes,
        saidaCp307: {dataSaida, anterior: {status: marca.status || '', por: marca.por || '', em: marca.em || ''}}};
    }
    tx.update(calRef, patch);
    return {slug, dataSaida, meses: plano.meses, pedidos: fechar.map(x => ({competencia: x.p.competencia, operationId: x.p.operationId}))};
  });
}

/** Volta da saída de clientes (tick). `somenteLer` = simulação, nada é gravado. */
export async function executarSaidasCp307(db, {agora = new Date(), somenteLer = false} = {}) {
  const hoje = new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Sao_Paulo'}).format(agora), em = agora.toISOString();
  const rows = q => q.docs.map(d => ({id: d.id, data: d.data()}));
  const [ex, co] = await Promise.all([db.collection('clientes_extras').get(), db.collection('clientes_config').get()]);
  const resultado = [];
  for (const {slug, dataSaida} of saidasDatadasCp307(rows(ex), rows(co), hoje)) {
    try { const r = await aplicarClienteCp307(db, slug, dataSaida, em, {somenteLer}); if (r.meses.length || r.pedidos.length) resultado.push(r); }
    catch (e) { resultado.push({slug, dataSaida, erro: String(e?.message || e).slice(0, 300), meses: [], pedidos: []}); }
  }
  return {schema: 1, em, somenteLer, clientes: resultado};
}
