/* CP297 (04/12/2026, Chris — enxugar firestore.rules, parte 3 de 7). Quatro fluxos que gravavam `postagens` direto da tela passam a
   gravar pelo servidor, com as MESMAS conferências e os MESMOS campos (escritorio.html):
   - conciliarPostagensClienteVirouEntregaDireta → postagem_conciliar_entrega_direta_cp297 (uma postagem por chamada);
   - conciliarVideosDeTrafegoRetroativo        → postagem_conciliar_trafego_cp297 (uma postagem por chamada);
   - verificarPostagensEsquecidas (confirmação de publicação vencida) → postagem_alerta_publicacao_cp297 (demanda + marca, juntas);
   - marcarPostagemSemAgendamento (caminho antigo) → postagem_sem_agendamento_cp297.
   A tela continua decidindo QUAIS postagens olhar (leitura); o servidor confere de novo dentro da transação antes de gravar. */
import { FieldValue } from 'firebase-admin/firestore';
import { exigirI165 } from './lib/gs-contexto-operacional-i165.mjs';
import { identidadeTokenI165 } from './contexto.mjs';
import { cicloFonteAlertaCanonicoV135 } from './lib/guardas-agendamento-cp101-i165.mjs';

export const ACOES_CONCILIACAO_CP297 = Object.freeze(['postagem_conciliar_entrega_direta_cp297', 'postagem_conciliar_trafego_cp297', 'postagem_alerta_publicacao_cp297', 'postagem_sem_agendamento_cp297']);
const falha = msg => Object.assign(new Error(msg), { code: 'cp297/recusa' });
const s = v => String(v ?? '');
const hojeBR = agora => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora);
const ABERTAS = ['aguardando_legenda', 'aguardando_agendamento'];
const DATA = /^20\d{2}-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/;
export const ehVideoDeTrafegoCp297 = titulo => !!titulo && s(titulo).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes('trafego');
const dataBR = iso => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso)) ? iso.slice(0, 10).split('-').reverse().join('/') : (iso || '');

// Mesma fórmula da tela (idDemandaAlertaCanonicoV135): o id da demanda precisa ser idêntico ao que a tela já criava.
export function idDemandaAlertaCanonicoCp297(tipo, fonteId, ciclo) {
  const prefixo = s(tipo || 'alerta').toLowerCase().replace(/[^a-z0-9_-]+/g, '_').slice(0, 24) || 'alerta';
  const identidade = s(fonteId).replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 120);
  const legado = 'v135_' + prefixo + '_' + (identidade || 'sem_fonte');
  const cicloBruto = s(ciclo);
  if (!cicloBruto) return legado;
  let h1 = 2166136261, h2 = 2246822507;
  for (let i = 0; i < cicloBruto.length; i++) { const c = cicloBruto.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 3266489917); }
  const resumo = ((h1 >>> 0).toString(36) + (h2 >>> 0).toString(36)).slice(0, 14);
  return (legado.slice(0, 140) + '_c_' + cicloBruto.replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 24) + '_' + resumo).slice(0, 180);
}

export async function operarConciliacaoCp297(db, auth, dados, { agora = new Date() } = {}) {
  const acao = s(dados?.acao);
  const ator = identidadeTokenI165(auth, dados?.papelOperado || undefined, 'cp297');
  const postagemId = s(dados?.postagemId).trim();
  exigirI165(/^[A-Za-z0-9_-]{1,200}$/.test(postagemId), 'cp297/entrada', 'Confira a postagem.');
  const postagemRef = db.doc('postagens/' + postagemId);
  const em = agora.toISOString();

  if (acao === 'postagem_conciliar_entrega_direta_cp297') {
    exigirI165(['Amanda', 'Chris'].includes(ator.papel), 'cp297/papel', 'A conciliação roda só para a Amanda ou o Chris.');
    return db.runTransaction(async tx => {
      const ps = await tx.get(postagemRef);
      if (!ps.exists) throw falha('A postagem deixou de existir.');
      const p = ps.data() || {};
      const configRef = db.doc('clientes_config/' + s(p.cliente)), videoRef = p.videoId ? db.doc('videos_producao/' + s(p.videoId)) : null;
      const [cs, vs] = await Promise.all([tx.get(configRef), videoRef ? tx.get(videoRef) : Promise.resolve(null)]);
      if (p.excluido === true || !ABERTAS.includes(s(p.status))) throw falha('A postagem já avançou em outra aba.');
      if (!cs.exists || cs.data().tipoEntrega !== 'entrega_direta') throw falha('A configuração de entrega direta não está mais confirmada.');
      if (videoRef) {
        if (!vs?.exists) throw falha('O vídeo canônico não existe mais.');
        const v = vs.data() || {};
        if (s(v.postagemId) !== postagemId) throw falha('O vínculo vídeo/postagem mudou em outra aba.');
        if (s(v.status) !== 'aprovado' || v.clienteAprovou !== true) throw falha('O vídeo ainda não possui aprovação canônica do cliente.');
        tx.update(videoRef, { status: 'finalizado', clienteAprovou: true, finalizadoEm: em, finalizadoVia: 'entrega_direta (conciliador retroativo)' });
      } else if (p.origemManual !== true) throw falha('A postagem não possui vídeo nem origem manual confirmada.');
      tx.update(postagemRef, {
        status: 'arquivada_sem_postagem', arquivadaPor: 'sistema (conciliador — cliente virou entrega direta)', arquivadaEm: em,
        notaCorrecao: 'Cliente configurado como entrega direta depois dessa postagem já existir — reciclado automaticamente, sem precisar de legenda/agendamento.',
      });
      return { schema: 1, estado: 'gravado' };
    });
  }

  if (acao === 'postagem_conciliar_trafego_cp297') {
    exigirI165(['Amanda', 'Chris'].includes(ator.papel), 'cp297/papel', 'A conciliação roda só para a Amanda ou o Chris.');
    return db.runTransaction(async tx => {
      const ps = await tx.get(postagemRef);
      if (!ps.exists) throw falha('O vídeo ou a postagem canônica deixou de existir.');
      const p = ps.data() || {};
      if (!p.videoId) throw falha('A postagem não possui vídeo canônico.');
      const videoRef = db.doc('videos_producao/' + s(p.videoId)), vs = await tx.get(videoRef);
      if (!vs.exists) throw falha('O vídeo ou a postagem canônica deixou de existir.');
      const v = vs.data() || {};
      if (p.excluido === true || !ABERTAS.includes(s(p.status))) throw falha('A postagem já avançou em outra aba.');
      if (!ehVideoDeTrafegoCp297(p.titulo)) throw falha('O título deixou de identificar um vídeo de tráfego.');
      if (s(v.postagemId) !== postagemId) throw falha('O vínculo vídeo/postagem mudou em outra aba.');
      if (s(v.status) !== 'aprovado' || v.clienteAprovou !== true) throw falha('O vídeo ainda não possui aprovação canônica do cliente.');
      tx.update(videoRef, { status: 'finalizado', clienteAprovou: true, finalizadoEm: em, finalizadoVia: 'video_trafego (conciliador retroativo)' });
      tx.update(postagemRef, {
        status: 'cancelada_video_trafego', arquivadaPor: 'sistema (conciliador — vídeo de tráfego)', arquivadaEm: em,
        notaCorrecao: 'Vídeo de tráfego — a agência não posta, só entrega pro cliente usar como anúncio. Cancelado da fila de legenda/agendamento automaticamente.',
      });
      return { schema: 1, estado: 'gravado', videoId: s(p.videoId) };
    });
  }

  if (acao === 'postagem_alerta_publicacao_cp297') {
    const hoje = hojeBR(agora);
    return db.runTransaction(async tx => {
      const ps = await tx.get(postagemRef);
      if (!ps.exists) return { schema: 1, estado: 'ausente' };
      const p = { ...ps.data(), id: postagemId };
      const st = s(p.status).toLowerCase(), data = s(p.dataAgendada);
      if (p.excluido === true || p.arquivado === true || p.deletedAt || st !== 'agendado' || !DATA.test(data) || !(data < hoje)) return { schema: 1, estado: 'fora_do_prazo' };
      if (p.cliente === 'stokki' && p.publicacaoStokki?.versao === 1) return { schema: 1, estado: 'fora_do_prazo' };
      const ciclo = cicloFonteAlertaCanonicoV135('postagem', p);
      const demandaId = idDemandaAlertaCanonicoCp297('postagem', postagemId, ciclo === 'legado' ? '' : ciclo);
      const demandaRef = db.doc('demandas/' + demandaId);
      if ((await tx.get(demandaRef)).exists) return { schema: 1, estado: 'idempotente', demandaId };
      tx.set(demandaRef, {
        titulo: '📲 Confirmar publicação — ' + (p.clienteNome || '') + ': ' + (p.titulo || ''),
        descricao: `Essa postagem estava agendada pra ${dataBR(data)} às ${p.horaAgendada || '?'} e a data já passou. Confirme pela ação abaixo; ela dá baixa na postagem canônica e fecha a demanda no mesmo fluxo. Se não foi ao ar, reagende na fila de postagens.`,
        origem: 'sistema', clienteNome: p.clienteNome || '', destinatario: 'Cecília',
        postagemId, tipoEspecial: 'confirmacao_publicacao_v135',
        alertaCicloV135: ciclo, dataFonteV135: data, horaFonteV135: p.horaAgendada || '',
        prazoData: hoje, prazoHora: '18:00', status: 'pendente',
        provaTexto: '', provaImagemUrl: '', criadoEm: FieldValue.serverTimestamp(), excluido: false,
      });
      tx.update(postagemRef, { confirmacaoPostagemCriada: ciclo });
      return { schema: 1, estado: 'gravado', demandaId };
    });
  }

  if (acao === 'postagem_sem_agendamento_cp297') {
    exigirI165(['Cecília', 'Chris'].includes(ator.papel), 'cp297/papel', 'Essa decisão é da Cecília; Chris mantém acesso de auditoria.');
    const motivo = s(dados?.motivo).trim().slice(0, 4000);
    return db.runTransaction(async tx => {
      const ps = await tx.get(postagemRef);
      if (!ps.exists || s(ps.data().status) !== 'aguardando_agendamento') throw falha('A postagem mudou de etapa em outra aba.');
      const p = ps.data() || {};
      if (p.excluido === true) throw falha('A postagem foi arquivada em outra aba. Nada foi alterado.');
      if (p.cliente === 'stokki' && p.publicacaoStokki?.versao === 1) throw falha('A Stokki segue a conferência por plataforma. Nada foi alterado.');
      const videoRef = p.videoId ? db.doc('videos_producao/' + s(p.videoId)) : null, vs = videoRef ? await tx.get(videoRef) : null;
      if (videoRef) {
        if (!vs.exists || s(vs.data().postagemId) !== postagemId) throw falha('O vídeo deixou de apontar para esta postagem.');
        const v = vs.data();
        if (v.excluido === true || s(v.status) !== 'aprovado' || v.clienteAprovou !== true) throw falha('O vídeo não está mais ativo e aprovado. Nada foi finalizado.');
      } else if (p.origemManual !== true) throw falha('A origem manual deixou de ser confirmada.');
      tx.update(postagemRef, { status: 'cancelada_manual', canceladaPor: ator.real, canceladaEm: em, notaCorrecao: motivo || '(sem motivo informado)' });
      if (videoRef) tx.update(videoRef, { status: 'finalizado', clienteAprovou: true, finalizadoEm: em, finalizadoVia: 'marcado_manual_sem_agendamento' });
      return { schema: 1, estado: 'gravado', videoId: s(p.videoId) };
    });
  }
  throw falha('Ação desconhecida.');
}
