/* CP325 (14/12/2026, Amanda: "não consigo subir arte para a Cecília"). O post avulso ("Post que não está no sistema") ficou de fora da
   CP294–CP302: a tela ainda gravava `postagens` com addDoc e, desde a CP303 (rules de `postagens` fechadas), recebia permission-denied.
   Agora grava pelo servidor, com os MESMOS campos e status de `salvarPostAvulso` (escritorio.html):
   - Amanda e Cecília cadastram e passam adiante: nasce `aguardando_legenda` (fila de legendas do Chris), sempre (trava de 04/08).
   - Chris, com legenda utilizável, nasce `aguardando_agendamento` (fila da Cecília). Nunca nasce `agendado`: o agendamento é a transação
     canônica da tela, depois da criação.
   - id determinístico pela operação da tela: clique repetido devolve o mesmo post. A linha do tempo nasce junto. */
import { FieldValue } from 'firebase-admin/firestore';
import { exigirI165 } from './lib/gs-contexto-operacional-i165.mjs';
import { identidadeTokenI165, clienteTxI165 } from './contexto.mjs';
import { legendaUtilizavelI79 } from './lib/gs-legenda-qualidade-i79.mjs';
import GetEmpresasOtavioI144 from './lib/empresas-cp101-i165.mjs';

export const ACOES_POST_AVULSO_CP325 = Object.freeze(['postagem_avulsa_criar_cp325']);
const TIPOS = Object.freeze(['Arte', 'Vídeo extra do cliente', 'Story', 'Carrossel', 'Outro']);
const texto = (v, max) => { const s = String(v ?? '').trim(); return s.length <= max ? s : null; };
const falha = msg => Object.assign(new Error(msg), { code: 'cp325/recusa' });

export async function operarPostAvulsoCp325(db, auth, dados, { agora = new Date() } = {}) {
  const ator = identidadeTokenI165(auth, dados?.papelOperado || undefined, 'cp325');
  exigirI165(['Chris', 'Amanda', 'Cecília'].includes(ator.papel), 'cp325/papel', 'Somente Chris, Amanda e Cecília cadastram post fora do sistema.');
  const operacao = String(dados?.operacao || '');
  exigirI165(/^[A-Za-z0-9_-]{8,120}$/.test(operacao), 'cp325/entrada', 'Recarregue a página e tente de novo. Nada foi criado.');
  const cliente = String(dados?.cliente || '').trim();
  const clienteNome = texto(dados?.clienteNome, 200), titulo = texto(dados?.titulo, 300), link = texto(dados?.link, 2000), legenda = texto(dados?.legenda, 20000);
  exigirI165(!!cliente, 'cp325/entrada', 'Escolhe o cliente.');
  exigirI165(!!titulo, 'cp325/entrada', 'Escreve um título — é por ele que o cliente reconhece o post.');
  exigirI165(clienteNome != null && link != null && legenda != null, 'cp325/entrada', 'Algum campo passou do limite. Nada foi cortado nem criado: confira o texto.');
  const tipo = TIPOS.includes(dados?.tipo) ? dados.tipo : 'Arte';
  let empresa = {};
  try { empresa = GetEmpresasOtavioI144.campos(cliente, String(dados?.empresaOtavio || '')); } catch (e) { throw falha(e.message); }
  const temLegenda = ator.papel === 'Chris' && legendaUtilizavelI79(legenda);
  exigirI165(!(ator.papel === 'Chris' && legenda && !temLegenda), 'cp325/legenda', 'Escreva o texto da publicação ou deixe a legenda vazia para o Chris completar.');
  const status = temLegenda ? 'aguardando_agendamento' : 'aguardando_legenda';
  const postagemId = 'avulso_cp325_' + operacao;
  const ref = db.doc('postagens/' + postagemId);
  return db.runTransaction(async tx => {
    const atual = await tx.get(ref);
    if (atual.exists) {
      const d = atual.data() || {};
      if (d.origemManual === true && d.criadoPorUidCp325 === ator.uid && d.cliente === cliente && d.titulo === titulo) return { schema: 1, estado: 'idempotente', postagemId, status: d.status };
      throw falha('Esta operação já foi usada para outro post. Recarregue a página; nada foi alterado.');
    }
    const c = await clienteTxI165(db, tx, cliente, agora);
    if (!c.clienteAtivo) throw falha('Este cliente não está ativo na operação. Confira o cadastro antes de criar o post.');
    const quem = ator.papel, emIso = agora.toISOString();
    tx.create(ref, {
      videoId: null, cliente, clienteNome: clienteNome || cliente, ...empresa,
      titulo, linkVideo: link, legenda: temLegenda ? legenda : '',
      legendaPor: temLegenda ? quem : '', legendaEm: temLegenda ? emIso : '',
      calendarItemIdx: null, calendarClienteSlug: null,
      dataAgendada: '', horaAgendada: '', dataSugerida: '', horaSugerida: '',
      agendadoPor: '', agendadoEm: '',
      status, origemManual: true, tipoManual: tipo, criadoPor: ator.real, criadoPorUidCp325: ator.uid,
      criadoEm: FieldValue.serverTimestamp(),
      historico: [{ acao: 'Post avulso criado por ' + quem, por: quem, em: emIso,
        detalhe: tipo + ' — ' + (status === 'aguardando_legenda' ? 'sem legenda, está na fila de legendas do Chris' : 'com legenda, foi pra fila da Cecília agendar') }],
    });
    return { schema: 1, estado: 'gravado', postagemId, status };
  });
}
