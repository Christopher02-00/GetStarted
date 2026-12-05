/* CP300 (05/12/2026, Chris — enxugar firestore.rules, parte 5b). A conferência de legendas (escritorio.html) deixa de gravar `postagens`
   direto da tela, com as MESMAS conferências e os MESMOS campos:
   - salvarReferenciaLegendasI78 → postagem_referencia_legenda_cp300 (ligar/desligar o conteúdo do calendário pela fila);
   - salvarReparoLegendaI79      → postagem_reparo_legenda_cp300 (corrigir ou revisar a legenda já salva).
   A postagem precisa estar exatamente como a pessoa abriu (mesma assinatura da tela). A conferência das linhas do calendário
   (assinatura da linha e origem do texto) continua na tela, logo antes da chamada; aqui confirmamos que o item continua único e ativo.
   As funções puras (prepararReparoI79, exigirLegendaI79, pendenciaAgendadaI90, Stokki alterar/REDES) são cópias idênticas às da tela. */
import { FieldValue } from 'firebase-admin/firestore';
import { exigirI165 } from './lib/gs-contexto-operacional-i165.mjs';
import { identidadeTokenI165 } from './contexto.mjs';
import { fonteFisicaClienteR4, familiaZeissR4, mesDoItemCalendario } from './lib/guardas-stokki-i165.mjs';
import { exigirLegendaI79, prepararReparoI79, pendenciaAgendadaI90 } from './lib/gs-legenda-qualidade-i79.mjs';
import * as stokki from './lib/stokki-publicacao.mjs';
import GetEmpresasOtavioI144 from './lib/empresas-cp101-i165.mjs';
import { jsonEstavelCp299 } from './postagens-legenda-cp299.mjs';

export const ACOES_CONFERENCIA_LEGENDAS_CP300 = Object.freeze(['postagem_referencia_legenda_cp300', 'postagem_reparo_legenda_cp300']);
const PAPEIS = ['Fernanda', 'Gabrielle', 'Cecília', 'Amanda', 'Chris'];
const EDITAVEIS = new Set(['aguardando_legenda', 'aguardando_agendamento', 'agendado']);
const PLATAFORMAS = ['legendaYoutube', 'legendaLinkedin', 'legendaInstagram', 'legendaTiktok'];
const APELIDOS = { zeens: 'zeiss', 'otica-visao-araucaria': 'zeiss', 'master-chefe': 'master-chef', 'master-chef-pizzaria': 'master-chef', emanuelle: 'emanuelle-bernaski-nutri', 'cliente-rodrigo': 'rodrigo' };
const falha = msg => Object.assign(new Error(msg), { code: 'cp300/recusa' });
const s = v => String(v ?? '');
const ID = /^[A-Za-z0-9_.:-]{1,200}$/;
function slugClienteCanonico(slug) {
  let atual = s(slug).trim(); if (familiaZeissR4(atual)) atual = atual.toLowerCase();
  const vistos = new Set(); while (APELIDOS[atual] && !vistos.has(atual)) { vistos.add(atual); atual = APELIDOS[atual]; }
  return atual;
}
function exigirClienteOperacionalR4(id, dados) {
  const fisico = familiaZeissR4(id) ? s(id).trim().toLowerCase() : s(id);
  if (!fonteFisicaClienteR4(fisico, dados)) throw falha('Este registro pertence a um cadastro histórico ou tem identidade divergente. A cliente ativa é Zeiss. Nenhum dado foi transferido; confira o vínculo exato antes de continuar.');
}

export async function operarConferenciaLegendasCp300(db, auth, dados, { agora = new Date() } = {}) {
  const acao = s(dados?.acao);
  const ator = identidadeTokenI165(auth, dados?.papelOperado || undefined, 'cp300');
  exigirI165(PAPEIS.includes(ator.papel), 'cp300/papel', 'Perfil somente para consulta.');
  const id = s(dados?.postagemId).trim(), op = s(dados?.operacaoId).trim(), assinaturaInicial = s(dados?.assinaturaInicial);
  exigirI165(ID.test(id) && /^[A-Za-z0-9_-]{8,80}$/.test(op) && assinaturaInicial, 'cp300/entrada', 'Reabra a conferência antes de confirmar.');
  const ref = db.doc('postagens/' + id), em = agora.toISOString();

  if (acao === 'postagem_referencia_legenda_cp300') {
    const linha = dados?.linha && typeof dados.linha === 'object' ? dados.linha : null, clienteFoto = s(dados?.clienteCanonico);
    return db.runTransaction(async tx => {
      const snap = await tx.get(ref); if (!snap.exists) throw falha('Postagem não encontrada.');
      const p = { ...snap.data(), id };
      if (p.referenciaLegendaOperacaoI78 === op) return { schema: 1, estado: 'idempotente' };
      if (jsonEstavelCp299(p) !== assinaturaInicial) throw falha('Esta postagem mudou em outra tela. Atualize a conferência antes de confirmar. Nada foi sobrescrito.');
      exigirClienteOperacionalR4(p.cliente, p);
      if (p.excluido === true || !EDITAVEIS.has(p.status) || p.calendarItemId) throw falha('A etapa ou ligação original desta postagem não permite esta mudança.');
      if (slugClienteCanonico(p.cliente) !== clienteFoto) throw falha('O cliente da postagem mudou.');
      let nova = null;
      if (linha) {
        exigirI165(ID.test(s(linha.calendarId)) && /^\d{4}-(0[1-9]|1[0-2])$/.test(s(linha.competencia)) && s(linha.itemId), 'cp300/entrada', 'Escolha um conteúdo identificado.');
        const cal = await tx.get(db.doc('calendarios/' + s(linha.calendarId)));
        const itens = cal.exists && slugClienteCanonico(cal.id) === clienteFoto && fonteFisicaClienteR4(cal.id, cal.data())
          ? (cal.data().items || []).filter(i => i && i.excluido !== true && i.arquivado !== true && s(i.itemId) === s(linha.itemId) && mesDoItemCalendario(cal.data(), i) === s(linha.competencia)) : [];
        if (itens.length !== 1 || itens[0].origemAgendamentoManualV118 === true) throw falha('O conteúdo do calendário mudou ou tem identificação ambígua. Atualize a conferência antes de confirmar.');
        nova = { ...GetEmpresasOtavioI144.conferir(clienteFoto, p, { ...linha, ...(itens[0].empresaOtavio ? { empresaOtavio: itens[0].empresaOtavio } : {}) }), calendarId: s(linha.calendarId), competencia: s(linha.competencia), itemId: s(linha.itemId),
          cliente: clienteFoto, tituloNoMomento: s(linha.titulo), confirmadoPor: ator.real, em, operacaoId: op };
      }
      tx.update(ref, { referenciaLegendaI78: nova || FieldValue.delete(), referenciaLegendaOperacaoI78: op,
        historicoReferenciasLegendaI78: FieldValue.arrayUnion({ operacaoId: op, em, por: ator.real, perfil: ator.papel, antes: p.referenciaLegendaI78 || null, depois: nova }) });
      return { schema: 1, estado: 'gravado' };
    });
  }

  if (acao === 'postagem_reparo_legenda_cp300') {
    const textos = dados?.textos && typeof dados.textos === 'object' ? Object.fromEntries(Object.entries(dados.textos).map(([k, v]) => [s(k), s(v)])) : {};
    const revisaoI106 = dados?.revisaoI106 === true;
    return db.runTransaction(async tx => {
      const snap = await tx.get(ref); if (!snap.exists) throw falha('Postagem não encontrada.');
      const p = { ...snap.data(), id };
      if (p.reparoLegendaOperacaoI79 === op) return { schema: 1, estado: 'idempotente' };
      if (jsonEstavelCp299(p) !== assinaturaInicial) throw falha('A postagem mudou em outra tela. Seu texto foi mantido. Reabra a conferência antes de salvar.');
      exigirClienteOperacionalR4(p.cliente, p);
      const usaStokki = stokki.usaFluxo(p);
      let patch;
      try {
        if (revisaoI106) {
          if (p.excluido || !['aguardando_agendamento', 'agendado'].includes(p.status)) throw falha('Esta etapa não permite revisar o texto.');
          if (usaStokki && ['Fernanda', 'Gabrielle'].includes(ator.papel) && !pendenciaAgendadaI90(p)) throw falha('Na Stokki já encaminhada, Amanda ou Cecília confere as legendas por plataforma.');
          const campos = usaStokki ? stokki.REDES.filter(r => p.publicacaoStokki.selecionadas.includes(r.id) && !p.publicacaoStokki.redes[r.id]?.retirada).map(r => r.campo) : ['legenda', ...PLATAFORMAS.filter(k => s(p[k]).trim())];
          if (Object.keys(textos).length !== campos.length || Object.keys(textos).some(k => !campos.includes(k))) throw falha('Confira todas as legendas deste material.');
          patch = Object.fromEntries(campos.map(k => [k, exigirLegendaI79(textos[k])]));
        } else patch = prepararReparoI79(p, textos, { papel: ator.papel });
        if (usaStokki && ['Fernanda', 'Gabrielle'].includes(ator.papel)) {
          if (!pendenciaAgendadaI90(p)) throw falha('Esta postagem não possui legenda pendente após agendamento.');
          const primeira = stokki.REDES.find(r => r.id === p.publicacaoStokki.selecionadas[0]);
          if (primeira && patch[primeira.campo]) patch.legenda = patch[primeira.campo];
          if (ator.real === 'Chris') patch.publicacaoStokki = { ...p.publicacaoStokki, revisao: p.publicacaoStokki.revisao + 1, operacaoId: op, por: ator.real, em };
        } else if (usaStokki) {
          let atual = { ...p }; const total = {}, historicos = [];
          for (const [campo, texto] of Object.entries(patch)) {
            const rede = stokki.REDES.find(r => r.campo === campo); if (!rede) throw falha('Plataforma não identificada.');
            const resultado = stokki.alterar(atual, { tipo: 'corrigir_legenda', rede: rede.id, texto, motivo: 'Conferência de legenda pendente', operacaoId: op }, { papel: ator.papel, ator: ator.real, em });
            atual = { ...atual, ...resultado.patch, publicacaoStokki: { ...resultado.patch.publicacaoStokki, revisao: p.publicacaoStokki.revisao } };
            Object.assign(total, resultado.patch); historicos.push(resultado.historico);
          }
          patch = { ...total, publicacaoStokki: { ...total.publicacaoStokki, revisao: p.publicacaoStokki.revisao + 1 }, historico: FieldValue.arrayUnion(...historicos) };
          for (const campo of ['status', 'dataAgendada', 'horaAgendada', 'confirmacaoPostagemCriada', 'postadoEm', 'postadoPor']) delete patch[campo];
        }
      } catch (e) { if (e?.code === 'cp300/recusa') throw e; throw falha(e?.message || 'Confira as legendas.'); }
      tx.update(ref, { ...patch, legendaPor: ator.real, legendaEm: em, reparoLegendaOperacaoI79: op,
        historicoReparosLegendaI79: FieldValue.arrayUnion({ operacaoId: op, em, por: ator.real, perfil: ator.papel, antes: Object.fromEntries(Object.keys(textos).map(k => [k, p[k] || ''])), depois: textos }) });
      return { schema: 1, estado: 'gravado' };
    });
  }
  throw falha('Ação desconhecida.');
}
