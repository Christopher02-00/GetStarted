// CP277 (29/11/2026, Chris: "para cada calendário de mês novo eu recebo 2 demandas: a automática 'Preparar calendário — <cliente> · <mês>'
// e a manual da Amanda com o documento … Quero uma demanda só por cliente e mês"). Decisão do Chris: a obrigação do processo continua
// sendo uma só; a mensagem da Amanda entra nela.
// - `calendarios_preparacao_listar_cp277`: meses em preparação (preparação incluída) do mês passado em diante, com a obrigação aberta, se houver.
// - `calendario_aviso_amanda_cp277` (Amanda): se a obrigação do Chris para o cliente e mês já está aberta (automática ou outra da Amanda),
//   o texto e o link entram nela (histórico + `mensagensAmandaCp277`) e nenhuma demanda nova nasce. Se ainda não existe, nasce a demanda
//   da Amanda marcada `calendarioCp277.ciclo`; quando o documento for confirmado, ela vira a obrigação (documento-unico-cp183).
// Idempotente pela `operacao` (mesma tentativa não junta nem cria duas vezes).
import {createHash} from 'node:crypto';
import {FieldValue} from 'firebase-admin/firestore';
import {validarContaEsperadaI165} from './intencao-operacao.mjs';
import {exigirI165,idFisicoI165} from './lib/gs-contexto-operacional-i165.mjs';

export const ACOES_AVISO_CALENDARIO_CP277 = Object.freeze(['calendarios_preparacao_listar_cp277', 'calendario_aviso_amanda_cp277']);
const CICLO = /^(20\d{2}-(0[1-9]|1[0-2]))__([a-z0-9][a-z0-9._-]{0,119})$/;
const e = (ok, msg) => exigirI165(ok, 'cp277', msg);
const aberta = d => d && d.excluido !== true && d.arquivado !== true && ['pendente', 'em_andamento', 'refazer'].includes(d.status);
const sha = v => createHash('sha256').update(JSON.stringify(v)).digest('hex');
const mesAnterior = agora => { const d = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() - 1, 1)); return d.toISOString().slice(0, 7); };

async function obrigacaoAbertaTx(db, tx, ciclo, plan) {
  const id = plan?.documentos?.obrigacaoChrisCp183?.id;
  if (typeof id === 'string' && idFisicoI165(id)) { const s = await tx.get(db.doc('demandas/' + id)); if (s.exists && s.data().destinatario === 'Chris' && aberta(s.data())) return s; }
  const q = await tx.get(db.collection('demandas').where('calendarioCp277.ciclo', '==', ciclo).limit(21));
  return q.docs.find(s => s.data().destinatario === 'Chris' && aberta(s.data())) || null;
}

export async function operarAvisoCalendarioCp277(db, auth, d, {agora = new Date()} = {}) {
  e(ACOES_AVISO_CALENDARIO_CP277.includes(d?.acao), 'Ação desconhecida.');
  const listar = d.acao === 'calendarios_preparacao_listar_cp277';
  const permitidas = ['acao', 'uidEsperado', 'atorRealEsperado', 'papelOperado', 'sessao', ...(listar ? [] : ['ciclo', 'titulo', 'descricao', 'linkAnexo', 'prazoData', 'prazoHora', 'operacao'])];
  e(Object.keys(d).every(k => permitidas.includes(k)), 'O pedido tem campos que esta ação não aceita.');
  const ator = validarContaEsperadaI165(auth, d);
  if (listar) {
    e(['Amanda', 'Chris'].includes(ator.papel), 'A lista de calendários em preparação pertence à gestão.');
    const q = await db.collection('planejamento_social_i155').where('competencia', '>=', mesAnterior(agora)).limit(301).get();
    e(q.size <= 300, 'Há calendários demais em preparação para listar de uma vez.');
    const meses = q.docs.map(s => ({id: s.id, c: s.data()})).filter(x => x.c?.incluido === true && CICLO.test(x.id));
    const ids = [...new Set(meses.map(x => x.c.documentos?.obrigacaoChrisCp183?.id).filter(id => typeof id === 'string' && idFisicoI165(id)))];
    const docs = ids.length ? await db.getAll(...ids.map(id => db.doc('demandas/' + id))) : [];
    const abertas = new Map(docs.filter(s => s.exists && aberta(s.data())).map(s => [s.id, s.data()]));
    return {schema: 1, calendarios: meses.map(({id, c}) => { const ob = c.documentos?.obrigacaoChrisCp183?.id; const dd = abertas.get(ob);
      return {ciclo: id, cliente: String(c.cliente || ''), clienteNome: String(c.clienteNome || c.cliente || ''), competencia: String(c.competencia || ''), obrigacao: dd ? {id: ob, titulo: String(dd.titulo || '')} : null}; })
      .sort((a, b) => a.competencia.localeCompare(b.competencia) || a.clienteNome.localeCompare(b.clienteNome))};
  }
  e(ator.papel === 'Amanda' && ator.real === 'Amanda', 'Esta mensagem pertence à Amanda.');
  const m = CICLO.exec(String(d.ciclo || '')); e(!!m, 'Escolha o cliente e o mês do calendário.');
  const titulo = String(d.titulo || '').trim(), descricao = String(d.descricao || '').trim(), linkAnexo = String(d.linkAnexo || '').trim();
  e(titulo && titulo.length <= 300 && descricao.length <= 8000 && linkAnexo.length <= 2000, 'Preencha o título (até 300 caracteres) e um texto de até 8.000.');
  e(/^20\d{2}-\d{2}-\d{2}$/.test(d.prazoData || '') && /^\d{2}:\d{2}$/.test(d.prazoHora || '19:00'), 'Prazo inválido.');
  e(idFisicoI165(d.operacao) && String(d.operacao).length <= 80, 'Confira a mesma tentativa.');
  const ciclo = d.ciclo, em = agora.toISOString();
  return db.runTransaction(async tx => {
    const ps = await tx.get(db.doc('planejamento_social_i155/' + ciclo)), plan = ps.data();
    e(ps.exists && plan?.incluido === true, 'Este cliente e mês não está em preparação. Crie a demanda sem escolher o calendário.');
    const novoRef = db.doc('demandas/cp277_' + sha([ciclo, d.operacao]).slice(0, 40)), novo = await tx.get(novoRef);
    if (novo.exists) return {schema: 1, estado: 'criada', demandaId: novoRef.id, ciclo, repetida: true};
    const alvo = await obrigacaoAbertaTx(db, tx, ciclo, plan);
    if (alvo) {
      const a = alvo.data(), msgs = Array.isArray(a.mensagensAmandaCp277) ? a.mensagensAmandaCp277 : [];
      if (msgs.some(x => x?.operacao === d.operacao)) return {schema: 1, estado: 'juntada', demandaId: alvo.id, ciclo, titulo: String(a.titulo || ''), repetida: true};
      e(msgs.length < 50 && (!a.historico || Array.isArray(a.historico) && a.historico.length < 1000), 'Esta demanda tem mensagens demais. Fale com o Chris.');
      const msg = {schema: 1, operacao: d.operacao, titulo, descricao, linkAnexo, por: 'Amanda', uid: ator.uid, em};
      tx.update(alvo.ref, {mensagensAmandaCp277: [...msgs, msg], ...(linkAnexo && !a.linkAnexo ? {linkAnexo} : {}),
        historico: [...(a.historico || []), {acao: 'Mensagem da Amanda juntada a esta demanda', por: 'Amanda', perfil: 'Amanda', em, operacao: d.operacao,
          detalhe: titulo + (descricao ? ' — ' + descricao.slice(0, 500) : '') + (linkAnexo ? ' · ' + linkAnexo : '')}]});
      return {schema: 1, estado: 'juntada', demandaId: alvo.id, ciclo, titulo: String(a.titulo || '')};
    }
    tx.create(novoRef, {titulo, descricao, destinatario: 'Chris', origem: 'amanda', criadoPor: 'Amanda', cliente: m[3], clienteNome: String(plan.clienteNome || m[3]),
      prazoData: d.prazoData, prazoHora: d.prazoHora || '19:00', linkAnexo, status: 'pendente', provaTexto: '', provaImagemUrl: '', criadoEm: FieldValue.serverTimestamp(),
      protocoloCriacao: novoRef.id, calendarioCp277: {schema: 1, ciclo, cliente: m[3], competencia: m[1], operacao: d.operacao},
      historico: [{acao: 'Demanda criada pela Amanda para o calendário de ' + String(plan.clienteNome || m[3]) + ' · ' + m[1] + ' (vira a demanda oficial quando o documento for confirmado)', por: 'Amanda', perfil: 'Amanda', em, operacao: d.operacao}]});
    return {schema: 1, estado: 'criada', demandaId: novoRef.id, ciclo};
  });
}
