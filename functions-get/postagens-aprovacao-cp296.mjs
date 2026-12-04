/* CP296 (04/12/2026, Chris — enxugar firestore.rules, parte 2 de 7). Três fluxos que gravavam `postagens` direto da tela passam a
   gravar pelo servidor, com as MESMAS conferências e os MESMOS campos (escritorio.html):
   - criarDemandaAgendamentoAutomatica → postagem_fila_agendamento_cp296 (marca que entrou na fila da Cecília);
   - desfazerConfirmacaoCliente → postagem_desfazer_aprovacao_cp296 (postagem pausada, vídeo volta a aguardar o cliente);
   - clienteQuerAjustePosAprovado → postagem_ajuste_pos_aprovado_cp296 (postagem em correção com o estado anterior guardado). */
import { exigirI165 } from './lib/gs-contexto-operacional-i165.mjs';
import { identidadeTokenI165 } from './contexto.mjs';
import { resolverPostagemCanonicaLegendaV118 } from './lib/guardas-stokki-i165.mjs';

export const ACOES_APROVACAO_CP296 = Object.freeze(['postagem_fila_agendamento_cp296', 'postagem_desfazer_aprovacao_cp296', 'postagem_ajuste_pos_aprovado_cp296']);
const falha = msg => Object.assign(new Error(msg), { code: 'cp296/recusa' });
const s = v => String(v ?? '');
const hojeBR = agora => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora);

export async function operarAprovacaoCp296(db, auth, dados, { agora = new Date() } = {}) {
  const acao = s(dados?.acao);
  const ator = identidadeTokenI165(auth, dados?.papelOperado || undefined, 'cp296');

  if (acao === 'postagem_fila_agendamento_cp296') {
    const postagemId = s(dados?.postagemId).trim();
    exigirI165(/^[A-Za-z0-9_-]{1,200}$/.test(postagemId), 'cp296/entrada', 'Confira a postagem.');
    const ref = db.doc('postagens/' + postagemId);
    return db.runTransaction(async tx => {
      const snap = await tx.get(ref);
      if (!snap.exists) return { schema: 1, estado: 'ausente' };
      const p = snap.data();
      if (p.excluido === true || s(p.status) !== 'aguardando_agendamento') return { schema: 1, estado: 'fora_da_etapa' };
      if (p.demandaAgendamentoCriada) return { schema: 1, estado: 'idempotente' };
      tx.update(ref, { demandaAgendamentoCriada: true });
      return { schema: 1, estado: 'gravado' };
    });
  }

  const videoId = s(dados?.videoId).trim();
  exigirI165(/^[A-Za-z0-9_-]{1,200}$/.test(videoId), 'cp296/entrada', 'Confira o vídeo.');
  const videoRef = db.doc('videos_producao/' + videoId);

  if (acao === 'postagem_desfazer_aprovacao_cp296') {
    exigirI165(['Amanda', 'Chris'].includes(ator.papel), 'cp296/papel', 'Essa ação é da Amanda; Chris mantém a contingência administrativa.');
    const [vs0, ps0] = await Promise.all([videoRef.get(), db.collection('postagens').where('videoId', '==', videoId).get()]);
    if (!vs0.exists) throw falha('O vídeo não existe mais.');
    const r0 = resolverPostagemCanonicaLegendaV118(ps0.docs.map(d => ({ id: d.id, ...d.data() })), { id: videoId, ...vs0.data() });
    if (r0.estado !== 'confirmado' || !r0.postagem) throw falha('A postagem canônica não pôde ser confirmada; nada foi desfeito por suposição.');
    const postagemRef = db.doc('postagens/' + s(r0.postagem.id));
    return db.runTransaction(async tx => {
      const [vs, ps] = await Promise.all([tx.get(videoRef), tx.get(postagemRef)]);
      if (!vs.exists || !ps.exists) throw falha('O estado mudou durante a confirmação.');
      const v = vs.data() || {}, p = ps.data() || {};
      if (v.excluido === true || p.excluido === true) throw falha('O vídeo ou a postagem foi arquivado; nada foi reaberto.');
      if (v.status !== 'aprovado' || v.clienteAprovou !== true) throw falha('A aprovação do cliente mudou em outra aba; nada foi alterado.');
      if (!['aguardando_legenda', 'aguardando_agendamento'].includes(s(p.status))) throw falha('Esta confirmação já avançou. Desfaça primeiro o agendamento; conteúdo publicado não pode ser reaberto aqui.');
      if (s(v.postagemId) !== postagemRef.id || s(p.videoId) !== videoId) throw falha('A identidade canônica mudou em outra aba; recarregue antes de tentar novamente.');
      tx.update(postagemRef, { status: 'aguardando_reconfirmacao_cliente', excluido: false, estadoAntesDesfazer: s(p.status), confirmacaoClienteDesfeitaEm: agora.toISOString(), confirmacaoClienteDesfeitaPor: ator.real });
      tx.update(videoRef, { status: 'aguardando_cliente', clienteAprovou: false, clienteAprovouEm: '', clienteAprovouPor: '', postagemId: postagemRef.id });
      return { schema: 1, estado: 'gravado', postagemId: postagemRef.id };
    });
  }

  if (acao === 'postagem_ajuste_pos_aprovado_cp296') {
    let pode = ator.papel === 'Amanda';
    if (!pode) { // mesma regra da tela: outra pessoa da gestão age quando a Amanda está ausente hoje
      const hoje = hojeBR(agora), aus = await db.collection('ausencias').where('funcionario', '==', 'Amanda').get();
      pode = aus.docs.some(d => { const a = d.data(); return a.excluido !== true && s(a.dataInicio) <= hoje && s(a.dataFim) >= hoje; });
    }
    exigirI165(pode, 'cp296/papel', 'Essa ação é da Amanda.');
    const motivo = s(dados?.motivo).trim();
    exigirI165(motivo.length >= 1 && motivo.length <= 4000, 'cp296/motivo', 'Escreva o que precisa mudar.');
    const ps0 = await db.collection('postagens').where('videoId', '==', videoId).get();
    const vs0 = await videoRef.get();
    if (!vs0.exists) throw falha('O vídeo não existe mais. Nada foi alterado.');
    const registros = ps0.docs.map(d => ({ id: d.id, ...d.data() }));
    const r0 = resolverPostagemCanonicaLegendaV118(registros, { id: videoId, ...vs0.data() });
    if (r0.estado !== 'confirmado' || !r0.postagem) throw falha('A postagem canônica deste vídeo não pôde ser confirmada. Nenhuma cópia foi escolhida e o ajuste foi bloqueado.');
    const canonicaId = s(r0.postagem.id), refs = registros.map(p => db.doc('postagens/' + s(p.id)));
    return db.runTransaction(async tx => {
      const leituras = await Promise.all([tx.get(videoRef), ...refs.map(r => tx.get(r))]);
      if (!leituras[0].exists) throw falha('O vídeo deixou de existir durante o ajuste.');
      const vAtual = { id: videoId, ...leituras[0].data() }, pAtuais = leituras.slice(1).filter(x => x.exists).map(x => ({ id: x.id, ...x.data() }));
      const r = resolverPostagemCanonicaLegendaV118(pAtuais, vAtual);
      if (r.estado !== 'confirmado' || s(r.postagem?.id) !== canonicaId) throw falha('A postagem canônica mudou em outra aba; o ajuste não foi aplicado.');
      const p = r.postagem;
      if (!['aguardando_legenda', 'aguardando_agendamento'].includes(s(p.status))) throw falha('Antes de pedir correção, desfaça o agendamento na fila da Cecília. Conteúdo agendado, em publicação ou encerrado não é reaberto silenciosamente.');
      const em = agora.toISOString();
      tx.update(db.doc('postagens/' + canonicaId), {
        status: 'em_correcao', excluido: false,
        estadoAntesCorrecao: { status: s(p.status), dataAgendada: s(p.dataAgendada), horaAgendada: s(p.horaAgendada), agendadoPor: s(p.agendadoPor), legenda: s(p.legenda), legendaYoutube: s(p.legendaYoutube), legendaLinkedin: s(p.legendaLinkedin), legendaInstagram: s(p.legendaInstagram), legendaTiktok: s(p.legendaTiktok), legendaPor: s(p.legendaPor), legendaEm: s(p.legendaEm), legendaOrigem: s(p.legendaOrigem) },
        dataAgendada: '', horaAgendada: '', agendadoPor: '', agendadoEm: '', correcaoSolicitadaEm: em, correcaoSolicitadaPor: ator.papel || 'Amanda',
      });
      tx.update(videoRef, { status: 'correcao', correcao: '[Cliente pediu depois de já aprovado] ' + motivo, clienteAprovou: false, clienteAprovouEm: '', clienteAprovouPor: '', correcaoSolicitadaEm: em, enviadoParaCliente: false, postagemId: canonicaId });
      return { schema: 1, estado: 'gravado', postagemId: canonicaId };
    });
  }
  throw falha('Ação desconhecida.');
}
