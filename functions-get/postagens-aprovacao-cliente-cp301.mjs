/* CP301 (05/12/2026, Chris — enxugar firestore.rules, parte 6). "Cliente aprovou" (escritorio.html, confirmarAprovacaoClienteCore)
   deixa de gravar `postagens`/`videos_producao` direto da tela e passa a gravar pelo servidor, com a MESMA lógica da tela:
   - entrega direta / tráfego / trabalho externo / só edição: vídeo finalizado, sem postagem;
   - postagem canônica já existente (inclusive legado confirmado e reativação depois de correção ou desfazer): sincroniza a postagem,
     herda a legenda editorial pronta e aprova o vídeo;
   - sem postagem: cria a postagem determinística `video_<id>` (aguardando legenda, ou aguardando agendamento com a legenda pronta).
   Quem confirma: Chris ou Amanda (o próprio nome), ou o sistema nas rotinas conhecidas (aprovação automática, tácita e a conciliação
   V118), cada uma conferida contra o estado do cliente/vídeo. As funções puras usadas são cópias do servidor idênticas às da tela
   (identidade V118, resolução canônica, I68, I79, empresas do Otávio); estadoMesCal e a projeção da fonte publicada I164 estão
   transcritas abaixo, sem mudança de regra. */
import { FieldValue } from 'firebase-admin/firestore';
import { exigirI165 } from './lib/gs-contexto-operacional-i165.mjs';
import { identidadeTokenI165 } from './contexto.mjs';
import { fonteFisicaClienteR4, familiaZeissR4, mesDoItemCalendario, resolverPostagemCanonicaLegendaV118 } from './lib/guardas-stokki-i165.mjs';
import { confirmarIdentidadeCalendarioVideoPostagemV118 } from './lib/guardas-agendamento-cp101-i165.mjs';
import { legendaUtilizavelI79, legendaExternaAprovadaI79 } from './lib/gs-legenda-qualidade-i79.mjs';
import { estadoPublicadoEfetivo, mesDoTexto } from './lib/gs-estado-mes.mjs';
import GetEmpresasOtavioI144 from './lib/empresas-cp101-i165.mjs';
import GetAprovacaoI68 from './gs-aprovacao-conteudo-i68-editorial.mjs';
import { jsonEstavelCp299 as jsonEstavel } from './postagens-legenda-cp299.mjs';

export const ACOES_APROVACAO_CLIENTE_CP301 = Object.freeze(['video_cliente_aprovou_cp301']);
const s = v => String(v ?? '');
const falha = (msg, code = 'cp301/recusa', extra = {}) => Object.assign(new Error(msg), { code, ...extra });
const ID = /^[A-Za-z0-9_-]{1,200}$/;
const CONFIG_CLIENTE_PADRAO = { modoAprovacaoCliente: 'manual', prazoTacitaHorasUteis: 24, tipoEntrega: 'postagem_completa' };
const PLATAFORMAS = ['legendaYoutube', 'legendaLinkedin', 'legendaInstagram', 'legendaTiktok'];
const ehTrabalhoExternoVideo = v => !!v && (v.trabalhoExterno === true || v.vinculoCliente === 'externo_pontual' || s(v.cliente).startsWith('externo--'));
const ehVideoDeTrafego = t => !!t && s(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes('trafego');
const ehClienteSoEdicao = slug => ['rodrigo', 'cliente-rodrigo'].includes(s(slug).trim());
function exigirClienteOperacionalR4(id, dados) {
  const fisico = familiaZeissR4(id) ? s(id).trim().toLowerCase() : s(id);
  if (!fonteFisicaClienteR4(fisico, dados)) throw falha('Este registro pertence a um cadastro histórico ou tem identidade divergente. A cliente ativa é Zeiss. Nenhum dado foi transferido; confira o vínculo exato antes de continuar.');
}

// estadoMesCal da tela (mesma regra), com o instante de arquivo automático de São Paulo.
function estadoMesCal(cal, mes, agora) {
  const porMes = ((cal && cal.aprovacaoMeses) || {})[mes];
  if (porMes && porMes.status) return estadoPublicadoEfetivo(mes, porMes, agora);
  const ap = cal && cal.aprovacaoInterna;
  if (ap && ap.status && ap.mes && ap.mes === mes) return estadoPublicadoEfetivo(mes, ap, agora);
  const usaMeses = ((cal && cal.items) || []).some(i => i && i.mes) || !!(cal && cal.aprovacaoMeses) || !!(cal && cal.mesLegado);
  const legado = (cal && cal.mesLegado) || '';
  const heraldaAntiga = !mes || (legado && mes === legado) || !usaMeses;
  if (!heraldaAntiga) return 'rascunho';
  const temMapa = Object.keys((cal && cal.aprovacaoMeses) || {}).length > 0;
  if (ap && ap.status && !ap.mes && !temMapa && heraldaAntiga) return ap.status;
  const mesesExplicitos = [...new Set(((cal && cal.items) || []).filter(i => i && !i.excluido && i.mes).map(i => i.mes))];
  if (ap && ap.status && !ap.mes && !temMapa && mesesExplicitos.length === 1 && mesesExplicitos[0] === mes) return ap.status;
  return ((cal && cal.items) || []).length ? 'liberado' : 'rascunho';
}
void mesDoTexto;

function projetarFonteLegendaPublicadaI164(cal, mes, { estadoDoMes, mesDoItem, aprovacao }) {
  const erro = m => { throw falha(m, 'gs/legenda-fonte-nao-conferida'); };
  if (!cal || typeof cal !== 'object' || !Array.isArray(cal.items) || !/^20\d{2}-(0[1-9]|1[0-2])$/.test(s(mes))) return erro('O calendario e a competencia da legenda precisam ser conferidos.');
  const estado = s(estadoDoMes(cal, mes));
  const resultado = (situacao, itens = [], extra = {}) => ({ estado: situacao, estadoMes: estado, mes, permitirLegenda: ['fonte_liberada', 'fonte_legada', 'fonte_publicada_anterior'].includes(situacao), itens, ...extra });
  const mensal = cal.aprovacaoMeses?.[mes];
  if (mensal?.mes && s(mensal.mes) !== mes) return erro('A marca de publicacao pertence a outra competencia.');
  const atuais = cal.items.filter(i => i && mesDoItem(cal, i) === mes);
  if (estado === 'arquivado') return resultado('fonte_arquivada', [], { motivo: 'O mes esta arquivado; a importacao automatica da legenda precisa de revisao.' });
  if (estado === 'liberado') {
    const antiga = cal.aprovacaoInterna, temMarcaMensal = !!mensal?.status;
    const mesesFonte = [...new Set(cal.items.filter(Boolean).map(i => mesDoItem(cal, i)).filter(Boolean))];
    const globalAplicavel = !Object.keys(cal.aprovacaoMeses || {}).length && !!antiga?.status && (!antiga.mes || antiga.mes === mes) && (cal.mesLegado === mes || mesesFonte.length === 1 && mesesFonte[0] === mes);
    const tipo = temMarcaMensal || globalAplicavel ? 'fonte_liberada' : 'fonte_legada';
    return resultado(tipo, atuais.filter(i => i.excluido !== true).map(i => ({ ...i })), { origem: tipo === 'fonte_legada' ? 'regra_publica_legada_sem_nova_decisao' : 'mes_liberado' });
  }
  if (['ajuste_interno', 'aguardando_interna', 'aprovado_interno'].includes(estado)) {
    const anterior = aprovacao.publicacaoAnterior(cal, mes), retrato = anterior?.retrato;
    if (!anterior || !retrato || !Array.isArray(retrato.items) || retrato.mes && retrato.mes !== mes) return resultado('aguardando_revisao', [], { motivo: 'A versao anterior da legenda ainda nao pode ser confirmada.' });
    const publicados = retrato.items.map(i => ({ ...i, mes: i?.mes || mes }));
    if (publicados.some(i => mesDoItem(cal, i) !== mes)) return erro('O retrato publicado mistura competencias.');
    const projetados = aprovacao.aprovacaoNoRetrato(publicados, atuais.map(i => ({ ...i, mes: i?.mes || mes })), retrato.publicadoEm || '');
    if (!Array.isArray(projetados)) return erro('A projecao da versao publicada nao foi conferida.');
    return resultado('fonte_publicada_anterior', projetados.filter(i => i && i.excluido !== true).map(i => ({ ...i })), { origem: 'retrato_publicado_i115_i68', publicadoEm: anterior.em, publicadoPor: anterior.por || '' });
  }
  return resultado('aguardando_revisao', [], { motivo: 'A Amanda ainda precisa liberar a versao deste calendario.' });
}
function identidadeLegendaEditorialI164(video) {
  const itemId = s(video?.calendarItemId).trim(), competencia = s(video?.calendarCompetencia).trim();
  if (itemId || competencia) {
    if (!itemId || !competencia) throw falha('O vídeo possui identidade parcial de calendário; itemId e competência precisam existir juntos.', 'gs/calendario-identidade-incompleta');
    const slug = s(video?.calendarClienteSlug || video?.cliente).trim();
    if (!slug) throw falha('O vídeo não informa o cliente canônico do calendário.', 'gs/calendario-sem-cliente');
    return { itemId, competencia, slug, manual: false };
  }
  const ref = video?.referenciaLegendaI78;
  if (!ref) return null;
  const slug = s(ref.calendarId).trim(), id = s(ref.itemId).trim(), mes = s(ref.competencia).trim();
  if (!slug || !id || !/^20\d{2}-(0[1-9]|1[0-2])$/.test(mes) || s(ref.cliente) !== s(video?.cliente) || slug !== s(video?.cliente) || !s(ref.confirmadoPor).trim() || !Number.isFinite(Date.parse(ref.em || '')))
    throw falha('A referência do calendário precisa de conferência: cliente, mês, conteúdo e confirmação devem corresponder ao vídeo.', 'gs/referencia-legenda-inconsistente');
  return { itemId: id, competencia: mes, slug, manual: true };
}
async function obterLegendaEditorialTransacionalV118(db, tx, video, agora) {
  exigirClienteOperacionalR4(video?.cliente, video);
  const origem = identidadeLegendaEditorialI164(video);
  if (!origem) return { estado: 'confirmacao_manual' };
  const { itemId, competencia: calendarCompetencia, slug } = origem;
  const calSnap = await tx.get(db.doc('calendarios/' + slug));
  if (!calSnap.exists) throw falha('O calendário canônico não existe mais.', 'gs/calendario-ausente');
  const dadosCalendario = calSnap.data() || {};
  exigirClienteOperacionalR4(slug, dadosCalendario);
  const candidatos = (Array.isArray(dadosCalendario.items) ? dadosCalendario.items : []).map((item, idx) => ({ item, idx }))
    .filter(x => x.item?.excluido !== true && s(x.item?.itemId).trim() === itemId && mesDoItemCalendario(dadosCalendario, x.item) === calendarCompetencia);
  if (candidatos.length !== 1) throw falha(candidatos.length ? 'Há dois itens com a mesma identidade no calendário.' : 'O item canônico deixou de existir nesta competência.', candidatos.length ? 'gs/calendario-item-ambiguo' : 'gs/calendario-item-ausente');
  const { item: itemAtual, idx } = candidatos[0];
  const fontePublica = projetarFonteLegendaPublicadaI164(dadosCalendario, calendarCompetencia, { estadoDoMes: (c, m) => estadoMesCal(c, m, agora), mesDoItem: mesDoItemCalendario, aprovacao: GetAprovacaoI68 });
  if (!fontePublica.permitirLegenda) return { estado: fontePublica.estado, itemId, calendarCompetencia, itemIdx: idx, slug };
  if (fontePublica.estado === 'fonte_publicada_anterior' && GetAprovacaoI68.pedidoDoItem(dadosCalendario, calendarCompetencia, itemAtual))
    return { estado: 'pedido_cliente_pendente', motivo: 'O cliente pediu ajuste neste conteúdo; a legenda anterior não é herdada.', itemId, calendarCompetencia, itemIdx: idx, slug };
  const publicadas = fontePublica.itens.filter(it => it?.excluido !== true && s(it?.itemId).trim() === itemId && mesDoItemCalendario(dadosCalendario, it) === calendarCompetencia);
  if (publicadas.length !== 1) throw falha('A versao publicada deste conteudo nao possui uma identidade unica confirmada.', 'gs/legenda-publicada-identidade');
  const item = publicadas[0];
  GetEmpresasOtavioI144.conferir(video.cliente, video, video.referenciaLegendaI78, itemAtual, item);
  const texto = s(item.legenda).trim();
  const textosPorPlataformaI164 = Object.fromEntries(['legendaInstagram', 'legendaTiktok', 'legendaYoutube', 'legendaLinkedin'].map(k => [k, s(item[k])]));
  const especificaStokkiUtilizavel = video.cliente === 'stokki' && Object.values(textosPorPlataformaI164).some(legendaUtilizavelI79);
  if (!legendaUtilizavelI79(texto) && !especificaStokkiUtilizavel) return { estado: 'sem_legenda', ...GetEmpresasOtavioI144.campos(video.cliente, item), itemId, calendarCompetencia, itemIdx: idx };
  return { estado: 'pronta', ...GetEmpresasOtavioI144.campos(video.cliente, item), texto, itemId, calendarCompetencia, itemIdx: idx, slug, manual: origem.manual,
    fontePublicaLegendaI164: { estado: fontePublica.estado, publicadoEm: fontePublica.publicadoEm || '', publicadoPor: fontePublica.publicadoPor || '' },
    textosPorPlataformaI164, por: s(item.legendaAtualizadaPor || 'Calendário editorial — autoria legada não registrada'), em: s(item.legendaAtualizadaEm) };
}
function fonteLegendaPodeAvancarI164(fonte, video, postagem, retomada = {}) {
  if (fonte?.estado !== 'pronta' || video?.cliente === 'stokki') return false;
  const corrigindo = postagem?.status === 'em_correcao' || retomada.reativacaoLegadaAtual === true;
  if (corrigindo && fonte.fontePublicaLegendaI164?.estado === 'fonte_publicada_anterior') return false;
  if (legendaUtilizavelI79(postagem?.legenda) && s(postagem.legenda).trim() !== fonte.texto) return false;
  return true;
}
function decidirRetomadaLegendaClienteV118(postagemAtual, legendaEditorialPronta, reativacaoLegadaAtual) {
  const statusAtual = s(postagemAtual?.status);
  const reconfirmacaoSemCorrecao = statusAtual === 'aguardando_reconfirmacao_cliente';
  const legendaExistenteValida = legendaExternaAprovadaI79(postagemAtual) || legendaUtilizavelI79(postagemAtual?.legenda);
  const restaurarAgendamentoAnterior = reconfirmacaoSemCorrecao && s(postagemAtual?.estadoAntesDesfazer) === 'aguardando_agendamento' && legendaExistenteValida;
  const reativandoCorrecao = statusAtual === 'em_correcao' || reativacaoLegadaAtual === true;
  const reativando = reativandoCorrecao || reconfirmacaoSemCorrecao;
  const avancarLegenda = legendaEditorialPronta === true && statusAtual === 'aguardando_legenda';
  const destinoReativado = (legendaEditorialPronta === true || restaurarAgendamentoAnterior) ? 'aguardando_agendamento' : 'aguardando_legenda';
  return { reativando, avancarLegenda, destinoReativado, restaurarAgendamentoAnterior, limparLegenda: reativando && legendaEditorialPronta !== true && !restaurarAgendamentoAnterior,
    avancouParaAgendamento: avancarLegenda || (reativando && destinoReativado === 'aguardando_agendamento') };
}
function herancaLegendaEditorialI164(fonte, cliente) {
  if (fonte?.estado !== 'pronta') return {};
  const patch = { legenda: fonte.texto, legendaPor: fonte.por, legendaEm: fonte.em, legendaOrigem: fonte.manual ? 'referencia_editorial_i106' : 'calendario_editorial_v118',
    legendaFonteEditorialI164: { calendarId: fonte.slug, competencia: fonte.calendarCompetencia, itemId: fonte.itemId, manual: fonte.manual === true, tipo: fonte.fontePublicaLegendaI164?.estado || '', publicadoEm: fonte.fontePublicaLegendaI164?.publicadoEm || '', publicadoPor: fonte.fontePublicaLegendaI164?.publicadoPor || '' } };
  if (cliente === 'stokki') for (const campo of ['legendaInstagram', 'legendaTiktok', 'legendaYoutube', 'legendaLinkedin']) patch[campo] = s(fonte.textosPorPlataformaI164?.[campo] || fonte.texto);
  return patch;
}
function classificarRetomadaPostagemClienteV118(postagemAtual, videoAtual, postagemId) {
  const statusAtual = s(postagemAtual?.status);
  const reativacaoLegadaAtual = postagemAtual?.excluido === true && statusAtual === 'aguardando_agendamento' && ['Cliente pediu ajuste depois de aprovar', 'Confirmação do cliente desfeita'].includes(s(postagemAtual?.motivoExclusao));
  if (postagemAtual?.excluido === true && !reativacaoLegadaAtual) return { estado: 'arquivada_por_outro_motivo', statusAtual, reativacaoLegadaAtual: false };
  if (['aguardando_agendamento', 'agendado', 'confirmando_postagem', 'postado', 'finalizado'].includes(statusAtual) && !reativacaoLegadaAtual) {
    const jaConfirmada = s(videoAtual?.postagemId) === s(postagemId) && videoAtual?.clienteAprovou === true;
    return { estado: jaConfirmada ? 'ja_confirmada' : 'avanco_inconsistente', statusAtual, reativacaoLegadaAtual: false };
  }
  if (!['aguardando_legenda', 'em_correcao', 'aguardando_reconfirmacao_cliente'].includes(statusAtual) && !reativacaoLegadaAtual) return { estado: 'etapa_incompativel', statusAtual, reativacaoLegadaAtual: false };
  return { estado: 'processar', statusAtual, reativacaoLegadaAtual };
}
function classificarCandidatoLegadoUnicoV118(video, candidatos, postagemLegadaConfirmadaId = '') {
  const v = video || {}, videoId = s(v.id || v.videoId).trim();
  const ativas = (Array.isArray(candidatos) ? candidatos : []).filter(p => p && p.excluido !== true && s(p.videoId).trim() === videoId);
  if (!videoId || v.excluido === true) return { estado: 'video_invalido', candidatos: ativas };
  if (s(v.postagemId).trim()) return { estado: 'ponteiro_existente', candidatos: ativas };
  if (s(v.status) !== 'aguardando_cliente' || v.clienteAprovou === true) return { estado: 'etapa_video_incompativel', candidatos: ativas };
  if (ativas.length !== 1) return { estado: ativas.length ? 'ambiguo' : 'ausente', candidatos: ativas };
  const c = ativas[0];
  if (s(c.status) !== 'aguardando_legenda') return { estado: 'etapa_postagem_incompativel', candidatos: ativas };
  const cv = s(v.cliente).trim().toLowerCase(), cp = s(c.cliente).trim().toLowerCase();
  const sv = s(v.calendarClienteSlug || v.cliente).trim().toLowerCase(), sp = s(c.calendarClienteSlug || c.cliente).trim().toLowerCase();
  if (!cv || cp !== cv || sp !== sv) return { estado: 'cliente_divergente', candidatos: ativas };
  if (confirmarIdentidadeCalendarioVideoPostagemV118(c, v).estado !== 'legado') return { estado: 'identidade_nao_legada', candidatos: ativas };
  const idConfirmado = s(postagemLegadaConfirmadaId).trim();
  if (!idConfirmado) return { estado: 'confirmacao_necessaria', postagem: c, candidatos: ativas };
  if (idConfirmado !== s(c.id)) return { estado: 'id_divergente', candidatos: ativas };
  return { estado: 'confirmado', postagem: c, candidatos: ativas };
}
async function localizarPostagemExistenteDoVideo(db, videoId, postagemIdPreferida, postagemLegadaConfirmadaId) {
  const [snap, videoSnap] = await Promise.all([db.collection('postagens').where('videoId', '==', videoId).get(), db.doc('videos_producao/' + videoId).get()]);
  const registros = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  const video = videoSnap.exists ? { id: videoId, ...videoSnap.data(), postagemId: postagemIdPreferida || videoSnap.data().postagemId || '' } : { id: videoId, postagemId: postagemIdPreferida || '' };
  const apontada = s(video.postagemId) ? registros.find(p => s(p.id) === s(video.postagemId)) : null;
  if (apontada?.excluido === true && ['Cliente pediu ajuste depois de aprovar', 'Confirmação do cliente desfeita'].includes(s(apontada.motivoExclusao))) return { ...apontada, __reativarLegadoV118: true };
  const resolucao = resolverPostagemCanonicaLegendaV118(registros, video);
  if (resolucao.estado === 'confirmado') return resolucao.postagem;
  if (resolucao.estado === 'confirmacao_manual' && resolucao.candidatos.length) {
    const legado = classificarCandidatoLegadoUnicoV118(video, resolucao.candidatos, postagemLegadaConfirmadaId);
    if (legado.estado === 'confirmado') return { ...legado.postagem, __vinculoLegadoConfirmadoV118: true, __postagensConsultadasIdsV118: registros.map(p => s(p.id)).filter(Boolean) };
    if (legado.estado === 'confirmacao_necessaria') return { __confirmacaoLegadaNecessaria: true, candidateId: s(legado.postagem.id), candidateTitle: s(legado.postagem.titulo || 'Sem título'), candidateClient: s(legado.postagem.clienteNome || legado.postagem.cliente || video.cliente || 'Cliente') };
    throw falha('O registro legado não possui uma única postagem ativa compatível; nenhuma associação foi feita.', 'gs/postagem-canonica-inconsistente');
  }
  if (resolucao.estado === 'confirmacao_manual' || resolucao.estado === 'sem_postagem') return null;
  throw falha('A postagem canônica deste vídeo está inconsistente; nenhuma cópia foi escolhida.', 'gs/postagem-canonica-inconsistente');
}

// Quem pode confirmar, e em nome de quem.
function conferirConfirmador(ator, confirmadoPor, video, config, agora) {
  if (!confirmadoPor.startsWith('sistema (')) {
    exigirI165(['Chris', 'Amanda'].includes(ator.papel) && confirmadoPor === ator.papel, 'cp301/papel', 'Só o Chris ou a Amanda podem confirmar isso.');
    return;
  }
  exigirI165(confirmadoPor.length <= 200, 'cp301/entrada', 'Confira quem confirmou.');
  if (confirmadoPor === 'sistema (aprovação automática do cliente)') {
    exigirI165(config.modoAprovacaoCliente === 'automatica', 'cp301/sistema', 'Este cliente não está em aprovação automática.');
  } else if (confirmadoPor.startsWith('sistema (aprovação tácita')) {
    const prazo = Number(config.prazoTacitaHorasUteis || 24), base = Date.parse(video.aprovadoInternoEm || '');
    exigirI165(config.modoAprovacaoCliente === 'tacita' && Number.isFinite(base) && (agora.getTime() - base) / 3600000 >= prazo, 'cp301/sistema', 'O prazo da aprovação tácita ainda não terminou.');
  } else if (confirmadoPor === 'sistema (conciliação canônica V118)') {
    exigirI165(s(video.status) === 'aprovado' || video.clienteAprovou === true, 'cp301/sistema', 'A conciliação só confirma vídeo já aprovado pelo cliente.');
  } else throw falha('Rotina do sistema não reconhecida.');
}

export async function operarAprovacaoClienteCp301(db, auth, dados, { agora = new Date() } = {}) {
  const ator = identidadeTokenI165(auth, dados?.papelOperado || undefined, 'cp301');
  const videoId = s(dados?.videoId).trim(), confirmadoPor = s(dados?.confirmadoPor).trim(), legadaId = s(dados?.postagemLegadaConfirmadaId).trim();
  exigirI165(ID.test(videoId) && confirmadoPor && (!legadaId || ID.test(legadaId)), 'cp301/entrada', 'Confira o vídeo.');
  const videoRef = db.doc('videos_producao/' + videoId);
  const vs0 = await videoRef.get();
  if (!vs0.exists) throw falha('O vídeo não existe mais. Nenhuma aprovação ou postagem foi criada.', 'gs/video-ausente');
  const v = vs0.data();
  exigirClienteOperacionalR4(v.cliente, v);
  const ehExterno = ehTrabalhoExternoVideo(v);
  const cfgSnap = ehExterno ? null : await db.doc('clientes_config/' + s(v.cliente)).get();
  const config = ehExterno ? { tipoEntrega: 'entrega_direta' } : { ...CONFIG_CLIENTE_PADRAO, ...(cfgSnap?.exists ? cfgSnap.data() : {}) };
  conferirConfirmador(ator, confirmadoPor, v, config, agora);
  const ehTrafego = ehVideoDeTrafego(v.titulo);

  // Entrega direta: aprovado = finalizado, sem postagem.
  if (ehExterno || config.tipoEntrega === 'entrega_direta' || ehClienteSoEdicao(v.cliente) || ehTrafego) {
    const configRef = ehExterno ? null : db.doc('clientes_config/' + s(v.cliente));
    const r = await db.runTransaction(async tx => {
      const [va, ca] = await Promise.all([tx.get(videoRef), configRef ? tx.get(configRef) : Promise.resolve(null)]);
      if (!va.exists) throw falha('O vídeo deixou de existir antes da confirmação.');
      const x = va.data() || {};
      exigirClienteOperacionalR4(x.cliente, x);
      if (x.excluido === true) throw falha('O vídeo foi arquivado em outra aba e não será finalizado.');
      const ext = ehTrabalhoExternoVideo(x), tra = ehVideoDeTrafego(x.titulo), so = ehClienteSoEdicao(x.cliente), dir = !ext && ca?.exists && ca.data().tipoEntrega === 'entrega_direta';
      if (!ext && !tra && !so && !dir) throw falha('A configuração do cliente mudou antes da confirmação; o vídeo foi preservado.');
      const finalizadoVia = ext ? 'trabalho_externo' : (so ? 'so_edicao' : (tra ? 'video_trafego' : 'entrega_direta'));
      if (s(x.status) === 'finalizado' && x.clienteAprovou === true && s(x.finalizadoVia) === finalizadoVia) return { jaConfirmado: true, finalizadoVia };
      if (s(x.status) !== 'aguardando_cliente') throw falha('O vídeo avançou para ' + s(x.status || 'outra etapa') + ' em outra aba e não será sobrescrito.');
      const em = agora.toISOString();
      tx.update(videoRef, { status: 'finalizado', clienteAprovou: true, clienteAprovouEm: em, clienteAprovouPor: confirmadoPor, finalizadoEm: em, finalizadoVia });
      return { jaConfirmado: false, finalizadoVia };
    });
    return { schema: 1, resultado: 'finalizado', ehExterno, ehTrafego, titulo: s(v.titulo), ...r };
  }

  const identidadeInicial = confirmarIdentidadeCalendarioVideoPostagemV118(v, v);
  if (!['moderna', 'legado'].includes(identidadeInicial.estado)) throw falha('O vídeo possui item, competência ou cliente de calendário incompletos. A aprovação foi preservada sem criar postagem.', 'gs/calendario-identidade-incompleta');
  let legendaEditorial;
  try { legendaEditorial = await obterLegendaEditorialTransacionalV118(db, { get: ref => ref.get() }, v, agora); }
  catch (e) { console.error('CP301: legenda editorial indisponível', e?.message); legendaEditorial = { estado: 'indisponivel' }; }
  if (legendaEditorial.estado === 'indisponivel') throw falha('O calendário está indisponível. A aprovação foi preservada e nenhuma postagem foi criada.', 'gs/calendario-indisponivel');
  if (s(v.calendarItemId).trim() && ['calendario_ausente', 'item_ausente', 'ambiguo'].includes(legendaEditorial.estado)) throw falha('O item vinculado ao vídeo não pôde ser confirmado no calendário. Nada avançou por suposição.', 'gs/item-calendario-inconsistente');
  const existente = await localizarPostagemExistenteDoVideo(db, videoId, s(v.postagemId), legadaId);
  if (existente?.__confirmacaoLegadaNecessaria) return { schema: 1, resultado: 'confirmacao_legada_necessaria', candidateId: existente.candidateId, candidateTitle: existente.candidateTitle, candidateClient: existente.candidateClient };

  const conferirDestino = async (tx, videoAtual) => {
    const clienteAtual = s(videoAtual.cliente).trim(), slugAtual = s(videoAtual.calendarClienteSlug || videoAtual.cliente).trim().toLowerCase();
    if (!clienteAtual || clienteAtual !== s(v.cliente).trim() || slugAtual !== s(v.calendarClienteSlug || v.cliente).trim().toLowerCase()) throw falha('O cliente canônico do vídeo mudou em outra aba; a aprovação antiga foi cancelada.');
    if (ehTrabalhoExternoVideo(videoAtual) || ehVideoDeTrafego(videoAtual.titulo) || ehClienteSoEdicao(clienteAtual)) throw falha('O destino operacional do vídeo mudou; recarregue para usar o fluxo correto sem criar postagem.');
    const c = await tx.get(db.doc('clientes_config/' + clienteAtual));
    if (c.exists && c.data().tipoEntrega === 'entrega_direta') throw falha('O cliente agora usa entrega direta; recarregue para finalizar sem criar postagem.');
    if (s(videoAtual.calendarItemId) !== s(v.calendarItemId) || s(videoAtual.calendarCompetencia) !== s(v.calendarCompetencia)) throw falha('O vínculo do calendário mudou durante a confirmação; nada foi avançado.');
    if (jsonEstavel(videoAtual.referenciaLegendaI78 || null) !== jsonEstavel(v.referenciaLegendaI78 || null)) throw falha('A referência da legenda mudou durante a confirmação. Reabra o vídeo para conferir a origem atual.');
    return { clienteAtual, slugAtual };
  };

  if (existente) {
    const postagemRef = db.doc('postagens/' + s(existente.id));
    let avancouParaAgendamento = false;
    await db.runTransaction(async tx => {
      const refsLegado = existente.__vinculoLegadoConfirmadoV118 === true ? (existente.__postagensConsultadasIdsV118 || []).filter(i => s(i) !== s(existente.id) && ID.test(s(i))).map(i => db.doc('postagens/' + s(i))) : [];
      const leituras = await Promise.all([tx.get(videoRef), tx.get(postagemRef), ...refsLegado.map(r => tx.get(r))]);
      if (!leituras[0].exists || !leituras[1].exists) throw falha('O vídeo ou sua postagem canônica deixou de existir durante a confirmação.');
      const videoAtual = leituras[0].data() || {}, postagemAtual = leituras[1].data() || {};
      exigirClienteOperacionalR4(videoAtual.cliente, videoAtual); exigirClienteOperacionalR4(postagemAtual.cliente, postagemAtual);
      if (videoAtual.excluido === true) throw falha('O vídeo foi arquivado em outra aba e não será aprovado nem vinculado a postagem.');
      const { clienteAtual, slugAtual } = await conferirDestino(tx, videoAtual);
      if (s(postagemAtual.videoId) !== videoId) throw falha('A postagem canônica não pertence mais a este vídeo.');
      if (s(videoAtual.postagemId || existente.id) !== s(existente.id)) throw falha('A postagem canônica mudou em outra aba; recarregue antes de confirmar.');
      const identidadeAtual = confirmarIdentidadeCalendarioVideoPostagemV118(postagemAtual, videoAtual);
      if (!['moderna', 'legado'].includes(identidadeAtual.estado)) throw falha(identidadeAtual.motivo || 'A identidade entre vídeo e postagem ficou incompleta ou divergente.');
      if (s(postagemAtual.cliente) !== clienteAtual || s(postagemAtual.calendarClienteSlug || postagemAtual.cliente).trim().toLowerCase() !== slugAtual ||
        s(postagemAtual.calendarItemId) !== s(videoAtual.calendarItemId) || s(postagemAtual.calendarCompetencia) !== s(videoAtual.calendarCompetencia)) throw falha('A postagem deixou de confirmar a identidade completa do vídeo; nada foi avançado.');
      const statusVideoAtual = s(videoAtual.status);
      const retryVideoAprovado = statusVideoAtual === 'aprovado' && videoAtual.clienteAprovou === true && s(videoAtual.postagemId) === s(existente.id);
      if (statusVideoAtual !== 'aguardando_cliente' && !retryVideoAprovado) throw falha('O vídeo avançou para ' + (statusVideoAtual || 'outra etapa') + ' em outra aba e não será sobrescrito.');
      if (existente.__vinculoLegadoConfirmadoV118 === true) {
        const lista = [{ id: leituras[1].id, ...postagemAtual }, ...leituras.slice(2).filter(x => x.exists).map(x => ({ id: x.id, ...x.data() }))];
        if (classificarCandidatoLegadoUnicoV118({ id: videoId, ...videoAtual }, lista, existente.id).estado !== 'confirmado') throw falha('O vínculo legado mudou durante a confirmação; nada foi aprovado.');
      }
      const retomada = classificarRetomadaPostagemClienteV118(postagemAtual, videoAtual, existente.id);
      if (retomada.estado === 'ja_confirmada') return;
      if (retomada.estado === 'avanco_inconsistente') throw falha('A postagem avançou em outra aba sem uma confirmação canônica completa; nada foi regredido.');
      if (retomada.estado === 'arquivada_por_outro_motivo') throw falha('A postagem foi arquivada por outro motivo e não será reativada silenciosamente.');
      if (retomada.estado === 'etapa_incompativel') throw falha('A postagem está em uma etapa incompatível e foi preservada sem regressão.');
      const legendaAtual = await obterLegendaEditorialTransacionalV118(db, tx, videoAtual, agora);
      const legendaProntaAtual = fonteLegendaPodeAvancarI164(legendaAtual, videoAtual, postagemAtual, retomada);
      const decisao = decidirRetomadaLegendaClienteV118(postagemAtual, legendaProntaAtual, retomada.reativacaoLegadaAtual);
      const { reativando, avancarLegenda, destinoReativado } = decisao;
      avancouParaAgendamento = decisao.avancouParaAgendamento;
      const em = agora.toISOString();
      const patchPostagem = { ...GetEmpresasOtavioI144.conferir(videoAtual.cliente, videoAtual, postagemAtual, legendaAtual),
        calendarItemId: videoAtual.calendarItemId || null, calendarItemIdx: Number.isInteger(videoAtual.calendarItemIdx) ? videoAtual.calendarItemIdx : null,
        calendarClienteSlug: videoAtual.calendarClienteSlug || null, calendarCompetencia: videoAtual.calendarCompetencia || null,
        vinculoSessao: s(videoAtual.vinculoSessao), linkVideo: videoAtual.linkFinalizado || postagemAtual.linkVideo || '',
        ...(existente.__vinculoLegadoConfirmadoV118 === true ? { vinculoLegadoConfirmadoEm: em, vinculoLegadoConfirmadoPor: confirmadoPor } : {}),
        ...(reativando ? { status: destinoReativado, excluido: false, excluidoPor: '', excluidoEm: '', motivoExclusao: '', reativadaAposCorrecaoEm: em, dataAgendada: '', horaAgendada: '', agendadoPor: '', agendadoEm: '',
          ...(decisao.limparLegenda ? { ...(PLATAFORMAS.some(c => s(postagemAtual[c]).trim()) || s(postagemAtual.legenda).trim() ? { legendaAntesRevalidacaoI164: { capturadaEm: em, legenda: s(postagemAtual.legenda),
            legendaInstagram: s(postagemAtual.legendaInstagram), legendaTiktok: s(postagemAtual.legendaTiktok), legendaYoutube: s(postagemAtual.legendaYoutube), legendaLinkedin: s(postagemAtual.legendaLinkedin),
            legendaPor: s(postagemAtual.legendaPor), legendaEm: s(postagemAtual.legendaEm), legendaOrigem: s(postagemAtual.legendaOrigem) } } : {}),
            legenda: '', legendaYoutube: '', legendaLinkedin: '', legendaInstagram: '', legendaTiktok: '', legendaPor: '', legendaEm: '', legendaOrigem: '' } : {}) } : {}),
        ...((legendaProntaAtual && (avancarLegenda || reativando) && !decisao.restaurarAgendamentoAnterior) ? { ...herancaLegendaEditorialI164(legendaAtual, videoAtual.cliente), status: 'aguardando_agendamento' } : {}) };
      const precisa = Object.keys(patchPostagem).some(c => JSON.stringify(postagemAtual[c] ?? null) !== JSON.stringify(patchPostagem[c] ?? null));
      if (precisa) tx.update(postagemRef, patchPostagem);
      if (!retryVideoAprovado) tx.update(videoRef, { status: 'aprovado', clienteAprovou: true, clienteAprovouEm: em, clienteAprovouPor: confirmadoPor, postagemId: s(existente.id) });
    });
    return { schema: 1, resultado: s(existente.id), avancouParaAgendamento };
  }

  const postagemRef = db.doc('postagens/video_' + videoId.replace(/[^a-zA-Z0-9_-]/g, '_'));
  const r = await db.runTransaction(async tx => {
    const [va, pa] = await Promise.all([tx.get(videoRef), tx.get(postagemRef)]);
    if (!va.exists) throw falha('Vídeo não encontrado durante a confirmação.');
    if (pa.exists && pa.data().videoId !== videoId) throw falha('Conflito de identidade da postagem.');
    if (pa.exists) throw falha('Já existe uma postagem determinística fora da fila canônica. Nada foi alterado; recarregue para conferir o conflito.', 'gs/postagem-deterministica-concorrente');
    const x = va.data() || {};
    exigirClienteOperacionalR4(x.cliente, x);
    if (x.excluido === true) throw falha('O vídeo foi arquivado em outra aba e nenhuma postagem será criada.');
    if (s(x.status) !== 'aguardando_cliente') throw falha('O vídeo avançou para ' + s(x.status || 'outra etapa') + ' em outra aba e nenhuma postagem será criada.');
    await conferirDestino(tx, x);
    if (!['moderna', 'legado'].includes(confirmarIdentidadeCalendarioVideoPostagemV118(x, x).estado)) throw falha('O vídeo possui identidade parcial de calendário; nenhuma postagem foi criada.');
    const fonte = await obterLegendaEditorialTransacionalV118(db, tx, x, agora);
    const pronta = fonteLegendaPodeAvancarI164(fonte, x, null);
    const em = agora.toISOString();
    tx.set(postagemRef, {
      videoId, cliente: x.cliente, clienteNome: x.clienteNome, ...GetEmpresasOtavioI144.conferir(x.cliente, x, fonte), titulo: x.titulo,
      ...(x.referenciaLegendaI78 && !x.calendarItemId ? { referenciaLegendaI78: x.referenciaLegendaI78 } : {}),
      ...(x.identificacaoConteudoI106 ? { identificacaoConteudoI106: x.identificacaoConteudoI106 } : {}),
      linkVideo: x.linkFinalizado, legenda: pronta ? fonte.texto : '', legendaPor: pronta ? fonte.por : '', legendaEm: pronta ? fonte.em : '', legendaOrigem: pronta ? 'calendario_editorial_v118' : '',
      ...(fonte.estado === 'pronta' ? herancaLegendaEditorialI164(fonte, x.cliente) : {}),
      calendarItemIdx: Number.isInteger(x.calendarItemIdx) ? x.calendarItemIdx : null, calendarItemId: x.calendarItemId || null, calendarClienteSlug: x.calendarClienteSlug || null,
      calendarCompetencia: x.calendarCompetencia || null, vinculoSessao: s(x.vinculoSessao), dataAgendada: '', horaAgendada: '', agendadoPor: '', agendadoEm: '',
      aprovadoPor: x.aprovadoPor ?? null, aprovadoEm: x.aprovadoInternoEm ?? null, status: pronta ? 'aguardando_agendamento' : 'aguardando_legenda', demandaLegendaCriada: true, criadoEm: FieldValue.serverTimestamp(),
    });
    tx.update(videoRef, { status: 'aprovado', clienteAprovou: true, clienteAprovouEm: em, clienteAprovouPor: confirmadoPor, postagemId: postagemRef.id });
    return { legendaPronta: pronta };
  });
  return { schema: 1, resultado: postagemRef.id, criada: true, ...r };
}
