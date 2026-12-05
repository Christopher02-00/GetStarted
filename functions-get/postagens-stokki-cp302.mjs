/* CP302 (05/12/2026, Chris — enxugar firestore.rules, parte 6b). Ações da Stokki por plataforma pelo caminho antigo (escritorio.html,
   salvarAcaoStokkiI30 — usado só quando a programação nova está desligada) deixam de gravar `postagens` direto da tela e passam pelo
   servidor, com as MESMAS conferências: assinatura da postagem igual à aberta, vídeo aprovado e vinculado, identidade V118, cadastro
   operacional da Stokki para agendar/restaurar/desfazer/adicionar/definir redes, item exato do calendário e ocupação do vídeo quando a
   conclusão muda. A regra da ação é a função `alterar` do módulo da Stokki, cópia idêntica à da tela. */
import { FieldValue } from 'firebase-admin/firestore';
import { exigirI165 } from './lib/gs-contexto-operacional-i165.mjs';
import { identidadeTokenI165 } from './contexto.mjs';
import { mesDoItemCalendario } from './lib/guardas-stokki-i165.mjs';
import { confirmarIdentidadeCalendarioVideoPostagemV118 } from './lib/guardas-agendamento-cp101-i165.mjs';
import * as stokki from './lib/stokki-publicacao.mjs';
import { clientePermiteReagendarR5Cp298 } from './postagens-publicacao-cp298.mjs';

export const ACOES_STOKKI_CP302 = Object.freeze(['postagem_acao_stokki_cp302']);
const s = v => String(v ?? '');
const falha = msg => Object.assign(new Error(msg), { code: 'cp302/recusa' });
const ID = /^[A-Za-z0-9_.:-]{1,200}$/;

export async function operarStokkiCp302(db, auth, dados, { agora = new Date() } = {}) {
  const ator = identidadeTokenI165(auth, dados?.papelOperado || undefined, 'cp302');
  exigirI165(['Amanda', 'Cecília', 'Chris'].includes(ator.papel), 'cp302/papel', 'Papel sem acesso a esta operação.');
  const id = s(dados?.postagemId).trim(), assinaturaInicial = s(dados?.assinaturaInicial);
  const acao = dados?.acaoStokki && typeof dados.acaoStokki === 'object' ? dados.acaoStokki : null;
  exigirI165(ID.test(id) && assinaturaInicial && acao && s(acao.tipo) && /^[A-Za-z0-9_-]{8,100}$/.test(s(acao.operacaoId)), 'cp302/entrada', 'Reabra esta publicação.');
  const ref = db.doc('postagens/' + id), em = agora.toISOString();
  return db.runTransaction(async tx => {
    const ps = await tx.get(ref); if (!ps.exists) throw falha('A postagem não existe mais.');
    const p = { ...ps.data(), id };
    if (p.publicacaoStokki?.operacaoId === acao.operacaoId) return { schema: 1, estado: 'idempotente' };
    if (stokki.assinatura(p) !== assinaturaInicial) throw falha('A publicação mudou em outra aba. Reabra para conferir os dados atuais; nada foi sobrescrito.');
    const vr = p.videoId ? db.doc('videos_producao/' + s(p.videoId)) : null;
    const vs = vr ? await tx.get(vr) : null, v = vs?.exists ? vs.data() : null;
    if (vr && (!v || v.excluido === true || v.cliente !== 'stokki' || v.postagemId !== p.id || v.clienteAprovou !== true || !['aprovado', 'finalizado'].includes(v.status))) throw falha('O vídeo não está mais aprovado e vinculado a esta postagem.');
    if (!vr && p.origemManual !== true) throw falha('Origem da postagem não confirmada.');
    const identidade = v ? confirmarIdentidadeCalendarioVideoPostagemV118(p, v) : { estado: 'manual', moderna: false, slug: 'stokki' };
    if (v && !['moderna', 'legado'].includes(identidade.estado)) throw falha('A identidade do calendário mudou; nada foi associado por título.');
    if (identidade.moderna && identidade.slug !== 'stokki') throw falha('O vínculo aponta para outro cliente. Nenhum calendário foi alterado.');
    if (['agendar', 'restaurar', 'desfazer_publicacao', 'adicionar', 'definir_redes'].includes(acao.tipo)) {
      const cfg = await tx.get(db.doc('clientes_config/stokki'));
      if (!cfg.exists || !clientePermiteReagendarR5Cp298(cfg.data(), stokki.horarioBrasilia(agora).slice(0, 10), 'stokki')) throw falha('O cadastro operacional da Stokki precisa de conferência. Amanda ou Chris pode conferir em Central de Clientes → Confirmar cadastro operacional. Sua data digitada foi preservada.');
    }
    let resultado;
    try { resultado = stokki.alterar(p, acao, { papel: ator.papel, ator: ator.real, em }); } catch (e) { throw falha(e?.message || 'A operação não pôde ser aplicada.'); }
    const mudaConclusao = ['postado', 'cancelada_manual'].includes(p.status) !== resultado.concluiu || (p.status === 'postado') !== resultado.publicado;
    let cr = null, items = null;
    if (mudaConclusao && identidade.moderna) {
      cr = db.doc('calendarios/' + identidade.slug);
      const ocupacao = await tx.get(db.doc('calendarios_ocupacao/' + identidade.slug + '/competencias/' + identidade.competencia + '/itens/' + identidade.itemId));
      if (!ocupacao.exists || ocupacao.data().videoId !== p.videoId) throw falha('O vínculo preparado não confirma este vídeo como dono do item. Nenhum item foi escolhido por aproximação.');
      const cs = await tx.get(cr);
      if (!cs.exists) throw falha('O calendário canônico não existe mais.');
      const cal = cs.data(); items = (cal.items || []).map(it => it ? { ...it } : it);
      const indices = items.map((it, i) => ({ it, i })).filter(({ it }) => it && it.excluido !== true && it.itemId === identidade.itemId && mesDoItemCalendario(cal, it) === identidade.competencia);
      if (indices.length !== 1 || (indices[0].it.postagemId && s(indices[0].it.postagemId) !== p.id)) throw falha('O item exato do calendário está ausente, duplicado ou vinculado a outra postagem.');
      const { it, i } = indices[0]; items[i] = { ...it, postagemId: p.id, posted: resultado.publicado, agendado: false };
    }
    tx.update(ref, { ...resultado.patch, historico: FieldValue.arrayUnion(resultado.historico) });
    if (cr) tx.update(cr, { items, updatedAt: em });
    if (vr && mudaConclusao) tx.update(vr, { status: resultado.concluiu ? 'finalizado' : 'aprovado', finalizadoEm: resultado.concluiu ? em : '', finalizadoVia: resultado.concluiu ? 'publicacao_stokki_i30' : '' });
    return { schema: 1, estado: 'gravado' };
  });
}
