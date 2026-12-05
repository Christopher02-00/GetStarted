// CP276 (29/11/2026, Chris: "três ciclos aparecem como 'em ajuste' e a leitura devolve 'Inclua a preparação deste cliente/mês antes
// da criação' … encerrar esses 3 do jeito certo (sem apagar histórico) e o site não deixar mais um ciclo ficar preso assim").
// Mês anterior ao processo novo (sem `planejamento_social_i155/<ciclo>` incluído e sem `continuidade_calendarios_i164/<ciclo>`) não abre
// em nenhum leitor do editor (fontesTx). Quando ele estava marcado como em ajuste, ficava preso para sempre.
// 1) `ajuste_mes_antigo_encerrar_cp276` (só o Chris): no mesmo formato do CP274/CP143, cancela os pedidos do mês ainda abertos, cancela o
//    aviso do cliente e o atalho, e arquiva a marca do mês guardando a anterior em `anteriorCp276`. Nada é apagado. Idempotente.
// 2) `mesAbreNoEditorCp276` é a guarda que os escritores usam antes de marcar um mês como em ajuste.
// CP304 (05/12/2026, Chris: Divina 2027-01): mês COM preparação que ficou sem nenhum conteúdo ativo (todos retirados/excluídos com
//    histórico) e a Amanda devolveu pedindo para excluir o mês inteiro. Não há o que ajustar nem reenviar, e a preparação com documento
//    único não pode ser retirada do ciclo. A mesma ação passa a encerrar esse mês (arquivado, motivo próprio, `mesVazioCp304`).
import {validarContaEsperadaI165} from './intencao-operacao.mjs';
import {exigirI165,idFisicoI165} from './lib/gs-contexto-operacional-i165.mjs';
import {envelopeCentralR80} from './codec-central-r80.mjs';
import {mesDoItemCalendario} from './lib/guardas-stokki-i165.mjs';

export const ACAO_ENCERRAR_MES_ANTIGO_CP276 = 'ajuste_mes_antigo_encerrar_cp276';
export const ACOES_MES_ANTIGO_CP276 = Object.freeze([ACAO_ENCERRAR_MES_ANTIGO_CP276]);
export const ESTADOS_AJUSTE_CP276 = Object.freeze(['ajuste_interno', 'aguardando_interna', 'aprovado_interno']);
export const MOTIVO_CP276 = 'Mês anterior ao processo atual (sem preparação nem continuidade); ajuste encerrado pelo Chris.';
export const MOTIVO_VAZIO_CP304 = 'Mês sem nenhum conteúdo ativo (todos retirados com histórico); encerrado pelo Chris.';
export const ativosNoMesCp304 = (cal, competencia) => ((cal && cal.items) || []).filter(it => it && it.excluido !== true && it.retirado !== true && mesDoItemCalendario(cal, it) === competencia).length;
const CICLO = /^(20\d{2}-(0[1-9]|1[0-2]))__([a-z0-9][a-z0-9._-]{0,119})$/;
const e = (ok, msg) => exigirI165(ok, 'cp276', msg);

/** O mês pode ser aberto no editor? (preparação do processo novo incluída, ou continuidade adotada) */
export async function mesAbreNoEditorCp276(db, tx, ciclo) {
  const [p, c] = await Promise.all([tx.get(db.doc('planejamento_social_i155/' + ciclo)), tx.get(db.doc('continuidade_calendarios_i164/' + ciclo))]);
  return (p.exists && p.data()?.incluido === true) || c.exists;
}

export async function operarMesAntigoCp276(db, auth, d, {agora = new Date()} = {}) {
  e(ACOES_MES_ANTIGO_CP276.includes(d?.acao), 'Ação desconhecida.');
  const permitidas = ['acao', 'uidEsperado', 'atorRealEsperado', 'papelOperado', 'sessao', 'ciclo', 'operacao'];
  e(Object.keys(d).every(k => permitidas.includes(k)), 'O pedido tem campos que esta ação não aceita.');
  const ator = validarContaEsperadaI165(auth, d);
  e(ator.papel === 'Chris' && ator.real === 'Chris', 'Encerrar o ajuste de um mês antigo pertence somente ao Chris.');
  const m = CICLO.exec(String(d.ciclo || ''));
  e(!!m, 'Ciclo inválido.');
  e(idFisicoI165(d.operacao), 'Confira a mesma tentativa.');
  const [, competencia, , cliente] = m, ciclo = d.ciclo;
  const calRef = db.doc('calendarios/' + cliente);
  return envelopeCentralR80(await db.runTransaction(async tx => {
    const [cs, abre] = await Promise.all([tx.get(calRef), mesAbreNoEditorCp276(db, tx, ciclo)]);
    e(cs.exists, 'Calendário não encontrado.');
    const cal = cs.data() || {}, marca = (cal.aprovacaoMeses || {})[competencia] || null, em = agora.toISOString();
    const vazioCp304 = abre && ativosNoMesCp304(cal, competencia) === 0;
    e(!abre || vazioCp304, 'Este mês tem conteúdos: abra e resolva o ajuste no editor.');
    if (marca?.status === 'arquivado' && marca.anteriorCp276) return {schema: 1, estado: 'ja_encerrado', ciclo, pedidosCancelados: [], marca};
    e(marca && ESTADOS_AJUSTE_CP276.includes(marca.status), 'Este mês não está em ajuste. Nada foi alterado.');
    const meta = p => ({schema: 1, estado: 'cancelado', ciclo, demandaId: String(p.demandaId || ''), operationId: String(p.operationId || ''), itemId: String(p.itemId || ''),
      motivo: vazioCp304 ? MOTIVO_VAZIO_CP304 : MOTIVO_CP276, por: 'Chris', atorReal: ator.real, uid: ator.uid, em, operacao: d.operacao, cp276: true});
    const mapa = {...(cal.pedidosAjusteClienteI71 || {})}, cancelados = [];
    for (const [k, p] of Object.entries(mapa)) {
      if (!p || p.competencia !== competencia || p.cancelamentoCp143) continue;
      mapa[k] = {...p, cancelamentoCp143: meta({...p, operationId: p.operationId || k})}; cancelados.push(k);
    }
    const avisos = await Promise.all(cancelados.map(k => tx.get(db.doc('avisos_do_cliente/' + k))));
    const patch = {updatedAt: em};
    if (cancelados.length) patch.pedidosAjusteClienteI71 = mapa;
    const atalho = cal.pedidoAjusteCliente;
    if (atalho && atalho.competencia === competencia && !atalho.cancelamentoCp143) patch.pedidoAjusteCliente = {...atalho, cancelamentoCp143: meta(atalho)};
    patch['aprovacaoMeses.' + competencia] = {...marca, status: 'arquivado', arquivamentoManual: true, por: 'Chris', em, motivoArquivamento: vazioCp304 ? MOTIVO_VAZIO_CP304 : MOTIVO_CP276, ...(vazioCp304 ? {mesVazioCp304: true} : {}),
      anteriorCp276: {status: marca.status, por: marca.por || '', em: marca.em || '', motivoAjuste: marca.motivoAjuste || '', pedidoAjusteOperationId: marca.pedidoAjusteOperationId || ''}};
    avisos.forEach((a, i) => { if (a.exists && a.data().cancelado !== true) tx.update(a.ref, {cancelado: true, cancelamentoCp143: meta(mapa[cancelados[i]])}); });
    tx.update(calRef, patch);
    return {schema: 1, estado: 'encerrado', ciclo, pedidosCancelados: cancelados, marca: patch['aprovacaoMeses.' + competencia]};
  }));
}
