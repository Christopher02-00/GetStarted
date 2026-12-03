/* CP290 (03/12/2026, Chris — Dom Carv): cliente que saiu fica com mês liberado DEPOIS do último mês pago (sem pagamento e sem
   conteúdo) e o editor não abre mais o cliente (fora da carteira). Esta ação, só do Chris, retira os conteúdos ativos desse mês
   (excluido:true com o motivo, texto preservado) e esvazia o retrato liberado; a cópia do Portal (calendarios_cliente) se atualiza
   pelo gatilho de sempre (CP200). Recusa: cliente ativo, mês pago, conteúdo gravado/agendado/postado, vídeo ou postagem ligados. */
import {exigirI165} from './lib/gs-contexto-operacional-i165.mjs';
import {identidadeTokenI165} from './contexto.mjs';

export const ACOES_SAIDA_CP290 = Object.freeze(['cliente_saida_zerar_mes_cp290']);
const FINAIS = ['postado', 'cancelada_manual', 'arquivada_sem_postagem', 'cancelada_video_trafego'];

export async function operarSaidaZerarMesCp290(db, auth, dados, { agora = new Date() } = {}) {
  const ator = identidadeTokenI165(auth, 'Chris', 'cp290');
  exigirI165(ator.real === 'Chris' && ator.papel === 'Chris', 'cp290/papel', 'Só o Chris zera o mês de um cliente que saiu.');
  const slug = String(dados?.cliente || ''), mes = String(dados?.mes || ''), motivo = String(dados?.motivo || '').trim();
  exigirI165(/^[a-z0-9][a-z0-9-]{1,79}$/.test(slug) && /^20\d{2}-(0[1-9]|1[0-2])$/.test(mes), 'cp290/entrada', 'Confira o cliente e o mês.');
  exigirI165(motivo.length >= 10 && motivo.length <= 300, 'cp290/motivo', 'Escreva o motivo (10 a 300 caracteres).');
  const em = agora.toISOString();
  return db.runTransaction(async tx => {
    const [ctS, calS] = await Promise.all([tx.get(db.doc('contratos_cliente/' + slug)), tx.get(db.doc('calendarios/' + slug))]);
    const ct = ctS.data();
    exigirI165(ctS.exists && ct.status === 'encerrado' && ct.excluido !== true, 'cp290/cliente-ativo', 'O contrato deste cliente não está encerrado. Use a retirada normal pelo editor.');
    const ultimo = String(ct.ultimaCompetenciaPagamento || '');
    exigirI165(/^20\d{2}-(0[1-9]|1[0-2])$/.test(ultimo) && mes > ultimo, 'cp290/mes-pago', `Este mês foi pago (último mês pago: ${ultimo || 'não informado'}). Só os meses depois da saída podem ser zerados.`);
    exigirI165(calS.exists, 'cp290/sem-calendario', 'Este cliente não tem calendário.');
    const cal = calS.data(), marca = cal.aprovacaoMeses?.[mes] || null;
    const alvo = (cal.items || []).filter(i => i && i.mes === mes && i.excluido !== true && i.retirado !== true);
    const retratoAntes = Array.isArray(marca?.retratoLiberadoV115?.items) ? marca.retratoLiberadoV115.items.length : 0;
    if (!alvo.length && !retratoAntes) return { schema: 1, estado: 'ja_zerado', cliente: slug, mes, retirados: 0 };
    const presos = alvo.filter(i => i.gravado === true || i.posted === true || i.agendado === true);
    exigirI165(!presos.length, 'cp290/conteudo-em-producao', 'Há conteúdo gravado, agendado ou postado neste mês (dias ' + presos.map(i => i.day).join(', ') + '). Resolva esses antes.');
    const ids = new Set(alvo.map(i => i.itemId).filter(Boolean));
    const [vs, ps] = await Promise.all([tx.get(db.collection('videos_producao').where('cliente', '==', slug)), tx.get(db.collection('postagens').where('cliente', '==', slug))]);
    const videos = vs.docs.filter(d => d.data().excluido !== true && ids.has(d.data().calendarItemId)).map(d => d.id);
    const posts = ps.docs.filter(d => d.data().excluido !== true && !FINAIS.includes(d.data().status) && ids.has(d.data().calendarItemId)).map(d => d.id);
    exigirI165(!videos.length && !posts.length, 'cp290/ligados', `Há ${videos.length} vídeo(s) e ${posts.length} postagem(ns) ligados a este mês. Cancele com histórico antes de zerar.`);
    const reg = { schema: 1, motivo, por: 'Chris', uid: ator.uid, em };
    const items = (cal.items || []).map(i => (i && i.mes === mes && i.excluido !== true && i.retirado !== true) ? { ...i, excluido: true, excluidoPor: 'Chris', excluidoEm: em, motivoExclusao: motivo, saidaClienteCp290: reg } : i);
    const patch = { items, updatedAt: em };
    if (marca) patch[`aprovacaoMeses.${mes}`] = { ...marca, ...(marca.retratoLiberadoV115 ? { retratoLiberadoV115: { ...marca.retratoLiberadoV115, mes, items: [] } } : {}), saidaClienteCp290: { ...reg, itensRetirados: alvo.map(i => i.itemId || ''), retratoAntes } };
    tx.update(calS.ref, patch);
    return { schema: 1, estado: 'zerado', cliente: slug, mes, retirados: alvo.length, dias: alvo.map(i => i.day), retratoAntes };
  });
}
