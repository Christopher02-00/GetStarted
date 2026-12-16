/* CP326 (16/12/2026, Amanda; decisão do Chris: "Registro rápido da Cecília"). A demanda "Subir as gravações no Drive" é do servidor:
   - nasce no dia da gravação (sessão `agendado`, aprovada, com filmmaker, data de hoje ou anterior, a partir de INICIO_CP326) para o
     filmmaker principal, prazo no mesmo dia às 23:59. Depois disso fica atrasada pela regra comum de prazo das demandas;
   - fecha sozinha quando a sessão sai de "aberta": enviada (`realizado`), sem gravação (`concluido_sem_gravacao`), cancelada ou excluída
     ("excluir fecha os dependentes"). Se a sessão volta a ficar aberta, a demanda que o sistema fechou reabre ("recuperar reabre");
   - id determinístico por sessão (`cp326_<agendamentoId>`): repetir nunca cria duas. Tudo numa transação que relê a sessão e a demanda.
   Roda na volta de 30 min (rodarTickI165) e, na hora, pela ação `gravacoes_subir_sincronizar_cp326` (a tela chama depois de registrar a
   gravação e depois do envio dos materiais). A regra do estado é a de lib/gs-gravacoes-subir-cp326.mjs, a mesma da tela. */
import { FieldValue } from 'firebase-admin/firestore';
import { exigirI165, horarioBrasiliaI165, instanteI165 } from './lib/gs-contexto-operacional-i165.mjs';
import { identidadeTokenI165 } from './contexto.mjs';
import { INICIO_CP326, PRAZO_HORA_CP326, estadoGravacaoCp326, precisaSubirCp326, responsavelGravacaoCp326, idDemandaSubirCp326, textoDemandaSubirCp326 } from './lib/gs-gravacoes-subir-cp326.mjs';

export const ACOES_GRAVACOES_SUBIR_CP326 = Object.freeze(['gravacoes_subir_sincronizar_cp326']);
const ABERTAS = ['pendente', 'em_andamento', 'refazer', 'andamento', 'concluida_aguardando_aprovacao'];
const ID = /^[A-Za-z0-9_.-]{1,200}$/;
const MOTIVO = { subiu: 'as gravações subiram pelo site', sem_gravacao: 'a sessão foi registrada sem gravação', retirada: 'a gravação foi retirada da agenda', combinada: 'a gravação foi remarcada para outro dia', aguardando_aprovacao: 'a gravação voltou para aprovação' };
const diaAntes = (dia, n) => new Date(Date.parse(dia + 'T12:00:00Z') - n * 864e5).toISOString().slice(0, 10);

/** Acerta a demanda de UMA sessão. Idempotente. Devolve o que fez. */
export async function sincronizarSessaoSubirCp326(db, agendamentoId, { agora = new Date() } = {}) {
  if (!ID.test(String(agendamentoId || ''))) return { acao: 'nada', motivo: 'id inválido' };
  const hoje = horarioBrasiliaI165(agora).slice(0, 10), em = instanteI165(agora);
  const agRef = db.doc('agendamentos/' + agendamentoId), demRef = db.doc('demandas/' + idDemandaSubirCp326(agendamentoId));
  return db.runTransaction(async tx => {
    const [agS, demS] = await Promise.all([tx.get(agRef), tx.get(demRef)]);
    const a = agS.exists ? agS.data() : null, d = demS.exists ? demS.data() : null;
    const precisa = !!a && precisaSubirCp326(a, hoje), aberta = !!d && d.excluido !== true && ABERTAS.includes(d.status);
    const historico = Array.isArray(d?.historico) ? d.historico : [];
    if (precisa && !d) {
      const quem = responsavelGravacaoCp326(a), t = textoDemandaSubirCp326(a);
      tx.create(demRef, { titulo: t.titulo, descricao: t.descricao, destinatario: quem, origem: 'sistema', criadoPor: 'Sistema',
        cliente: String(a.cliente || a.clienteSlug || ''), clienteNome: String(a.clienteNome || a.cliente || ''), prazoData: a.data, prazoHora: PRAZO_HORA_CP326,
        linkAnexo: '', status: 'pendente', provaTexto: '', provaImagemUrl: '', criadoEm: FieldValue.serverTimestamp(), protocoloCriacao: demRef.id,
        gravacaoCp326: { schema: 1, agendamentoId, data: a.data, cliente: String(a.cliente || a.clienteSlug || '') }, gravacaoCp326Aberta: true,
        historico: [{ acao: 'Demanda criada pelo sistema: gravação do dia, subir no Drive pelo site', por: 'Sistema', perfil: 'Sistema', em }] });
      return { acao: 'criada', demandaId: demRef.id, destinatario: quem };
    }
    if (precisa && d && !aberta && d.fechadaCp326) {
      const t = textoDemandaSubirCp326(a);
      tx.update(demRef, { status: 'pendente', gravacaoCp326Aberta: true, titulo: t.titulo, descricao: t.descricao, prazoData: a.data, prazoHora: PRAZO_HORA_CP326,
        destinatario: responsavelGravacaoCp326(a), fechadaCp326: FieldValue.delete(), concluidoPor: FieldValue.delete(), concluidoEm: FieldValue.delete(),
        notaConclusao: FieldValue.delete(), historico: [...historico, { acao: 'Reaberta pelo sistema: a gravação voltou a esperar a subida', por: 'Sistema', perfil: 'Sistema', em, anterior: d.fechadaCp326 }] });
      return { acao: 'reaberta', demandaId: demRef.id };
    }
    if (!precisa && d && aberta && d.gravacaoCp326Aberta === true) {
      const estado = a ? estadoGravacaoCp326(a, hoje).estado : 'retirada';
      if (!MOTIVO[estado]) return { acao: 'nada', motivo: 'sessão ainda não é do dia: ' + estado };
      const nota = 'Fechada pelo sistema: ' + MOTIVO[estado] + '.';
      tx.update(demRef, { status: 'aprovada', concluidoPor: 'Sistema', concluidoEm: agora, notaConclusao: nota, gravacaoCp326Aberta: false,
        fechadaCp326: { schema: 1, motivo: estado, em, statusAnterior: d.status },
        historico: [...historico, { acao: nota, por: 'Sistema', perfil: 'Sistema', em }] });
      return { acao: 'fechada', demandaId: demRef.id, motivo: estado };
    }
    if (d && !aberta && d.gravacaoCp326Aberta === true) { tx.update(demRef, { gravacaoCp326Aberta: false }); return { acao: 'marcada_fechada', demandaId: demRef.id }; }
    return { acao: 'nada' };
  }, { maxAttempts: 3 });
}

/** Volta do servidor: sessões de ontem e de hoje que pedem a subida + demandas ainda abertas (só essas entram na transação). Cada sessão é uma transação; erro de uma não para as outras. */
export async function sincronizarGravacoesSubirCp326(db, { agora = new Date() } = {}) {
  const hoje = horarioBrasiliaI165(agora).slice(0, 10), desde = [INICIO_CP326, diaAntes(hoje, 1)].sort().pop();
  const r = { schema: 1, hoje, desde, criadas: 0, fechadas: 0, reabertas: 0, erros: [] };
  const ids = new Set();
  if (desde <= hoje) {
    const s = await db.collection('agendamentos').where('data', '>=', desde).where('data', '<=', hoje).limit(400).get();
    s.docs.forEach(x => { if (precisaSubirCp326(x.data(), hoje)) ids.add(x.id); });
  }
  const abertas = await db.collection('demandas').where('gravacaoCp326Aberta', '==', true).limit(400).get();
  abertas.docs.forEach(x => { const id = x.data()?.gravacaoCp326?.agendamentoId; if (ID.test(String(id || ''))) ids.add(id); });
  for (const id of ids) {
    try {
      const x = await sincronizarSessaoSubirCp326(db, id, { agora });
      if (x.acao === 'criada') r.criadas++; else if (x.acao === 'fechada') r.fechadas++; else if (x.acao === 'reaberta') r.reabertas++;
    } catch (e) { r.erros.push({ agendamentoId: id, erro: String(e?.message || e).slice(0, 300) }); }
  }
  r.lidas = ids.size;
  return r;
}

/** Ação da tela: acerta na hora a demanda de uma sessão (depois de registrar a gravação ou de enviar os materiais). */
export async function operarGravacoesSubirCp326(db, auth, dados, { agora = new Date() } = {}) {
  const ator = identidadeTokenI165(auth, dados?.papelOperado || undefined, 'cp326');
  exigirI165(['Chris', 'Amanda', 'Cecília', 'Luís', 'Nathan'].includes(ator.papel), 'cp326/papel', 'Esta ação é da gestão e dos filmmakers.');
  const id = String(dados?.agendamentoId || '');
  exigirI165(ID.test(id), 'cp326/entrada', 'Sessão inválida.');
  const r = await sincronizarSessaoSubirCp326(db, id, { agora });
  return { schema: 1, ...r };
}
