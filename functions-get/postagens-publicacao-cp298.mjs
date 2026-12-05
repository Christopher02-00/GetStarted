/* CP298 (05/12/2026, Chris — enxugar firestore.rules, parte 4 de 7). Dois fluxos que gravavam `postagens` direto da tela passam a
   gravar pelo servidor, com as MESMAS conferências e os MESMOS campos (escritorio.html):
   - liberarVideoForaCalendarioV138      → postagem_fora_calendario_cp298 (Amanda declara conteúdo fora do calendário);
   - resolverConfirmacaoPublicacaoR5      → postagem_confirmacao_publicacao_cp298 (caminho usado quando a programação nova está
     desligada: confirmar, regularizar, arquivar ou devolver a confirmação de publicação).
   As funções puras usadas aqui são as cópias do servidor, idênticas às da tela (conferido texto a texto). */
import { FieldValue } from 'firebase-admin/firestore';
import { exigirI165 } from './lib/gs-contexto-operacional-i165.mjs';
import { identidadeTokenI165 } from './contexto.mjs';
import { fonteFisicaClienteR4, familiaZeissR4 } from './lib/guardas-stokki-i165.mjs';
import { confirmarIdentidadeCalendarioVideoPostagemV118, prepararItemCalendarioConfirmacaoR5, cicloFonteAlertaCanonicoV135, marcadorTemporalAlertaV135 } from './lib/guardas-agendamento-cp101-i165.mjs';
import GetEmpresasOtavioI144 from './lib/empresas-cp101-i165.mjs';

export const ACOES_PUBLICACAO_CP298 = Object.freeze(['postagem_fora_calendario_cp298', 'postagem_confirmacao_publicacao_cp298']);
const falha = (msg, code = 'cp298/recusa') => Object.assign(new Error(msg), { code });
const s = v => String(v ?? '');
const hojeBR = agora => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora);
const ID = /^[A-Za-z0-9_-]{1,200}$/;

function exigirClienteOperacionalR4(id, dados) {
  const fisico = familiaZeissR4(id) ? s(id).trim().toLowerCase() : s(id);
  if (!fonteFisicaClienteR4(fisico, dados)) throw falha('Este registro pertence a um cadastro histórico ou tem identidade divergente. A cliente ativa é Zeiss. Nenhum dado foi transferido; confira o vínculo exato antes de continuar.');
  return fisico;
}
const aliasHistoricoZeissR4 = v => familiaZeissR4(v) && s(v).trim().toLowerCase() !== 'zeiss';
const ehTrabalhoExternoVideo = v => !!v && (v.trabalhoExterno === true || v.vinculoCliente === 'externo_pontual' || s(v.cliente).startsWith('externo--'));
const ehVideoDeTrafego = t => !!t && s(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes('trafego');
const ehClienteSoEdicao = slug => ['rodrigo', 'cliente-rodrigo'].includes(s(slug).trim());
const ehDemandaConfirmacaoPostagemV135 = d => !!s(d?.postagemId).trim() && (d.tipoEspecial === 'confirmacao_publicacao_v135' || s(d.titulo).startsWith('📲 Confirmar publicação'));
const postagemEhDeclaracaoSemPauta = p => ['declarado_em_campo', 'declarado_legado'].includes(s(p?.vinculoSessao)) && !s(p?.calendarItemId) && !Number.isInteger(p?.calendarItemIdx);
export function identidadePostagemR5Cp298(post) {
  if (!post) return 'fonte_ausente';
  return JSON.stringify(['videoId', 'cliente', 'calendarClienteSlug', 'calendarItemId', 'calendarCompetencia', 'calendarItemIdx', 'origemManual', 'vinculoSessao', 'dataAgendada', 'horaAgendada', 'agendadoEm', 'reagendadoEm', 'confirmacaoPostagemCriada']
    .map(k => ['agendadoEm', 'reagendadoEm'].includes(k) ? marcadorTemporalAlertaV135(post[k]) : post[k] ?? null));
}
export function clientePermiteReagendarR5Cp298(config, hoje, slug = '') {
  if (!config || !(config.ativo === true || config.clienteInativo === false)) return false;
  if (['zeens', 'otica-visao-araucaria'].includes(slug.toLowerCase())) return false;
  if (config.clienteInativo === true || config.ativo === false || config.excluido === true || config.arquivado === true || config.arquivadoEm || config.unificadoEm || config.unificadoPara ||
    config.semConteudoRecorrente === true || config.tipoEntrega === 'entrega_direta' || ['inativo', 'encerrado', 'arquivado', 'cancelado'].includes(s(config.status || config.statusGerencia))) return false;
  if (config.slug && s(config.slug) !== slug) return false;
  const datas = ['dataSaida', 'saidaProgramadaPara', 'inativoDesde', 'ativoAte'].filter(k => config[k]);
  for (const k of datas) {
    const valor = s(config[k]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor) || !Number.isFinite(Date.parse(valor + 'T12:00:00Z')) || new Date(valor + 'T12:00:00Z').toISOString().slice(0, 10) !== valor || valor <= hoje) return false;
  }
  if (config.saidaAtivaId && !datas.length) return false;
  if (config.statusSaida && !['cancelada', 'programada'].includes(s(config.statusSaida))) return false;
  if (config.statusSaida === 'programada' && !datas.length) return false;
  return true;
}
export function classificarLiberacaoForaCalendarioCp298(v, postagens, fonteCalendario = { estado: 'nao_aplicavel' }) {
  const videoId = s(v.id || v.videoId).trim();
  const vinculadas = postagens.filter(p => p && s(p.videoId).trim() === videoId);
  const postagemId = s(v.postagemId).trim();
  if (v.foraCalendarioConfirmadoV138 === true && s(v.status) === 'aprovado' && v.clienteAprovou === true && postagemId &&
    vinculadas.some(p => s(p.id) === postagemId && p.origemForaCalendario === true && p.excluido !== true)) return { estado: 'ja_confirmado', postagemId };
  if (!videoId || v.excluido === true) return { estado: 'video_invalido' };
  if (s(v.status) !== 'aguardando_cliente' || v.clienteAprovou === true) return { estado: 'etapa_incompativel' };
  if (!s(v.cliente).trim()) return { estado: 'cliente_ausente' };
  if (postagemId) return { estado: 'ponteiro_existente' };
  if (vinculadas.length) return { estado: 'postagem_existente' };
  const itemId = s(v.calendarItemId).trim(), competencia = s(v.calendarCompetencia).trim();
  if (!itemId && !competencia) return { estado: 'fluxo_legado_existente' };
  if (itemId) {
    if (fonteCalendario.estado === 'confirmado') {
      const c = (Array.isArray(fonteCalendario.dados?.items) ? fonteCalendario.dados.items : []).filter(i => i && i.excluido !== true && s(i.itemId).trim() === itemId);
      if (c.length > 1) return { estado: 'identidade_ambigua' };
      if (c.length === 1) return { estado: 'item_calendario_existente' };
    } else if (!['ausente', 'nao_aplicavel'].includes(s(fonteCalendario.estado))) return { estado: 'calendario_indisponivel' };
  }
  return { estado: 'elegivel' };
}
const MENSAGENS_V138 = {
  video_invalido: 'O vídeo foi arquivado ou não é mais válido.', etapa_incompativel: 'O vídeo avançou em outra aba e não será sobrescrito.',
  cliente_ausente: 'O cliente do vídeo não foi confirmado.', ponteiro_existente: 'O vídeo já aponta para uma postagem anterior; ela precisa ser conferida antes de criar outra.',
  postagem_existente: 'Já existe postagem ligada a este vídeo; nenhuma cópia foi criada.', fluxo_legado_existente: 'Este vídeo já é um legado limpo e deve seguir pelo fluxo normal.',
  calendario_indisponivel: 'O calendário não pôde ser confirmado; nada foi alterado.', identidade_ambigua: 'O item aparece mais de uma vez no calendário; a exceção foi bloqueada.',
  item_calendario_existente: 'Este vídeo ainda possui um item canônico no calendário. Corrija o vínculo em vez de retirá-lo da pauta.',
};

async function amandaAusenteHoje(db, agora) {
  const hoje = hojeBR(agora), aus = await db.collection('ausencias').where('funcionario', '==', 'Amanda').get();
  return aus.docs.some(d => { const a = d.data(); return a.excluido !== true && s(a.dataInicio) <= hoje && s(a.dataFim) >= hoje; });
}

export async function operarPublicacaoCp298(db, auth, dados, { agora = new Date() } = {}) {
  const acao = s(dados?.acao);
  const ator = identidadeTokenI165(auth, dados?.papelOperado || undefined, 'cp298');

  if (acao === 'postagem_fora_calendario_cp298') {
    const pode = ['Amanda', 'Chris'].includes(ator.papel) && ['Amanda', 'Chris'].includes(ator.real) && (ator.papel === 'Amanda' || await amandaAusenteHoje(db, agora));
    exigirI165(pode, 'gs/papel-fora-calendario-negado', 'Somente Amanda pode declarar conteúdo fora do calendário; Chris atua apenas na contingência já prevista.');
    const id = s(dados?.videoId).trim();
    exigirI165(ID.test(id), 'cp298/entrada', 'O vídeo não foi identificado.');
    const videoRef = db.doc('videos_producao/' + id), postagemRef = db.doc('postagens/video_' + id.replace(/[^a-zA-Z0-9_-]/g, '_'));
    return db.runTransaction(async tx => {
      const vs = await tx.get(videoRef);
      if (!vs.exists) throw falha('O vídeo deixou de existir.');
      const atual = { ...vs.data(), id };
      exigirClienteOperacionalR4(atual.cliente, atual);
      const cliente = s(atual.cliente).trim();
      if (!cliente) throw falha('O vídeo não informa o cliente canônico.');
      const q = await tx.get(db.collection('postagens').where('videoId', '==', id));
      const refs = new Map([[postagemRef.id, postagemRef]]);
      q.docs.forEach(d => refs.set(d.id, d.ref));
      const anterior = s(atual.postagemId).trim(); if (anterior && ID.test(anterior)) refs.set(anterior, db.doc('postagens/' + anterior));
      const [cs, ...pss] = await Promise.all([tx.get(db.doc('clientes_config/' + cliente)), ...[...refs.values()].map(r => tx.get(r))]);
      const registros = pss.filter(x => x.exists).map(x => ({ ...x.data(), id: x.id }));
      const det = registros.find(p => p.id === postagemRef.id);
      if (det && s(det.videoId) !== id) throw falha('O ID determinístico da postagem já pertence a outro vídeo.');
      const itemId = s(atual.calendarItemId).trim(), slug = s(atual.calendarClienteSlug || atual.cliente).trim();
      let fonte = { estado: 'nao_aplicavel' };
      if (itemId) {
        if (!slug) throw falha('O cliente do possível calendário não pôde ser confirmado.');
        const cal = await tx.get(db.doc('calendarios/' + slug));
        fonte = cal.exists ? { estado: 'confirmado', dados: cal.data() || {} } : { estado: 'ausente' };
      }
      const c = classificarLiberacaoForaCalendarioCp298(atual, registros, fonte);
      if (c.estado === 'ja_confirmado') return { schema: 1, jaConfirmado: true, postagemId: c.postagemId };
      if (ehTrabalhoExternoVideo(atual) || ehVideoDeTrafego(atual.titulo) || ehClienteSoEdicao(cliente) || (cs.exists && cs.data().tipoEntrega === 'entrega_direta'))
        throw falha('Este vídeo pertence a um fluxo de entrega direta; recarregue e use a finalização normal.');
      if (c.estado !== 'elegivel') throw falha(MENSAGENS_V138[c.estado] || 'O conteúdo não pode ser declarado fora do calendário neste estado.', 'gs/fora-calendario-' + c.estado);
      const em = agora.toISOString(), papel = ator.papel, real = ator.real, marcador = 'fora_calendario_confirmado_v138';
      const retrato = { calendarItemId: atual.calendarItemId ?? null, calendarItemIdx: atual.calendarItemIdx ?? null, calendarClienteSlug: atual.calendarClienteSlug ?? null, calendarCompetencia: atual.calendarCompetencia ?? null, vinculoSessao: atual.vinculoSessao ?? null };
      tx.set(postagemRef, {
        videoId: id, cliente, ...GetEmpresasOtavioI144.campos(atual.cliente, atual),
        clienteNome: s(atual.clienteNome || atual.cliente), titulo: s(atual.titulo), linkVideo: s(atual.linkFinalizado), legenda: '', legendaPor: '', legendaEm: '', legendaOrigem: '',
        calendarItemId: null, calendarItemIdx: null, calendarClienteSlug: null, calendarCompetencia: null,
        vinculoSessao: marcador, origemForaCalendario: true, foraCalendarioConfirmadoV138: true, foraCalendarioConfirmadoEm: em, foraCalendarioConfirmadoPor: real,
        foraCalendarioConfirmadoPapel: papel, vinculoCalendarioAnteriorV138: retrato, dataAgendada: '', horaAgendada: '', agendadoPor: '', agendadoEm: '',
        aprovadoPor: s(atual.aprovadoPor), aprovadoEm: s(atual.aprovadoInternoEm), status: 'aguardando_legenda', demandaLegendaCriada: true, excluido: false, criadoEm: FieldValue.serverTimestamp(),
      });
      tx.update(videoRef, {
        status: 'aprovado', clienteAprovou: true, clienteAprovouEm: em, clienteAprovouPor: papel, postagemId: postagemRef.id, calendarItemId: null, calendarItemIdx: null, calendarClienteSlug: null,
        calendarCompetencia: null, vinculoSessao: marcador, foraCalendarioConfirmadoV138: true, foraCalendarioConfirmadoEm: em, foraCalendarioConfirmadoPor: real,
        foraCalendarioConfirmadoPapel: papel, vinculoCalendarioAnteriorV138: retrato,
      });
      return { schema: 1, jaConfirmado: false, postagemId: postagemRef.id };
    });
  }

  if (acao === 'postagem_confirmacao_publicacao_cp298') {
    exigirI165(['Cecília', 'Chris'].includes(ator.papel), 'cp298/papel', 'Esta confirmação é da Cecília; Chris mantém auditoria.');
    const postagemId = s(dados?.postagemId).trim(), demandaId = s(dados?.demandaId).trim(), op = s(dados?.decisao || 'confirmar');
    exigirI165(ID.test(postagemId) && (!demandaId || ID.test(demandaId)), 'cp298/entrada', 'Reabra a confirmação antes de decidir.');
    exigirI165(['confirmar', 'regularizar', 'arquivar', 'devolver'].includes(op), 'cp298/entrada', 'Decisão inválida.');
    if (['regularizar', 'arquivar', 'devolver'].includes(op) && !demandaId) throw falha('Selecione a demanda exata para esta decisão.');
    const motivo = s(dados?.motivo).trim().slice(0, 4000);
    if (['arquivar', 'devolver'].includes(op) && !motivo) throw falha('Informe o motivo. Nenhum dado foi alterado.');
    const identidadeEsperada = s(dados?.identidadePostagem), cicloEsperado = s(dados?.ciclo), cicloDemandaEsperado = s(dados?.alertaCicloV135Esperado);
    exigirI165(!!identidadeEsperada, 'cp298/entrada', 'Reabra a confirmação antes de decidir.');
    const postagemRef = db.doc('postagens/' + postagemId), demandaRef = demandaId ? db.doc('demandas/' + demandaId) : null;
    return db.runTransaction(async tx => {
      const [ps, ds] = await Promise.all([tx.get(postagemRef), demandaRef ? tx.get(demandaRef) : Promise.resolve(null)]);
      const post = ps.exists ? ps.data() : null, demanda = ds?.exists ? ds.data() : null;
      if (post?.cliente === 'stokki' && post?.publicacaoStokki?.versao === 1) throw falha('Esta publicação é conferida por plataforma. Abra Stokki — publicações e conferências. Nenhuma baixa geral foi feita.');
      if (demandaRef && (!demanda || !ehDemandaConfirmacaoPostagemV135(demanda) || demanda.destinatario !== 'Cecília' || demanda.excluido === true || s(demanda.postagemId) !== postagemId || s(demanda.alertaCicloV135) !== cicloDemandaEsperado))
        throw falha('A demanda mudou. Nenhuma outra demanda será encerrada.');
      const estadoDemanda = ['confirmar', 'regularizar'].includes(op) ? 'aprovada' : 'cancelada';
      const estadoPostagem = op === 'devolver' ? 'aguardando_agendamento' : op === 'arquivar' ? 'arquivada_sem_postagem' : 'postado';
      const recibo = demanda?.resolucaoPublicacaoR5;
      if (demanda && demanda.status === estadoDemanda && recibo?.acao === op && recibo.demandaId === demandaId && recibo.postagemId === postagemId && recibo.ciclo === cicloEsperado &&
        recibo.identidadeAnterior === identidadeEsperada && recibo.identidadePosterior === identidadePostagemR5Cp298(post) && ((!post && op === 'arquivar') || post?.status === estadoPostagem))
        return { ok: true, idempotente: true, demandaEncerrada: true, calendarioAtualizado: false };
      if (recibo) throw falha('Esta demanda já possui uma decisão registrada, mas o estado mudou. Nada foi reaberto ou repetido.');
      // conferirAlvoConfirmacaoR5
      if (identidadePostagemR5Cp298(post) !== identidadeEsperada) throw falha('A identidade ou o agendamento mudou. Reabra a confirmação do ciclo atual.');
      if (post) {
        const ciclo = cicloFonteAlertaCanonicoV135('postagem', post);
        if (ciclo !== cicloEsperado) throw falha('A postagem foi reagendada. Reabra o ciclo atual.');
        if (demanda) { const cd = s(demanda.alertaCicloV135).trim(); if ((cd && cd !== ciclo) || (!cd && ciclo !== 'legado')) throw falha('Este alerta pertence a outro agendamento. A fonte e a demanda foram preservadas.'); }
      }
      if (demanda && !['pendente', 'concluida_aguardando_aprovacao'].includes(s(demanda.status))) throw falha('Esta demanda já foi encerrada. Nada foi reaberto.');
      let provaTexto = s(dados?.provaTexto).trim(), provaImagemUrl = s(dados?.provaImagemUrl).trim();
      if (['confirmar', 'regularizar'].includes(op) && demanda) {
        if (s(demanda.provaTexto) !== s(dados?.provaTextoEsperada) || s(demanda.provaImagemUrl) !== s(dados?.provaImagemEsperada)) throw falha('A prova mudou desde a abertura. Leia novamente antes de confirmar.');
        provaTexto = s(demanda.provaTexto).trim() || provaTexto; provaImagemUrl = s(demanda.provaImagemUrl).trim() || provaImagemUrl;
      }
      if (demanda && ['confirmar', 'regularizar'].includes(op) && !provaTexto && !provaImagemUrl) throw falha('Informe a confirmação curta ou link da publicação real.');
      if (!post && op !== 'arquivar') throw falha('A fonte não existe. Só é possível arquivar a demanda sem declarar publicação.');
      if (post?.status === 'postado' && !['confirmar', 'regularizar'].includes(op)) throw falha('A fonte já está publicada. Não será reaberta ou arquivada como não publicada.');
      const apenasResidual = !!post && (post.status === 'postado' || (op === 'arquivar' && post.status === 'arquivada_sem_postagem'));
      if (post && !apenasResidual && (post.excluido === true || post.status !== 'agendado')) throw falha('A postagem não está mais agendada para esta decisão.');
      const videoRef = post && !apenasResidual && post.videoId ? db.doc('videos_producao/' + s(post.videoId)) : null;
      const vs = videoRef ? await tx.get(videoRef) : null, video = vs?.exists ? vs.data() : null;
      let identidade = null;
      if (post && !apenasResidual) { // validarVideoConfirmacaoR5
        if (!s(post.videoId).trim()) {
          if (post.origemManual !== true) throw falha('A origem manual não está confirmada.');
          identidade = { estado: 'manual', moderna: false, slug: s(post.calendarClienteSlug || post.cliente).trim() };
        } else {
          if (!video || video.excluido === true || s(video.postagemId) !== postagemId || s(video.cliente).trim().toLowerCase() !== s(post.cliente).trim().toLowerCase()) throw falha('Vídeo e postagem não confirmam a mesma origem. Nada foi associado por nome.');
          if (video.clienteAprovou !== true || !(op === 'devolver' ? ['aprovado'] : ['aprovado', 'finalizado']).includes(s(video.status))) throw falha('O vídeo não está aprovado para esta decisão; não será reaberto.');
          identidade = confirmarIdentidadeCalendarioVideoPostagemV118(post, video);
          if (!['moderna', 'legado'].includes(identidade.estado)) throw falha(identidade.motivo || 'Identidade editorial divergente.');
        }
      }
      const historico = aliasHistoricoZeissR4(identidade?.slug);
      if (historico && op === 'devolver') throw falha('Este cadastro é histórico. É possível registrar a conclusão, mas não reabrir trabalho nele.');
      const usaCalendario = identidade && (identidade.moderna || (!post.videoId && post.origemManual === true));
      const calRef = usaCalendario && !historico && identidade.slug && !postagemEhDeclaracaoSemPauta(post) ? db.doc('calendarios/' + identidade.slug) : null;
      const cs = calRef ? await tx.get(calRef) : null;
      if (calRef && cs?.exists) exigirClienteOperacionalR4(calRef.id, cs.data() || {});
      const items = calRef ? prepararItemCalendarioConfirmacaoR5(post, identidade, cs?.exists ? cs.data() : null, postagemId, op) : null;
      if (identidade?.moderna && !calRef && !historico) throw falha('A identidade moderna não permite ignorar o calendário.');
      if (op === 'devolver') {
        const slug = s(post.cliente).trim();
        if (!slug || s(post.calendarClienteSlug || slug) !== slug) throw falha('O cliente físico do agendamento não é inequívoco.');
        const config = await tx.get(db.doc('clientes_config/' + slug));
        if (!config.exists || !clientePermiteReagendarR5Cp298(config.data(), hojeBR(agora), slug)) throw falha('A atividade e o serviço de postagem deste cliente não estão comprovados. O histórico ainda pode ser encerrado sem reativá-lo.');
      }
      const em = agora.toISOString(), por = ator.real;
      let patchPost = null;
      if (post && !apenasResidual) patchPost = op === 'devolver' ? { status: 'aguardando_agendamento', dataAgendada: '', horaAgendada: '', confirmacaoPostagemCriada: false, desfeitoPor: por, desfeitoEm: em }
        : op === 'arquivar' ? { status: 'arquivada_sem_postagem', arquivadaPor: por, arquivadaEm: em, notaCorrecao: motivo } : { status: 'postado', postadoPor: por, postadoEm: em };
      if (items) tx.update(calRef, { items, updatedAt: em });
      if (patchPost) tx.update(postagemRef, patchPost);
      if (videoRef && video.status !== 'finalizado' && op !== 'devolver') tx.update(videoRef, { status: 'finalizado', finalizadoEm: em, finalizadoVia: op === 'arquivar' ? 'arquivada_sem_postagem' : 'postagem_publicada' });
      if (demandaRef) tx.update(demandaRef, {
        status: estadoDemanda, concluidoPor: por, concluidoEm: FieldValue.serverTimestamp(), ...(demanda.concluidaEm ? {} : { concluidaEm: FieldValue.serverTimestamp() }),
        ...(['confirmar', 'regularizar'].includes(op) ? { provaTexto, provaImagemUrl } : {}),
        notaConclusao: op === 'arquivar' ? 'Arquivada sem declarar publicação: ' + motivo : op === 'devolver' ? 'Devolvida à fila de agendamento: ' + motivo
          : apenasResidual ? 'Publicação já registrada; somente a confirmação residual foi encerrada.' : 'Publicação real confirmada junto à fonte.',
        resolucaoPublicacaoR5: { acao: op, demandaId, postagemId, ciclo: cicloEsperado, identidadeAnterior: identidadeEsperada, identidadePosterior: identidadePostagemR5Cp298(patchPost ? { ...post, ...patchPost } : post), por, em, ...(historico ? { calendarioHistoricoPreservado: true } : {}) },
      });
      return { ok: true, demandaEncerrada: !!demandaRef, calendarioAtualizado: !!items, apenasResidual, fonteAusente: !post, acao: op, videoFinalizado: !!videoRef && op !== 'devolver', calendarioHistoricoPreservado: historico };
    });
  }
  throw falha('Ação desconhecida.');
}
