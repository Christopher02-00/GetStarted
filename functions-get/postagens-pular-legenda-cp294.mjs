/* CP294 (03/12/2026, Chris — enxugar firestore.rules, parte 1 de 6). "Pular a legenda" (pedir, aprovar, recusar) sai da tela e
   passa a gravar pelo servidor, com as MESMAS conferências e os MESMOS campos da transação que existia na tela (escritorio.html,
   pedirPularLegenda/aprovarPularLegenda/recusarPularLegenda). Quando todos os fluxos de postagens estiverem no servidor, a regra de
   gravação de `postagens` (o que estoura a compilação do Google) fica simples. */
import { FieldValue } from 'firebase-admin/firestore';
import { exigirI165 } from './lib/gs-contexto-operacional-i165.mjs';
import { identidadeTokenI165 } from './contexto.mjs';
import { resolverPostagemCanonicaLegendaV118 } from './lib/guardas-stokki-i165.mjs';

export const ACOES_PULAR_LEGENDA_CP294 = Object.freeze(['postagem_pular_legenda_pedir_cp294', 'postagem_pular_legenda_aprovar_cp294', 'postagem_pular_legenda_recusar_cp294']);
const LEGENDA_PULO = '[Legenda já definida fora do site — combinado com o cliente]';
const NOME_EQUIPE = { Fernanda: 'Júlia' };
const nome = p => NOME_EQUIPE[p] || p;
const hojeBR = agora => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora);
const falha = msg => Object.assign(new Error(msg), { code: 'cp294/recusa' });
const id = v => String(v || '').trim();

export async function operarPularLegendaCp294(db, auth, dados, { agora = new Date() } = {}) {
  const acao = String(dados?.acao || '');
  const ator = identidadeTokenI165(auth, dados?.papelOperado || undefined, 'cp294');
  const postagemId = id(dados?.postagemId);
  exigirI165(/^[A-Za-z0-9_-]{1,200}$/.test(postagemId), 'cp294/entrada', 'Confira a postagem.');
  const postagemRef = db.doc('postagens/' + postagemId);

  if (acao === 'postagem_pular_legenda_pedir_cp294') {
    exigirI165(['Fernanda', 'Chris'].includes(ator.papel), 'cp294/papel', 'O Chris pode pedir esta decisão; a Amanda mantém a aprovação explícita.');
    const demandaId = 'pular_legenda_' + (ator.papel === 'Fernanda' ? postagemId : postagemId.replace(/[^a-zA-Z0-9_-]/g, '_'));
    const demandaRef = db.doc('demandas/' + demandaId);
    return db.runTransaction(async tx => {
      const ps = await tx.get(postagemRef); if (!ps.exists) throw falha('A postagem não existe mais.');
      const videoId = id(ps.data().videoId); if (!videoId) throw falha('Esta postagem não possui vídeo canônico.');
      const [vs, ds] = await Promise.all([tx.get(db.doc('videos_producao/' + videoId)), tx.get(demandaRef)]);
      if (!vs.exists) throw falha('A postagem ou o vídeo mudou antes da confirmação.');
      const postagem = { id: ps.id, ...ps.data() }, video = { id: videoId, ...vs.data() };
      if (video.excluido === true || video.status !== 'aprovado' || video.clienteAprovou !== true) throw falha('O vídeo não está mais aprovado ou foi arquivado.');
      if (id(postagem.videoId) !== videoId || id(video.postagemId) !== postagemId) throw falha('Vídeo e postagem não confirmam a mesma identidade canônica.');
      const r = resolverPostagemCanonicaLegendaV118([postagem], video);
      if (r.estado !== 'confirmado' || id(r.postagem?.id) !== postagemId) throw falha('A postagem canônica não pôde ser confirmada.');
      if (postagem.status !== 'aguardando_legenda' || postagem.excluido === true) throw falha('Esta postagem não está mais aguardando legenda.');
      if (ds.exists) { if (ds.data().status === 'pendente') return { schema: 1, estado: 'idempotente', demandaId }; throw falha('Este pedido já foi decidido e permanece no histórico.'); }
      tx.set(demandaRef, {
        titulo: '🙋 Decisão sua: liberar pular a legenda? — ' + (postagem.clienteNome || '') + ': ' + (postagem.titulo || ''),
        descricao: nome(ator.papel) + ' está pedindo pra pular a etapa de legenda desse conteúdo — provavelmente já tem uma pronta em outro lugar (ex: combinado no WhatsApp do cliente). Confere se é viável e decide. (Isso não é uma tarefa de escrever legenda — é uma aprovação sua.)',
        origem: ator.papel === 'Fernanda' ? 'fernanda' : 'gabrielle', ...(ator.papel === 'Fernanda' ? { criadoPor: 'Fernanda' } : {}), clienteNome: postagem.clienteNome || '', destinatario: 'Amanda',
        tipoEspecial: 'pular_legenda', postagemId, prazoData: hojeBR(agora), prazoHora: '18:00', status: 'pendente', provaTexto: '', provaImagemUrl: '', criadoEm: FieldValue.serverTimestamp(),
      });
      tx.update(postagemRef, { pedidoPularLegendaEm: agora.toISOString() });
      return { schema: 1, estado: 'gravado', demandaId };
    });
  }

  exigirI165(['Amanda', 'Chris'].includes(ator.papel), 'cp294/papel', 'Somente Amanda pode decidir este pedido; Chris mantém a contingência administrativa.');
  const demandaId = id(dados?.demandaId);
  exigirI165(/^[A-Za-z0-9_-]{1,240}$/.test(demandaId), 'cp294/entrada', 'Confira a solicitação.');
  const demandaRef = db.doc('demandas/' + demandaId);

  if (acao === 'postagem_pular_legenda_aprovar_cp294') {
    return db.runTransaction(async tx => {
      const [ps, ds] = await Promise.all([tx.get(postagemRef), tx.get(demandaRef)]);
      if (!ps.exists) throw falha('A postagem não existe mais. Nada foi aprovado.');
      const videoId = id(ps.data().videoId); if (!videoId) throw falha('A postagem não possui vídeo canônico. A decisão foi bloqueada.');
      const vs = await tx.get(db.doc('videos_producao/' + videoId));
      if (!ds.exists || !vs.exists) throw falha('O estado mudou antes da confirmação. Nada foi aprovado.');
      const postagem = { id: ps.id, ...ps.data() }, demanda = ds.data() || {}, video = { id: videoId, ...vs.data() };
      if (video.excluido === true || video.status !== 'aprovado' || video.clienteAprovou !== true) throw falha('O vídeo não está mais aprovado ou foi arquivado.');
      if (id(postagem.videoId) !== videoId || id(demanda.postagemId) !== postagemId || demanda.tipoEspecial !== 'pular_legenda') throw falha('Demanda, vídeo e postagem não confirmam a mesma identidade.');
      if (id(video.postagemId) !== postagemId) throw falha('O vídeo aponta para outra postagem canônica.');
      const r = resolverPostagemCanonicaLegendaV118([postagem], video);
      if (r.estado !== 'confirmado' || id(r.postagem?.id) !== postagemId) throw falha('A postagem canônica não pôde ser confirmada.');
      if (demanda.status === 'aprovada' && postagem.status === 'aguardando_agendamento' && postagem.legenda === LEGENDA_PULO) return { schema: 1, estado: 'idempotente' };
      if (demanda.status !== 'pendente' || postagem.status !== 'aguardando_legenda' || postagem.excluido === true) throw falha('A solicitação ou a postagem mudou de etapa. Nada foi regredido.');
      tx.update(postagemRef, { status: 'aguardando_agendamento', legenda: LEGENDA_PULO, legendaPor: 'sistema (pulado por decisão da Amanda)', legendaEm: agora.toISOString(), legendaOrigem: 'pulo_aprovado_amanda_v118', pedidoPularLegendaEm: '' });
      tx.update(demandaRef, { status: 'aprovada', concluidoPor: ator.real, concluidoEm: FieldValue.serverTimestamp(), notaConclusao: 'Aprovado pular a legenda.' });
      return { schema: 1, estado: 'gravado' };
    });
  }

  if (acao === 'postagem_pular_legenda_recusar_cp294') {
    return db.runTransaction(async tx => {
      const [ps, ds] = await Promise.all([tx.get(postagemRef), tx.get(demandaRef)]);
      if (!ps.exists || !ds.exists) throw falha('A solicitação não existe mais.');
      const demanda = ds.data() || {};
      if (id(demanda.postagemId) !== postagemId || demanda.tipoEspecial !== 'pular_legenda') throw falha('A solicitação aponta para outra postagem.');
      if (demanda.status === 'aprovada' && String(demanda.notaConclusao || '').startsWith('Recusado')) return { schema: 1, estado: 'idempotente' };
      if (demanda.status !== 'pendente') throw falha('A solicitação já foi decidida em outra aba.');
      if (ps.data().excluido === true || ps.data().status !== 'aguardando_legenda') throw falha('A postagem não está mais ativa na fila de legendas.');
      tx.update(postagemRef, { pedidoPularLegendaEm: '' });
      tx.update(demandaRef, { status: 'aprovada', concluidoPor: ator.real, concluidoEm: FieldValue.serverTimestamp(), notaConclusao: 'Recusado — precisa escrever legenda normalmente.' });
      return { schema: 1, estado: 'gravado' };
    });
  }
  throw falha('Ação desconhecida.');
}
