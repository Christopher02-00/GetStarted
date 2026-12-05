/* CP299 (05/12/2026, Chris — enxugar firestore.rules, parte 5 de 7). "Salvar legenda" da fila (escritorio.html, salvarLegenda) deixa de
   gravar `postagens` direto da tela e passa a gravar pelo servidor, com as MESMAS conferências da transação que existia na tela:
   identidade canônica V118 (inclusive o vídeo manual confirmado), vídeo aprovado pelo cliente, origem escolhida no calendário (um item
   ativo com aquele itemId no mês), referência I78 inalterada, sem regredir etapa e idempotente quando o texto já é o mesmo.
   O texto é validado aqui também (exigirLegendaI79; Stokki por plataforma com prepararLegendas) — as cópias do servidor são idênticas às
   da tela. A conferência de "o calendário mudou depois que você trouxe a legenda" (assinatura da linha) continua na tela, logo antes
   da chamada; aqui confirmamos que o item continua único e ativo. */
import { exigirI165 } from './lib/gs-contexto-operacional-i165.mjs';
import { identidadeTokenI165 } from './contexto.mjs';
import { resolverPostagemCanonicaLegendaV118, mesDoItemCalendario } from './lib/guardas-stokki-i165.mjs';
import { exigirLegendaI79 } from './lib/gs-legenda-qualidade-i79.mjs';
import * as stokki from './lib/stokki-publicacao.mjs';

export const ACOES_LEGENDA_CP299 = Object.freeze(['postagem_salvar_legenda_cp299']);
// Mesma lista de papeis-funcoes.json → funcoes.legendar (conferida por scripts/papeis-cp225.mjs). Gabrielle já é barrada na identidade.
export const PAPEIS_LEGENDAR_CP299 = Object.freeze(['Fernanda', 'Gabrielle', 'Chris', 'Amanda', 'Cecília']);
const falha = msg => Object.assign(new Error(msg), { code: 'cp299/recusa' });
const s = v => String(v ?? '');
const ID = /^[A-Za-z0-9_.:-]{1,200}$/;
const POSTERIORES = ['aguardando_agendamento', 'agendado', 'confirmando_postagem', 'postado', 'finalizado', 'cancelada_manual', 'arquivada_sem_postagem', 'cancelada_video_trafego'];
// Igual ao jsonEstavel da tela.
export function jsonEstavelCp299(valor) {
  if (valor && typeof valor.toDate === 'function') valor = { nanoseconds: valor.nanoseconds ?? valor._nanoseconds ?? 0, seconds: valor.seconds ?? valor._seconds };
  if (Array.isArray(valor)) return '[' + valor.map(jsonEstavelCp299).join(',') + ']';
  if (valor && typeof valor === 'object') return '{' + Object.keys(valor).sort().map(k => JSON.stringify(k) + ':' + jsonEstavelCp299(valor[k])).join(',') + '}';
  return JSON.stringify(valor);
}
// Igual a referenciaI106 (gs-identidade-conteudo-i106.mjs).
function referenciaI106(p) {
  if (p.calendarItemId || p.calendarCompetencia) return { calendarId: p.calendarClienteSlug, competencia: p.calendarCompetencia, itemId: p.calendarItemId, nativa: true };
  return p.referenciaLegendaI78 || null;
}

export async function operarLegendaCp299(db, auth, dados, { agora = new Date() } = {}) {
  const ator = identidadeTokenI165(auth, dados?.papelOperado || undefined, 'cp299');
  exigirI165(PAPEIS_LEGENDAR_CP299.includes(ator.papel), 'cp299/papel', 'Entre no perfil responsável pelas legendas para confirmar o texto.');
  const id = s(dados?.postagemId).trim();
  exigirI165(ID.test(id), 'cp299/entrada', 'Confira a postagem.');
  const referenciaEsperada = s(dados?.referenciaEsperada), videoIdInicial = s(dados?.videoIdInicial).trim(), confirmouCanonicaManual = dados?.confirmouCanonicaManual === true;
  const escolha = dados?.escolha && typeof dados.escolha === 'object' ? dados.escolha : null;
  const postagemRef = db.doc('postagens/' + id), em = agora.toISOString();
  return db.runTransaction(async tx => {
    const ps = await tx.get(postagemRef);
    if (!ps.exists) throw falha('Esta postagem não existe mais.');
    const atual = ps.data() || {}, videoId = s(atual.videoId), cliente = s(atual.cliente);
    if (jsonEstavelCp299(atual.referenciaLegendaI78 || null) !== referenciaEsperada) throw falha('A identificação deste conteúdo mudou. Seu texto foi preservado para conferir.');
    if (atual.excluido === true) throw falha('A postagem foi arquivada em outra aba; a legenda não foi salva.');
    if (videoId !== videoIdInicial) throw falha('A postagem mudou de vídeo em outra aba.');
    // texto
    const dadosLegenda = { legendaPor: ator.real, legendaEm: em, status: 'aguardando_agendamento' };
    if (cliente === 'stokki') {
      const selecionadas = Array.isArray(dados?.selecionadas) ? dados.selecionadas.map(s) : [];
      const textos = dados?.textos && typeof dados.textos === 'object' ? Object.fromEntries(Object.entries(dados.textos).map(([k, v]) => [s(k), s(v)])) : {};
      try { Object.assign(dadosLegenda, stokki.prepararLegendas(atual, selecionadas, textos, ator.real, em)); } catch (e) { throw falha(e?.message || 'Confira as legendas por plataforma.'); }
      if (confirmouCanonicaManual) delete dadosLegenda.publicacaoStokki;
    } else {
      const legenda = s(dados?.legenda).trim();
      try { exigirLegendaI79(legenda); } catch (e) { throw falha(e?.message || 'Escreva a legenda.'); }
      dadosLegenda.legenda = legenda;
    }
    // vídeo e identidade canônica
    const videoRef = videoId ? db.doc('videos_producao/' + videoId) : null;
    let postagemPreferida = '';
    if (videoRef) {
      const [vs, todas] = await Promise.all([tx.get(videoRef), tx.get(db.collection('postagens').where('videoId', '==', videoId))]);
      if (!vs.exists) throw falha('O vídeo de origem não existe mais.');
      const v = vs.data() || {};
      if (v.excluido === true) throw falha('O vídeo foi arquivado em outra aba; a legenda não foi salva.');
      if (v.clienteAprovou !== true || s(v.status) !== 'aprovado') throw falha('A aprovação do vídeo mudou em outra aba; a legenda não foi avançada.');
      postagemPreferida = s(v.postagemId);
      if (postagemPreferida && postagemPreferida !== id) throw falha('Existe outra postagem canônica para este vídeo. Esta cópia não será movimentada.');
      const candidatas = todas.docs.map(d => ({ id: d.id, ...d.data() }));
      const geral = resolverPostagemCanonicaLegendaV118(candidatas, { id: videoId, ...v });
      if (geral.estado === 'confirmado' && s(geral.postagem?.id) !== id) throw falha('Existe outra postagem canônica para este vídeo. Esta cópia não será movimentada.');
      if (!['confirmado', 'confirmacao_manual'].includes(geral.estado)) throw falha('O vínculo canônico desta postagem está inconsistente. Nada foi salvo por suposição.');
      const r = resolverPostagemCanonicaLegendaV118([{ id, ...atual }], { id: videoId, ...v });
      if (postagemPreferida) {
        if (r.estado !== 'confirmado' || s(r.postagem?.id) !== id) throw falha('O vínculo canônico mudou em outra aba.');
      } else if (r.estado === 'confirmacao_manual') {
        if (!confirmouCanonicaManual) throw falha('A confirmação manual expirou; reabra a fila antes de salvar.');
        if (geral.estado === 'confirmacao_manual' && (geral.candidatos?.length !== 1 || s(geral.candidatos[0]?.id) !== id)) throw falha('O vídeo manual não possui uma única postagem ativa aguardando legenda. Peça a conferência antes de salvar.');
      } else if (r.estado !== 'confirmado' || s(r.postagem?.id) !== id) throw falha('A identidade moderna não pôde ser confirmada. Nada foi salvo.');
    }
    // origem escolhida no calendário
    if (escolha) {
      const ref = referenciaI106(atual);
      if (!ref || ref.itemId !== s(escolha.itemId) || ref.competencia !== s(escolha.calendarCompetencia) || ref.calendarId !== s(escolha.clienteSlug) ||
        (escolha.manual === true && jsonEstavelCp299(atual.referenciaLegendaI78) !== jsonEstavelCp299(escolha.referencia))) throw falha('O conteúdo identificado mudou em outra aba. Seu texto foi preservado.');
      exigirI165(ID.test(s(escolha.clienteSlug)), 'cp299/entrada', 'Confira a origem escolhida.');
      const cal = await tx.get(db.doc('calendarios/' + s(escolha.clienteSlug)));
      const itens = cal.exists ? (cal.data().items || []).filter(i => i && i.excluido !== true && i.itemId === s(escolha.itemId) && mesDoItemCalendario(cal.data(), i) === s(escolha.calendarCompetencia)) : [];
      if (itens.length !== 1) throw falha('O conteúdo do calendário mudou após você trazer a legenda. Confira a versão atual; seu texto foi preservado.');
      dadosLegenda.legendaOrigem = 'calendario_editorial_v118';
      if (escolha.manual !== true) Object.assign(dadosLegenda, { calendarItemId: s(escolha.itemId), calendarClienteSlug: s(escolha.clienteSlug), calendarCompetencia: s(escolha.calendarCompetencia) });
      else dadosLegenda.legendaOrigem = 'referencia_editorial_i106';
    }
    const camposConteudo = Object.keys(dadosLegenda).filter(k => !['legendaPor', 'legendaEm', 'status'].includes(k));
    const conteudoIgual = camposConteudo.every(c => c === 'publicacaoStokki' ? JSON.stringify(atual[c]?.selecionadas) === JSON.stringify(dadosLegenda[c]?.selecionadas) : s(atual[c]) === s(dadosLegenda[c]));
    if (atual.status !== 'aguardando_legenda') {
      if (POSTERIORES.includes(s(atual.status)) && conteudoIgual) return { schema: 1, estado: 'idempotente', camposConteudo, dadosLegenda };
      throw falha('A postagem já avançou para ' + s(atual.status || 'outra etapa') + ' e não será regredida.');
    }
    tx.update(postagemRef, dadosLegenda);
    if (videoRef && !postagemPreferida) tx.update(videoRef, { postagemId: id });
    return { schema: 1, estado: 'gravado', camposConteudo, dadosLegenda };
  });
}
