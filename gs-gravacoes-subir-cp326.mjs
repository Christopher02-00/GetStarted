/* CP326 (16/12/2026, Amanda: "não consigo saber o que os filmmakers já subiram, de qual empresa e se estão no prazo"; decisão do Chris:
   "Registro rápido da Cecília"). Uma regra, um lugar: o estado de cada gravação para a Amanda e a demanda "Subir as gravações no Drive"
   saem desta MESMA conta, na tela (escritorio.html) e no servidor (functions-get/gravacoes-subir-drive-cp326.mjs).
   Cópia idêntica em functions-get/lib/gs-gravacoes-subir-cp326.mjs (as duas continuam iguais). Sem estado próprio: tudo vem da sessão
   (`agendamentos`). */
export const INICIO_CP326 = '2026-12-16';
export const PRAZO_HORA_CP326 = '23:59';
const DATA = /^\d{4}-\d{2}-\d{2}$/;

/** Quem responde pela subida: o filmmaker principal da sessão (o mesmo que a agenda mostra). */
export function responsavelGravacaoCp326(a) {
  const principal = String(a?.filmmaker || '').trim();
  if (principal) return principal;
  const eq = (Array.isArray(a?.equipe) ? a.equipe : []).find(p => p && p.papel === 'Filmmaker' && String(p.nome || '').trim());
  return eq ? String(eq.nome).trim() : '';
}

const diasEntre = (de, ate) => Math.round((Date.parse(ate + 'T12:00:00Z') - Date.parse(de + 'T12:00:00Z')) / 864e5);

/** Estado de uma sessão para quem acompanha. `hoje` = AAAA-MM-DD no fuso de São Paulo.
 *  retirada | sem_gravacao | subiu | combinada | hoje | atrasada | aguardando_aprovacao */
export function estadoGravacaoCp326(a, hoje) {
  if (!a || a.excluido === true || a.status === 'cancelado') return { estado: 'retirada', dias: 0 };
  if (a.status === 'realizado') return { estado: 'subiu', dias: 0, em: String(a.finalizadoEm || '') };
  if (a.status === 'concluido_sem_gravacao') return { estado: 'sem_gravacao', dias: 0, em: String(a.finalizadoEm || '') };
  const data = String(a.data || '');
  if (!DATA.test(data) || !DATA.test(String(hoje || ''))) return { estado: 'combinada', dias: 0 };
  if (a.aprovado === false) return { estado: 'aguardando_aprovacao', dias: 0 };
  if (data > hoje) return { estado: 'combinada', dias: 0 };
  if (data === hoje) return { estado: 'hoje', dias: 0 };
  return { estado: 'atrasada', dias: diasEntre(data, hoje) };
}

/** A sessão pede a demanda de subir? Só gravação aberta, do dia ou de antes, com filmmaker, a partir do início da regra. */
export function precisaSubirCp326(a, hoje) {
  const e = estadoGravacaoCp326(a, hoje).estado;
  return (e === 'hoje' || e === 'atrasada') && String(a.data) >= INICIO_CP326 && !!responsavelGravacaoCp326(a);
}

export const idDemandaSubirCp326 = agendamentoId => 'cp326_' + String(agendamentoId || '');
const dataBr = d => String(d || '').split('-').reverse().join('/');

export function textoDemandaSubirCp326(a) {
  const nome = String(a?.clienteNome || a?.cliente || 'cliente').slice(0, 120);
  return {
    titulo: 'Subir as gravações no Drive — ' + nome + ' · ' + dataBr(a?.data),
    descricao: 'Gravação de ' + nome + ' em ' + dataBr(a?.data) + '. Suba as gravações pelo site no mesmo dia: Gravações › Minha Agenda › '
      + 'escolha esta sessão e envie os materiais. Esta demanda fecha sozinha quando a sessão for enviada. Se não subir até o fim do dia, '
      + 'ela fica atrasada e a Amanda vê no acompanhamento das gravações.'
  };
}
