// J161 — CP302 (05/12/2026, enxugar firestore.rules, parte 6b). As ações da Stokki por plataforma do caminho antigo (usado quando a
// programação nova está desligada) gravam pelo servidor, com as mesmas conferências:
//  1. Cecília define as plataformas de uma postagem manual da Stokki: entra no fluxo por plataforma (versão 1) com a legenda do Instagram.
//  2. Repetir a mesma operação não grava de novo (idempotente).
//  3. Com a postagem diferente da aberta (assinatura antiga), nada é sobrescrito.
//  4. Quem não opera a Stokki (Helo) é recusado.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RAIZ, PROJETO } from '../lib/emulador.mjs';
export const id = 'J161';
export const nome = 'Stokki pelo caminho antigo grava pelo servidor (definir plataformas, idempotência, assinatura, recusa)';
const EMAILS = { 'Cecília': 'vitoriaboaron215@gmail.com', Helo: 'heloisaksc@gmail.com' };
const POST = 'j161-stokki-manual';

export async function executar({ amb, seed, registrar }) {
  const p = amb.portas, t0 = Date.now(), fim = (caso, ok, detalhe) => registrar({ jornada: id, caso, ok: !!ok, ms: Date.now() - t0, detalhe });
  const stokki = await import(pathToFileURL(path.join(RAIZ, 'functions-get/lib/stokki-publicacao.mjs')).href);
  const contas = {};
  async function entrar(pessoa) {
    if (contas[pessoa]) return contas[pessoa];
    const email = EMAILS[pessoa], token = JSON.stringify({ sub: 'ensaio-' + email.replace(/[^a-z0-9]/gi, '-'), email, email_verified: true, name: pessoa });
    const r = await fetch(`http://127.0.0.1:${p.auth}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=fake-api-key`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postBody: 'id_token=' + encodeURIComponent(token) + '&providerId=google.com', requestUri: 'http://localhost', returnSecureToken: true }) });
    const j = await r.json(); if (!j.idToken) throw new Error('login ' + pessoa + ': ' + JSON.stringify(j).slice(0, 200));
    return contas[pessoa] = { idToken: j.idToken, uid: j.localId };
  }
  async function chamar(pessoa, dados) {
    const c = await entrar(pessoa);
    const r = await fetch(`http://127.0.0.1:${p.functions}/${PROJETO}/southamerica-east1/programacaoIndependenteGetI165`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.idToken },
      body: JSON.stringify({ data: { acao: 'postagem_acao_stokki_cp302', ...dados, uidEsperado: c.uid, atorRealEsperado: pessoa, papelOperado: pessoa, sessao: 'ensaio_j161_' + pessoa } }) });
    const j = await r.json(); if (j.error) return { erro: String(j.error.message || JSON.stringify(j.error)).slice(0, 200) };
    return j.result;
  }
  try {
    await seed.set('clientes_config', 'stokki', { modoAprovacaoCliente: 'manual', prazoTacitaHorasUteis: 24, whatsappCobranca: '', excluido: false, clienteInativo: false, tipoEntrega: 'postagem_completa' });
    await seed.set('postagens', POST, { cliente: 'stokki', clienteNome: 'Stokki', titulo: 'Stokki — arte manual J161', origemManual: true, status: 'aguardando_agendamento', legenda: 'Legenda antiga J161.',
      dataAgendada: '', horaAgendada: '', excluido: false, criadoEm: new Date().toISOString() });
    await amb.aguardarFunctionsOciosas?.();
    const antes = await seed.get('postagens', POST);
    const acaoStokki = { tipo: 'definir_redes', operacaoId: 'ensaio-j161-op-0001', motivo: 'Arte manual entra no fluxo por plataforma (J161).', selecionadas: ['instagram'],
      textos: { instagram: 'Controle de estoque sem planilha: a Stokki mostra tudo em tempo real. Peça uma demonstração (J161).' } };
    const assinaturaAntes = stokki.assinatura(antes);

    const r4 = await chamar('Helo', { postagemId: POST, assinaturaInicial: assinaturaAntes, acaoStokki });
    fim('4 Helo não opera a Stokki (recusado)', !!r4?.erro, r4?.erro || r4?.estado);

    const r1 = await chamar('Cecília', { postagemId: POST, assinaturaInicial: assinaturaAntes, acaoStokki });
    const p1 = await seed.get('postagens', POST);
    fim('1 Cecília define as plataformas: entra no fluxo por plataforma com a legenda do Instagram', r1?.estado === 'gravado' && p1?.publicacaoStokki?.versao === 1 && p1.publicacaoStokki.selecionadas?.[0] === 'instagram' && /J161/.test(p1.legendaInstagram || ''),
      `${r1?.estado || r1?.erro} · versão ${p1?.publicacaoStokki?.versao} · redes ${(p1?.publicacaoStokki?.selecionadas || []).join('+')}`);

    const r2 = await chamar('Cecília', { postagemId: POST, assinaturaInicial: assinaturaAntes, acaoStokki });
    fim('2 repetir a mesma operação não grava de novo', r2?.estado === 'idempotente', r2?.estado || r2?.erro);

    const r3 = await chamar('Cecília', { postagemId: POST, assinaturaInicial: assinaturaAntes, acaoStokki: { ...acaoStokki, operacaoId: 'ensaio-j161-op-0002' } });
    const p3 = await seed.get('postagens', POST);
    fim('3 com a postagem diferente da aberta, nada é sobrescrito', !!r3?.erro && p3?.publicacaoStokki?.operacaoId === p1?.publicacaoStokki?.operacaoId, r3?.erro || r3?.estado);
  } catch (e) { fim('execução', false, String(e).replace(/\s+/g, ' ').slice(0, 300)); }
  finally { const x = await seed.get('postagens', POST); if (x) { const { id: _i, ...d } = x; await seed.set('postagens', POST, { ...d, excluido: true }); } }
}
