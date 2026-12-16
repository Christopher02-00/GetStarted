import {ACOES_PLANOS_PUBLICOS_CP109,operarPlanoPublicoCp109} from './planos-acao-cp109.mjs';
import {executarSaidasCp307} from './saida-cliente-cp307.mjs';
import {ACOES_PEDIDO_AJUSTE_CLIENTE_CP193,operarPedidoAjusteClienteCp193} from './pedido-ajuste-cliente-cp193.mjs';
import {ACOES_COMPOSICAO_COBRANCA_CP195,composicaoCobrancaClienteCp195} from './composicao-cobranca-cliente-cp195.mjs';
import {ACOES_SAIDA_CP290,operarSaidaZerarMesCp290} from './saida-zerar-mes-cp290.mjs';
import {ACOES_PULAR_LEGENDA_CP294,operarPularLegendaCp294} from './postagens-pular-legenda-cp294.mjs';
import {ACOES_POST_AVULSO_CP325,operarPostAvulsoCp325} from './postagens-avulsa-cp325.mjs';
import {ACOES_GRAVACOES_SUBIR_CP326,operarGravacoesSubirCp326,sincronizarGravacoesSubirCp326} from './gravacoes-subir-drive-cp326.mjs';
import {ACOES_APROVACAO_CP296,operarAprovacaoCp296} from './postagens-aprovacao-cp296.mjs';
import {ACOES_CONCILIACAO_CP297,operarConciliacaoCp297} from './postagens-conciliacao-cp297.mjs';
import {ACOES_PUBLICACAO_CP298,operarPublicacaoCp298} from './postagens-publicacao-cp298.mjs';
import {ACOES_LEGENDA_CP299,operarLegendaCp299} from './postagens-legenda-cp299.mjs';
import {ACOES_CONFERENCIA_LEGENDAS_CP300,operarConferenciaLegendasCp300} from './postagens-conferencia-legendas-cp300.mjs';
import {ACOES_APROVACAO_CLIENTE_CP301,operarAprovacaoClienteCp301} from './postagens-aprovacao-cliente-cp301.mjs';
import {ACOES_STOKKI_CP302,operarStokkiCp302} from './postagens-stokki-cp302.mjs';
import {ACOES_CALENDARIO_CLIENTE_CP200,operarCalendarioClienteCp200,sincronizarCalendarioClienteCp200} from './calendario-cliente-cp200.mjs';
import {executarCentralNoTickI165} from './central/runner-central-i165.mjs';
import {executarRecepcaoPedidosClienteCp175} from './recepcao-pedidos-cliente-cp175.mjs';
import {dependenciasRuntimeUploadPostI166} from './upload-post-servico-i166.mjs';
import {initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {getMessaging} from 'firebase-admin/messaging';
import {getAuth} from 'firebase-admin/auth';
import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {onSchedule} from 'firebase-functions/v2/scheduler';
import {onDocumentWritten} from 'firebase-functions/v2/firestore';
import {setGlobalOptions} from 'firebase-functions/v2';
import {defineSecret,defineString} from 'firebase-functions/params';
import {operarI165} from './operacoes.mjs';
import {sincronizarVideoI165,sincronizarPostagemI165} from './acompanhamento.mjs';
import {sincronizarLegendaCalendarioCp190} from './legenda-calendario-cp190.mjs';
import {avisarFichaClienteCp198} from './ficha-cliente-avisa-cp198.mjs';
import {avisarAprovacaoClienteCp191} from './aprovacao-cliente-avisos-cp191.mjs';
import {executarAcompanhamentoI165} from './reconciliacao.mjs';
import {acompanharCp205,eventoVideoCp205,eventoPostagemCp205,eventosCalendarioCp205,eventoAgendamentoCp205} from './acompanhamento-cliente-cp205.mjs';
import {criarPushI165,criarEmailI165} from './despacho.mjs';
import {falhaCanalI165} from './transmissoes.mjs';
import {acompanharLegendaCp214} from './legenda-sem-vinculo-cp214.mjs';
import {acompanharVideoExcluidoCp244} from './video-excluido-postagem-cp244.mjs';
import {acompanharSemAprovadorCp245} from './tarefa-sistema-sem-aprovador-cp245.mjs';
import {pedirFaxinaSeDevidaCp248,rodarFaxinaPedidaCp248} from './faxina-diaria-cp248.mjs';
import {aplicarRetencaoL1,criarCopiaFirestoreRetencaoL1,LIMITE_RODADA_FAXINA_RETENCAO_L1} from './retencao-l1.mjs';
initializeApp();const db=getFirestore();setGlobalOptions({region:'southamerica-east1',maxInstances:1,memory:'512MiB',serviceAccount:'firebase-adminsdk-fbsvc@get-started-4956d.iam.gserviceaccount.com'});
// Internal deploy capability. Keep this value consistent during deployment analysis and runtime.
const emailDeployAtivoI165=process.env.GET_I165_DEPLOY_EMAIL_ENABLED==='true';
const chaveEmail=emailDeployAtivoI165?defineSecret('GET_I165_EMAILJS_PRIVATE_KEY'):null,servicoEmail=emailDeployAtivoI165?defineString('GET_I165_EMAILJS_SERVICE_ID',{default:''}):null,modeloEmail=emailDeployAtivoI165?defineString('GET_I165_EMAILJS_TEMPLATE_ID',{default:''}):null,publicaEmail=emailDeployAtivoI165?defineString('GET_I165_EMAILJS_PUBLIC_KEY',{default:''}):null;
// The existing dispatcher records a configuration failure before any provider send.
const emailNaoConfiguradoI165=async()=>{throw falhaCanalI165('O canal de e-mail ainda precisa de configuração. O aviso continua na fila do sistema.','antes_envio');};
/* U3 (10/11/2026): a equipe inteira passa por esta callable (aprovar, agendar, publicar, listas). Com maxInstances:1 global
   e 4 pedidos por servidor, o 5º esperava na fila (latência medida até 55 s) e o site esgotava o tempo → faixa vermelha.
   As gravações são transacionais e idempotentes por operacaoId, então vários servidores são seguros. */
export const programacaoIndependenteGetI165=onCall({timeoutSeconds:120,concurrency:4,maxInstances:10,cors:['https://get-started.agency','https://www.get-started.agency']},async r=>{try{return ACOES_PLANOS_PUBLICOS_CP109.includes(r.data?.acao)?await operarPlanoPublicoCp109(db,r.data||{}):ACOES_PEDIDO_AJUSTE_CLIENTE_CP193.includes(r.data?.acao)?await operarPedidoAjusteClienteCp193(db,r.auth,r.data||{}):ACOES_COMPOSICAO_COBRANCA_CP195.includes(r.data?.acao)?await composicaoCobrancaClienteCp195(db,r.auth,r.data||{}):ACOES_CALENDARIO_CLIENTE_CP200.includes(r.data?.acao)?await operarCalendarioClienteCp200(db,r.auth,r.data||{}):ACOES_SAIDA_CP290.includes(r.data?.acao)?await operarSaidaZerarMesCp290(db,r.auth,r.data||{}):ACOES_PULAR_LEGENDA_CP294.includes(r.data?.acao)?await operarPularLegendaCp294(db,r.auth,r.data||{}):ACOES_POST_AVULSO_CP325.includes(r.data?.acao)?await operarPostAvulsoCp325(db,r.auth,r.data||{}):
ACOES_GRAVACOES_SUBIR_CP326.includes(r.data?.acao)?await operarGravacoesSubirCp326(db,r.auth,r.data||{}):ACOES_APROVACAO_CP296.includes(r.data?.acao)?await operarAprovacaoCp296(db,r.auth,r.data||{}):ACOES_CONCILIACAO_CP297.includes(r.data?.acao)?await operarConciliacaoCp297(db,r.auth,r.data||{}):ACOES_PUBLICACAO_CP298.includes(r.data?.acao)?await operarPublicacaoCp298(db,r.auth,r.data||{}):ACOES_LEGENDA_CP299.includes(r.data?.acao)?await operarLegendaCp299(db,r.auth,r.data||{}):ACOES_CONFERENCIA_LEGENDAS_CP300.includes(r.data?.acao)?await operarConferenciaLegendasCp300(db,r.auth,r.data||{}):ACOES_APROVACAO_CLIENTE_CP301.includes(r.data?.acao)?await operarAprovacaoClienteCp301(db,r.auth,r.data||{}):ACOES_STOKKI_CP302.includes(r.data?.acao)?await operarStokkiCp302(db,r.auth,r.data||{}):await operarI165(db,r.auth,r.data||{},{midia:{originBrowser:r.rawRequest?.headers?.origin||'https://get-started.agency'}});}catch(e){throw new HttpsError(e.code==='i165/auth'?'unauthenticated':'failed-precondition',e.message,{codigo:e.code||'i165/falha',naoImplicaAusenciaDeCommit:true});}});
export const videoOperacionalGetI165=onDocumentWritten({document:'videos_producao/{id}',timeoutSeconds:120},e=>sincronizarVideoI165(db,e.params.id,{eventoId:e.id,antes:e.data?.before?.exists?e.data.before.data():null,depoisEvento:e.data?.after?.exists?e.data.after.data():null}));
export const postagemOperacionalGetI165=onDocumentWritten({document:'postagens/{id}',timeoutSeconds:120},e=>sincronizarPostagemI165(db,e.params.id));
// CP190 (10/11/2026): legenda corrigida no calendário chega à postagem (ou vira demanda para a Cecília/Chris).
// CP191: avisos de aprovação/remoção do cliente e "mês inteiro aprovado" (Cecília), um por mudança.
// CP198: ficha do cliente mudou depois do documento confirmado → demanda para o Chris readotar (a trava continua).
export const fichaClienteGetCp198=onDocumentWritten({document:'info_extras_cliente/{slug}',timeoutSeconds:120},e=>avisarFichaClienteCp198(db,e.params.slug,e.data?.before?.exists?e.data.before.data():null,e.data?.after?.exists?e.data.after.data():null));
export const calendarioLegendaGetCp190=onDocumentWritten({document:'calendarios/{slug}',timeoutSeconds:120},async e=>{const antes=e.data?.before?.exists?e.data.before.data():null,depois=e.data?.after?.exists?e.data.after.data():null;try{await sincronizarCalendarioClienteCp200(db,e.params.slug,antes,depois);}catch(erro){console.error('CP200: cópia do cliente não atualizada',e.params.slug,erro);}await acompanharCp205(db,eventosCalendarioCp205(e.params.slug,antes,depois));await avisarAprovacaoClienteCp191(db,e.params.slug,antes,depois);return sincronizarLegendaCalendarioCp190(db,e.params.slug,antes,depois);});
// CP205 (11/11/2026): o Acompanhamento do Portal se atualiza sozinho (vídeo, postagem, relatório do mês, gravação; calendário no gatilho acima).
const antesDepoisCp205=e=>[e.data?.before?.exists?e.data.before.data():null,e.data?.after?.exists?e.data.after.data():null];
export const acompanhamentoVideoGetCp205=onDocumentWritten({document:'videos_producao/{id}',timeoutSeconds:60},e=>acompanharCp205(db,eventoVideoCp205(e.params.id,...antesDepoisCp205(e))));
export const acompanhamentoPostagemGetCp205=onDocumentWritten({document:'postagens/{id}',timeoutSeconds:60},e=>acompanharCp205(db,eventoPostagemCp205(e.params.id,...antesDepoisCp205(e))));
// CP214: vídeo aprovado sem conteúdo no calendário → uma demanda de legenda para a Amanda; fecha sozinha quando a postagem anda.
export const legendaSemVinculoGetCp214=onDocumentWritten({document:'postagens/{id}',timeoutSeconds:60},e=>acompanharLegendaCp214(db,e.params.id,...antesDepoisCp205(e)));
// CP244: vídeo na Lixeira encerra a postagem que ainda não foi para a rede (ou pede à Cecília para tirar do agendamento); recuperar desfaz.
export const videoExcluidoPostagemGetCp244=onDocumentWritten({document:'videos_producao/{id}',timeoutSeconds:60},e=>acompanharVideoExcluidoCp244(db,e.params.id,...antesDepoisCp205(e)));
// CP245: tarefa do sistema concluída pela Amanda fecha direto (ninguém mais pode aprovar; antes ficava "aguardando aprovação" para sempre).
export const tarefaSistemaSemAprovadorGetCp245=onDocumentWritten({document:'demandas/{id}',timeoutSeconds:30,maxInstances:3},e=>acompanharSemAprovadorCp245(db,e.params.id,...antesDepoisCp205(e)));
export const acompanhamentoGravacaoGetCp205=onDocumentWritten({document:'agendamentos/{id}',timeoutSeconds:60},e=>acompanharCp205(db,eventoAgendamentoCp205(e.params.id,...antesDepoisCp205(e))));
// CP248 (21/11, decisão do Chris): faxina em função própria, disparada pelo pedido que o agendamento grava (no máx. a cada 2 h; continua se
// a rodada anterior parou) — agendada com 2 dias passados vira publicada (caminho oficial, desfazível), entrega do sistema sem aprovador
// fecha, postagem de vídeo na Lixeira encerra; limite de 30 s por item; relatório em sistema/faxina_cp248 (gravado durante a rodada).
// CP261 (23/11, ok nominal do Chris sobre os números de produção: 31.179 registros técnicos antigos): a retenção L1 roda na MESMA rodada da
// faxina (a cada 2 h), depois dela e só com tempo de sobra (faxina em menos de 5 min), no máximo 2.000 por coleção; cópia no Storage antes de
// apagar, na coleção retencao_l1_copias (sem cópia, nada sai; o Storage do projeto não existe). Função própria foi recusada na publicação (a conta tem Cloud Functions Developer, que não define o invoker).
export const faxinaOperacaoGetCp248=onDocumentWritten({document:'sistema/faxina_cp248_pedido',timeoutSeconds:540,memory:'1GiB'},async e=>{const t0=Date.now();let r={estado:'nada'};try{r=await rodarFaxinaPedidaCp248(db,e.data?.before?.exists?e.data.before.data():null,e.data?.after?.exists?e.data.after.data():null);if(r.estado!=='nada')console.log('CP248 faxina',JSON.stringify(r));}catch(err){console.error('CP248: faxina precisa de conferência',String(err?.message||err).slice(0,500));}
 if(r.estado!=='nada'&&Date.now()-t0<300e3)try{const x=await aplicarRetencaoL1(db,{limitePorRodada:LIMITE_RODADA_FAXINA_RETENCAO_L1,gravarCopia:criarCopiaFirestoreRetencaoL1({db})});console.log('Retenção L1',JSON.stringify(x.linhas));}catch(err){console.error('Retenção L1 precisa de conferência',String(err?.message||err).slice(0,500));}});
/* G1 (27/11/2026, conta do Google de R$ 1.051 em 90 dias, cartão recusado): a rodada a cada 5 min (288/dia) era ~90% do custo
   (≈1,5 mi leituras/dia e o tempo de espera de serviços externos cobrado como processamento). A cada 30 min: 6x menos.
   Não voltar a encurtar sem medir o custo (scratchpad medir-tick) e sem ok do Chris. */
/* CP285 (01/12/2026, ok do Chris "Sim, pode publicar"): o banco fica em nam5 (EUA) e as Functions em São Paulo. Cada volta faz ~2.000
   idas ao banco em série (medido com a exportação: 3 s no emulador), e em produção levava 7–9 min (metade estourava 540 s, 504) — ~60% do
   custo do dia. O agendamento continua aqui (o agendado novo não publica: a conta não define o invoker, ver CP248) e só PEDE a volta, que
   roda em tickOperacionalGetCp285 (us-central1, ao lado do banco). Rede de segurança: sem volta concluída há 75 min, roda aqui como antes. */
const PEDIDO_TICK_CP285='sistema/tick_cp285_pedido',SEM_NOTICIA_CP285=75*60e3;
async function rodarTickI165(){const agora=new Date(),enviarPush=criarPushI165(db,{messaging:getMessaging(),auth:getAuth()}),enviarEmail=emailDeployAtivoI165?criarEmailI165(db,{serviceId:servicoEmail.value(),templateId:modeloEmail.value(),publicKey:publicaEmail.value(),privateKey:chaveEmail.value()}):emailNaoConfiguradoI165;let recepcao;try{recepcao=await executarRecepcaoPedidosClienteCp175(db,{agora});}catch(e){console.error('CP175: recepção automática precisa de conferência',String(e.message||e).slice(0,500));recepcao={ativa:true,estado:'conferir_origens',erros:[{servico:'recepcao_pedidos_cliente_cp175',erro:String(e.message||e).slice(0,500)}]};}const operacional=await executarAcompanhamentoI165(db,{agora,uploadPost:dependenciasRuntimeUploadPostI166(db),enviarPush,enviarEmail});const central=await executarCentralNoTickI165(db,{demandaIdsCp175:recepcao?.demandaIds||[],errosRecepcaoCp175:recepcao?.erros||[],agora,enviarPush,enviarEmail});/* CP248: aqui só se PEDE a faxina (documento pequeno); ela roda na função própria faxinaOperacaoGetCp248. A 1ª versão rodava aqui, travou numa confirmação e derrubou as voltas seguintes dos avisos (21/11). */let faxina=null;try{faxina=await pedirFaxinaSeDevidaCp248(db,{agora});}catch(e){console.error('CP248: pedido da faxina precisa de conferência',String(e.message||e).slice(0,500));faxina={estado:'erro'};}/* CP307: meses depois da saída do cliente → arquivados; pedidos abertos a partir do mês da saída → encerrados (idempotente). */let saidas=null;try{saidas=await executarSaidasCp307(db,{agora});if(saidas.clientes.length)console.log('CP307 saídas',JSON.stringify(saidas.clientes.map(c=>({slug:c.slug,meses:c.meses,pedidos:c.pedidos.length,erro:c.erro||''}))));}catch(e){console.error('CP307: saída de clientes precisa de conferência',String(e.message||e).slice(0,500));saidas={estado:'erro'};}/* CP326: demanda "Subir as gravações no Drive" nasce no dia da gravação e fecha quando a sessão é enviada (idempotente). */let gravacoes=null;try{gravacoes=await sincronizarGravacoesSubirCp326(db,{agora});if(gravacoes.criadas||gravacoes.fechadas||gravacoes.reabertas||gravacoes.erros.length)console.log('CP326 gravações',JSON.stringify({criadas:gravacoes.criadas,fechadas:gravacoes.fechadas,reabertas:gravacoes.reabertas,erros:gravacoes.erros.slice(0,5)}));}catch(e){console.error('CP326: demandas de subir gravações precisam de conferência',String(e.message||e).slice(0,500));gravacoes={estado:'erro'};}return {recepcao,operacional,central,faxina,saidas,gravacoes};}
export const acompanhamentoOperacionalGetI165=onSchedule({schedule:'every 30 minutes',timeZone:'America/Sao_Paulo',timeoutSeconds:540,concurrency:1,retryCount:0,...(emailDeployAtivoI165?{secrets:[chaveEmail]}:{})},async()=>{const agora=new Date();try{const e=(await db.doc('servicos_i165/estado').get()).data()||{};if(agora.getTime()-(Date.parse(e.ultimaExecucao||'')||0)<SEM_NOTICIA_CP285){await db.doc(PEDIDO_TICK_CP285).set({em:agora.toISOString()});return {estado:'pedida_cp285'};}console.warn('CP285: nenhuma volta concluída há mais de 75 min; rodando aqui.');}catch(err){console.error('CP285: pedido da volta precisa de conferência; rodando aqui.',String(err?.message||err).slice(0,500));}return rodarTickI165();});
export const tickOperacionalGetCp285=onDocumentWritten({document:PEDIDO_TICK_CP285,region:'us-central1',timeoutSeconds:540,concurrency:1,retry:false,...(emailDeployAtivoI165?{secrets:[chaveEmail]}:{})},async e=>{if(!e.data?.after?.exists||e.data.before?.data?.()?.em===e.data.after.data()?.em)return;const t0=Date.now();const r=await rodarTickI165();console.log('CP285 volta',Math.round((Date.now()-t0)/1000)+'s',JSON.stringify({processadas:r?.operacional?.processadas,notas:r?.operacional?.notas,erros:(r?.operacional?.erros||[]).length,faxina:r?.faxina?.estado}));});
