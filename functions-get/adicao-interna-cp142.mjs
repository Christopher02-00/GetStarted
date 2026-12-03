/* Uma peça adicional fica privada até a liberação explícita do mesmo mês. */
import {exigirCentralR80 as e,chavesR80,textoR80} from './central-preparacao-validacao-r80.mjs';
import empresasCp101 from './lib/empresas-cp101-i165.mjs';
export const TIPO_ADICAO_CP142='adicao_cp142';
export const CAMPOS_ADICAO_CP142=Object.freeze(['day','fmt','stage','name','ref','referenciaDispensada','desc','legenda','obs','preparacaoGravacao']);
/* CP268 (23/11/2026, Chris: "se vc recomenda … eu aprovo"): em mês com conteúdo de legenda por plataforma, a peça adicional nasce com as
   quatro legendas por plataforma (opcionais no contrato; o registro, criado no início, decide se as tem). Mês só com a legenda principal: igual. */
export const REDES_ADICAO_CP268=Object.freeze(['legendaInstagram','legendaTiktok','legendaYoutube','legendaLinkedin']);
export const adicaoCp142=r=>r?.tipoAjuste===TIPO_ADICAO_CP142;
export const idAdicionalCp142=id=>/^adicional_cp142_[a-f0-9]{32}$/.test(id||'');
export function validarConteudoAdicaoCp142(v,mes){
 chavesR80(v,[...CAMPOS_ADICAO_CP142,...REDES_ADICAO_CP268,'empresaOtavio'],CAMPOS_ADICAO_CP142);
 /* CP289 (02/12, Chris): cliente com empresas (ZEISS/Otávio) escolhe a empresa do conteúdo novo; vazio = Geral. */
 if(Object.hasOwn(v,'empresaOtavio'))e(v.empresaOtavio===''||empresasCp101.id(v.empresaOtavio)===v.empresaOtavio,'Escolha a empresa deste conteúdo (ou Geral).');
 e(Number.isInteger(v.day)&&v.day>=1&&v.day<=(mes?new Date(Number(mes.slice(0,4)),Number(mes.slice(5)),0).getDate():31),'Confira o dia da peça adicional neste mês.');
 e(typeof v.referenciaDispensada==='boolean','Confirme se esta peça dispensa uma referência externa.');
 for(const k of [...CAMPOS_ADICAO_CP142,...REDES_ADICAO_CP268.filter(k=>Object.hasOwn(v,k))].filter(k=>!['day','referenciaDispensada'].includes(k)))textoR80(v[k],['desc','legenda',...REDES_ADICAO_CP268].includes(k)?30000:['obs','preparacaoGravacao'].includes(k)?10000:2000,k);
 e(!!v.fmt.trim()&&!!v.stage.trim(),'Informe o formato e a etapa da peça adicional.');return v;
}
export function conteudoInicialAdicaoCp142(redes=false,empresa=false){return{day:1,fmt:'Reel',stage:'topo',name:'',ref:'',referenciaDispensada:false,desc:'',legenda:'',obs:'',preparacaoGravacao:'',...(redes?Object.fromEntries(REDES_ADICAO_CP268.map(k=>[k,''])):{}),...(empresa?{empresaOtavio:''}:{})};}
// CP208: a inclusão vale para a continuidade antiga e para o mês liberado do processo novo (ciclo sem modo).
const cicloAceitaAdicaoCp208=c=>c?.modo==='continuar_legado'||c?.modo===undefined;
export function baseAdicionalCp142(c,itemId){e(cicloAceitaAdicaoCp208(c)&&idAdicionalCp142(itemId),'Esta inclusão pertence ao mês legado e a um novo ID reservado.');return{itemId,mes:c.competencia,...conteudoInicialAdicaoCp142()};}
export function conferirAusenciaAdicionalCp142(c,cal,r){e(cicloAceitaAdicaoCp208(c)&&idAdicionalCp142(r.itemId)&&!(cal.items||[]).some(i=>i?.itemId===r.itemId)&&!(cal.aprovacaoMeses?.[c.competencia]?.retratoLiberadoV115?.items||[]).some(i=>i?.itemId===r.itemId),'O ID reservado já está ocupado. Preserve o rascunho; nenhum conteúdo existente será substituído.');return baseAdicionalCp142(c,r.itemId);}
export function adicaoProntaCp142(c,r){if(!adicaoCp142(r))return true;try{validarConteudoAdicaoCp142(r.conteudo,c.competencia);return ['name','desc','legenda','obs'].every(k=>!!r.conteudo[k].trim())&&(!!r.conteudo.ref.trim()||r.conteudo.referenciaDispensada===true);}catch{return false;}}
export function materializarAdicaoCp142(c,r){e(adicaoProntaCp142(c,r),'Complete a peça adicional antes de liberar.');const {empresaOtavio='',...conteudo}=structuredClone(r.conteudo);return{itemId:r.itemId,mes:c.competencia,...conteudo,...(empresaOtavio?{empresaOtavio}:{}),roteiroDispensado:false,dataFlexivel:false,apr:false,aprPor:'',aprEm:'',aprovadoPeloClienteEm:'',revisaoPendenteI68:true,posted:false,agendado:false,gravado:false};}
