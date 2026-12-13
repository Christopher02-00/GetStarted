// J162 — CP304 (05/12/2026, Chris: Divina Cantina 2027-01). Mês COM preparação (ciclo incluído, documento único) que ficou com 0
// conteúdos (todos retirados com histórico) e a Amanda devolveu pedindo para excluir o mês inteiro: ficava em "ajuste_interno" para
// sempre e o aviso "Ajustes do calendário" nunca saía do Início do Chris. O ciclo com documento único não pode ser retirado da preparação.
// Esperado (servidor real, ação `ajuste_mes_antigo_encerrar_cp276`):
//  1. Com 1 conteúdo ativo no mês, o Chris é recusado (o ajuste se resolve no editor).
//  2. Com 0 conteúdos ativos, o Chris encerra: mês `arquivado` com `mesVazioCp304`, motivo próprio, retorno da Amanda guardado em
//     `anteriorCp276`; os conteúdos retirados continuam com o texto; outro mês intacto.
//  3. Repetir não muda nada.
//  4. A Amanda não encerra.
//  5. A preparação mostra o mês como encerrado (sem etapa nem responsável), então ele sai das próximas ações.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RAIZ, PROJETO } from '../lib/emulador.mjs';
import { mesEnsaio } from '../lib/meses.mjs';
export const id = 'J162';
export const nome = 'Mês com preparação e sem conteúdos: o Chris encerra (arquivado) sem apagar nada';
const CLI = 'j162-vazio', MES = mesEnsaio(3), OUTRO = mesEnsaio(2), CICLO = `${MES}__${CLI}`;
const EMAILS = { Chris: 'christopherveloso0@gmail.com', Amanda: 'amandachamorrosm@gmail.com' };
const MOTIVO = 'O calendário de março deverá ser excluído inteiro (J162)';

export async function executar({ amb, seed, registrar }) {
  const p = amb.portas, t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const codec = await import(pathToFileURL(path.join(RAIZ, 'functions-get/codec-central-r80.mjs')).href);
  const contas = {};
  async function entrar(pessoa) {
    if (contas[pessoa]) return contas[pessoa];
    const email = EMAILS[pessoa], token = JSON.stringify({ sub: 'ensaio-' + email.replace(/[^a-z0-9]/gi, '-'), email, email_verified: true, name: pessoa });
    const r = await fetch(`http://127.0.0.1:${p.auth}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=fake-api-key`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postBody: 'id_token=' + encodeURIComponent(token) + '&providerId=google.com', requestUri: 'http://localhost', returnSecureToken: true }) });
    const j = await r.json(); if (!j.idToken) throw new Error('login ' + pessoa);
    return contas[pessoa] = { idToken: j.idToken, uid: j.localId };
  }
  async function chamar(pessoa, operacao) {
    const c = await entrar(pessoa);
    const r = await fetch(`http://127.0.0.1:${p.functions}/${PROJETO}/southamerica-east1/programacaoIndependenteGetI165`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.idToken },
      body: JSON.stringify({ data: { acao: 'ajuste_mes_antigo_encerrar_cp276', ciclo: CICLO, operacao, uidEsperado: c.uid, atorRealEsperado: pessoa, papelOperado: pessoa, sessao: 'ensaio_j162_' + pessoa } }) });
    const j = await r.json(); if (j.error) return { erro: String(j.error.message || JSON.stringify(j.error)).slice(0, 160) };
    return codec.abrirEnvelopeCentralR80(j.result);
  }
  const item = (n, extra = {}) => ({ itemId: 'calitem_j162_' + n, name: 'Conteúdo ' + n + ' J162', desc: 'Roteiro ' + n + ' preservado', mes: MES, day: n, ...extra });
  const retirado = n => item(n, { excluido: true, excluidoPor: 'Chris', motivoExclusao: 'retirada aprovada', retiradaCp219: { schema: 1 } });
  const calendario = itens => ({ client: 'Cliente J162', updatedAt: '2026-11-30T12:00:00.000Z', planejamentoBasesI155: { [MES]: 'doc_j162' },
    items: [...itens, { itemId: 'calitem_j162_fev', name: 'Fevereiro J162', mes: OUTRO, day: 3 }],
    aprovacaoMeses: { [MES]: { status: 'ajuste_interno', mes: MES, por: 'Amanda', em: '2026-11-30T12:54:33.889Z', motivoAjuste: MOTIVO }, [OUTRO]: { status: 'liberado', mes: OUTRO, por: 'Amanda', em: '2026-11-20T10:00:00.000Z' } } });
  const D = 'doc_j162', H = 'a'.repeat(64), EM = '2026-11-22T10:54:43.095Z';
  const baseUnica = { schema: 1, modo: 'documento_unico_cp183', ciclo: CICLO, cliente: CLI, competencia: MES, empresaOtavio: '', documentoId: D, versao: 1, hashTexto: H, arquivoId: 'arq_' + 'b'.repeat(64), hashArquivo: 'b'.repeat(64),
    bytes: 1000, mime: 'text/markdown', autorUid: 'u-j162', autorNome: 'Chris', confirmadoUid: 'u-j162', confirmadoPor: 'Chris', perfilConfirmacao: 'Amanda', confirmadoEm: EM, operacao: 'op-j162', adotadoUid: 'u-j162', adotadoPor: 'Chris',
    perfilAdocao: 'Amanda', adotadoEm: EM, infoCliente: { existe: false }, assinaturaBase: 'c'.repeat(64) };
  const ciclo = { schema: 1, cliente: CLI, clienteNome: 'Cliente J162', competencia: MES, incluido: true, revisao: 6, acao: 'devolvido_revisao', agenda: {},
    criacao: { base: D, por: 'Chris', pecas: [], rodada: 2, enviadoRevisao: false, fonteBaseCp183: 'c'.repeat(64), retornoMotivo: MOTIVO },
    documentos: { materiais: { campanha__geral: D }, confirmacoes: { campanha__geral: { id: D, por: 'Chris', perfil: 'Amanda', em: EM } }, consolidado: D, consolidadoEnviado: D, baseDocumentoUnicoCp183: baseUnica } };
  try {
    await seed.set('planejamento_social_i155', CICLO, ciclo);

    // 1) com conteúdo ativo
    await seed.set('calendarios', CLI, calendario([item(1), retirado(2)]));
    await amb.aguardarFunctionsOciosas?.();
    const r1 = await chamar('Chris', 'ensaio_j162_com_conteudo');
    const m1 = (await seed.get('calendarios', CLI))?.aprovacaoMeses?.[MES];
    fim('1 Com 1 conteúdo ativo, o Chris é recusado (resolve no editor)', !!r1?.erro && m1?.status === 'ajuste_interno', r1?.erro || r1?.estado);

    // 2) todos retirados
    await seed.set('calendarios', CLI, calendario([retirado(1), retirado(2)]));
    await amb.aguardarFunctionsOciosas?.();
    const rA = await chamar('Amanda', 'ensaio_j162_amanda');
    const r2 = await chamar('Chris', 'ensaio_j162_encerrar');
    const cal = await seed.get('calendarios', CLI), m = cal?.aprovacaoMeses?.[MES] || {};
    const itensMes = (cal?.items || []).filter(i => i.mes === MES);
    fim('2 Sem conteúdos: o Chris encerra (arquivado, retorno guardado, conteúdos retirados com o texto, outro mês intacto)',
      r2?.estado === 'encerrado' && m.status === 'arquivado' && m.mesVazioCp304 === true && m.arquivamentoManual === true && /sem nenhum conteúdo ativo/.test(m.motivoArquivamento || '')
        && m.anteriorCp276?.status === 'ajuste_interno' && m.anteriorCp276?.motivoAjuste === MOTIVO && itensMes.length === 2 && itensMes.every(i => i.excluido === true && /preservado/.test(i.desc))
        && cal?.aprovacaoMeses?.[OUTRO]?.status === 'liberado',
      `${r2?.estado || r2?.erro} · mês ${m.status} · vazio ${m.mesVazioCp304} · anterior ${m.anteriorCp276?.status} · itens ${itensMes.length} · fev ${cal?.aprovacaoMeses?.[OUTRO]?.status}`);

    // 3) repetir
    const antes = JSON.stringify(m);
    const r3 = await chamar('Chris', 'ensaio_j162_repetir');
    const depois = JSON.stringify((await seed.get('calendarios', CLI))?.aprovacaoMeses?.[MES]);
    fim('3 Repetir não muda nada', r3?.estado === 'ja_encerrado' && antes === depois, `${r3?.estado || r3?.erro} · marca ${antes === depois ? 'igual' : 'MUDOU'}`);

    // 4) Amanda
    fim('4 A Amanda não encerra', !!rA?.erro, rA?.erro || rA?.estado);

    // 5) preparação
    const plan = await import(pathToFileURL(path.join(RAIZ, 'functions-get/central/lib/gs-planejamento-social-i155.mjs')).href);
    const preso = plan.situacaoCalendarioI164({ id: CICLO, ...ciclo }, calendario([retirado(1), retirado(2)]));
    const s = plan.situacaoCalendarioI164({ id: CICLO, ...ciclo }, await seed.get('calendarios', CLI));
    fim('5 A preparação mostra o mês encerrado, sem etapa nem responsável', preso.estado === 'ajuste_interno' && preso.pessoa === 'Chris' && s.estado === 'arquivado' && s.etapa === '' && s.pessoa === '' && /encerrado/.test(s.titulo), `antes ${preso.estado}/${preso.pessoa} · depois ${s.estado} · ${s.titulo} · etapa "${s.etapa}" · pessoa "${s.pessoa}"`);
  } catch (e) { fim('execução', false, String(e).replace(/\s+/g, ' ').slice(0, 300)); }
  finally { const c = await seed.get('planejamento_social_i155', CICLO); if (c) { const { id: _i, ...d } = c; await seed.set('planejamento_social_i155', CICLO, { ...d, incluido: false }); } }
}
