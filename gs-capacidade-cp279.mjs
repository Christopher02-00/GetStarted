// CP279 (30/11/2026, Chris) — Gráfico de Capacidade: bônus mensal de R$ 300 por pessoa, ciclo do dia 15 ao dia 14.
// Lançamentos são imutáveis em `capacidade_lancamentos_cp279` (rules: só gestão cria; ninguém altera nem apaga).
// Bônus = R$ 3 × (acertos, no máximo 100) − erros, nunca abaixo de R$ 0. Acerto além de 100% não apaga erro.
// Sem ouvinte em tempo real: lê ao abrir a tela (custo do Firebase).
export const COLECAO = 'capacidade_lancamentos_cp279';
export const REAIS_POR_PONTO = 3, BONUS = 300, MAX_SEMANAS = 4, PRIMEIRO_CICLO = '2027-01', CICLO_TREINO = '2026-12';
export const EQUIPE = Object.freeze([ // CP280 (30/11, Chris): a Yas não está mais na equipe do gráfico (o resto do sistema não muda).
  { pessoa: 'Amanda', email: 'amandachamorrosm@gmail.com', funcao: 'Gestão', grupos: ['gestao'] },
  { pessoa: 'Cecília', email: 'vitoriaboaron215@gmail.com', funcao: 'Produção e postagens', grupos: ['prod'] },
  { pessoa: 'Helo', email: 'heloisaksc@gmail.com', funcao: 'Edição', grupos: ['editq', 'edit'] },
  { pessoa: 'João Victor', email: 'victorvieiraj814@gmail.com', funcao: 'Edição', grupos: ['editq', 'edit'] },
  // CP281 (30/11, Chris): Nathan e Luís são filmmakers no gráfico (só os itens; o papel no resto do Escritório não muda).
  { pessoa: 'Nathan', email: 'nathanocosta652@gmail.com', funcao: 'Filmagem', grupos: ['filmq', 'film'] },
  { pessoa: 'Luís', email: 'luissouza280507@gmail.com', funcao: 'Filmagem', grupos: ['filmq', 'film'] },
]);
export const GRUPOS = { todos: 'Todos', gestao: 'Gestão', prod: 'Produção e postagens', editq: 'Edição · qualidade da entrega', filmq: 'Filmagem · qualidade da entrega', edit: 'Edição', film: 'Filmagem', arte: 'Artes' };
export const ITENS = Object.freeze({
  acerto: {
    todos: [['ac_semana', 'Semana em dia', 15], ['ac_alem', 'Foi além da função', 10]],
    gestao: [['ac_cal_prazo', 'Calendários liberados no prazo', 5], ['ac_dist_dia', 'Vídeos distribuídos no mesmo dia', 5], ['ac_rev_limpa', 'Revisão sem retrabalho', 5], ['ac_gestao_dest', 'Destaque de gestão', 10], ['ac_gestao_sozinha', 'Resolveu o problema sozinha, sem o Chris operando junto', 10], ['ac_gestao_elogio', 'Cliente elogiou o trabalho ou o atendimento', 10], ['ac_gestao_equipe_org', 'Equipe organizada: tudo distribuído e cobrado no dia', 5], ['ac_gestao_destravou', 'Destravou alguém da equipe que estava parado', 5], ['ac_gestao_retorno', 'Deu retorno claro à equipe e acompanhou até resolver', 5], ['ac_gestao_antecipou', 'Antecipou um problema antes de virar atraso', 5]],
    prod: [['ac_post_hora', 'Postagens do dia publicadas no horário', 5], ['ac_grav_ok', 'Gravação agendada e confirmada sem furo', 5], ['ac_cal_conf', 'Calendário conferido sem erro', 5], ['ac_cli_resolveu', 'Resolveu um problema de cliente sozinha', 10], ['ac_avisos_cal', 'Organizou com a equipe e os clientes os avisos do calendário', 5]],
    editq: [['ac_ed_qualidade', 'Qualidade da entrega: corte, ritmo, cor, áudio e legendas no padrão do cliente', 5], ['ac_ed_conferido', 'Conferiu tudo antes de enviar: texto, nomes, logo e formato', 5], ['ac_ed_seq_boa', 'Sequência de vídeos aprovados bons', 10], ['ac_ed_criatividade', 'Criatividade: música e textos interativos que fazem a virada do vídeo', 10], ['ac_ed_cor', 'Colorimetria caprichada: cor bonita e no padrão do cliente', 5]],
    filmq: [['ac_fi_qualidade', 'Qualidade da captação: enquadramento, foco, luz e áudio limpos', 5], ['ac_fi_apoio', 'Takes de apoio suficientes para a edição', 5], ['ac_fi_seq_boa', 'Sequência de vídeos aprovados bons', 10], ['ac_fi_resultado', 'Vídeo com ótimo resultado: alcance ou engajamento acima da média do cliente', 10]],
    edit: [['ac_ed_dificil', 'Material difícil: editou bem um vídeo que chegou complicado', 10], ['ac_ed_prazo', 'Vídeo entregue no prazo', 5], ['ac_ed_responde', 'Respondeu a equipe rápido', 5], ['ac_ed_primeira', 'Aprovado de primeira pelo cliente', 5], ['ac_ed_corr_dia', 'Correção entregue no mesmo dia', 5], ['ac_ed_dest', 'Edição destaque', 10]],
    film: [['ac_fi_completa', 'Gravação completa: todos os vídeos do roteiro', 5], ['ac_fi_mat_dia', 'Materiais enviados no mesmo dia', 5], ['ac_fi_hora', 'Chegou no horário e preparado', 5], ['ac_fi_dest', 'Take destaque', 10]],
    arte: [['ac_ar_prazo', 'Arte entregue no prazo', 5], ['ac_ar_primeira', 'Aprovada de primeira', 5], ['ac_ar_dest', 'Arte destaque', 10]],
  },
  erro: {
    todos: [['er_falta', 'Faltou sem avisar', 20], ['er_sem_resposta', 'Não respondeu a equipe no dia', 5], ['er_checklist', 'Não entregou o checklist do dia', 5]], // CP293 (03/12, Amanda + Chris)
    gestao: [['er_cal_erro', 'Calendário liberado com erro', 10], ['er_prazo_cli', 'Prazo de cliente perdido', 10], ['er_cli_sem_resp', 'Cliente sem resposta no dia', 5], ['er_gestao_chris', 'Precisou do Chris para resolver algo da função dela', 5], ['er_gestao_sem_direcao', 'Equipe sem direção: tarefa parada sem dono ou sem prazo', 10], ['er_gestao_problema', 'Problema conhecido sem resolver nem avisar', 10]],
    prod: [['er_reuniao_data', 'Reunião ou data com cliente mal marcada ou esquecida', 10], ['er_avisos_cal', 'Aviso do calendário sem organizar com a equipe e o cliente', 10], ['er_post_atraso', 'Postagem atrasada ou esquecida', 10], ['er_grav_sem_conf', 'Gravação sem confirmar ou cliente não avisado', 10], ['er_post_errada', 'Postagem com erro: legenda, vídeo ou cliente trocado', 20]],
    editq: [['er_ed_cor', 'Colorimetria fraca: cor lavada, pele estranha ou sem padrão', 10], ['er_ed_qualidade', 'Qualidade abaixo do padrão: corte, cor, áudio ou legenda', 10], ['er_ed_formato', 'Formato ou exportação errada: tamanho, resolução ou corte de tela', 5], ['er_ed_seq_ruim', 'Sequência de vídeos ruins, com várias correções do cliente ou do Chris', 20]],
    filmq: [['er_fi_qualidade', 'Captação abaixo do padrão: tremido, enquadramento ou luz ruins', 10], ['er_fi_sem_apoio', 'Faltaram takes de apoio para a edição', 5], ['er_fi_seq_ruim', 'Sequência de vídeos ruins, com várias correções do cliente ou do Chris', 20]],
    edit: [['er_ed_atraso', 'Entrega atrasada', 5], ['er_ed_texto', 'Erro de texto, nome ou logo no vídeo', 10], ['er_ed_repetida', 'Mesma correção pedida de novo', 10], ['er_ed_grave', 'Vídeo foi ao cliente com erro grave', 20]],
    film: [['er_fi_atraso', 'Atraso na gravação', 5], ['er_fi_faltou_video', 'Vídeo do roteiro não gravado', 10], ['er_fi_tecnico', 'Áudio, foco ou luz inutilizável', 10], ['er_fi_material', 'Material não enviado ou perdido', 20]],
    arte: [['er_ar_atraso', 'Entrega atrasada', 5], ['er_ar_texto', 'Erro de texto, preço ou marca', 10], ['er_ar_refacao', 'Refação pelo mesmo motivo', 10]],
  },
});
export const VALORES_ERRO_TABELA = [5, 10, 20];
export const VALORES_ERRO_CHRIS = [5, 10, 15, 20, 30, 50, 100];
export const pessoaPorEmail = e => EQUIPE.find(p => p.email === String(e || '').trim().toLowerCase()) || null;
export const pessoaPorNome = n => EQUIPE.find(p => p.pessoa === n) || null;
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const hojeSP = (agora = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora);
// Ciclo = mês do pagamento. 15/12/2026 a 14/01/2027 → '2027-01'. Dia 15 já é do ciclo seguinte.
export function cicloDe(dia) {
  const [a, m, d] = String(dia).split('-').map(Number);
  if (!a || !m || !d) throw Error('Data inválida.');
  const mm = m + (d >= 15 ? 1 : 0), ano = a + (mm > 12 ? 1 : 0), mes = mm > 12 ? 1 : mm;
  return ano + '-' + String(mes).padStart(2, '0');
}
export function somarMes(ciclo, n) {
  const [a, m] = ciclo.split('-').map(Number), t = a * 12 + (m - 1) + n;
  return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0');
}
export function intervaloDo(ciclo) {
  const ant = somarMes(ciclo, -1);
  return { inicio: ant + '-15', fim: ciclo + '-14' };
}
export const ehTreino = ciclo => ciclo < PRIMEIRO_CICLO;
const br = dia => dia.slice(8, 10) + '/' + dia.slice(5, 7);
export const textoCiclo = ciclo => { const i = intervaloDo(ciclo); return br(i.inicio) + ' → ' + br(i.fim) + (ehTreino(ciclo) ? ' (treino, não vale bônus)' : ''); };
export function itensPara(pessoa, tipo) {
  const p = pessoaPorNome(pessoa); if (!p || !ITENS[tipo]) return [];
  return ['todos', ...p.grupos].flatMap(g => (ITENS[tipo][g] || []).map(([id, texto, pontos]) => ({ id, texto, pontos, grupo: g })));
}
const dataDo = l => typeof l.dia === 'string' ? l.dia : '';
// Cálculo único (tela da pessoa, cartões da gestão, total a pagar).
export function calcular(lancamentos) {
  const lista = [...lancamentos].sort((x, y) => (dataDo(x) + (x.ordem || '')).localeCompare(dataDo(y) + (y.ordem || '')));
  let acertos = 0, erros = 0, semanas = 0; const linha = [];
  for (const l of lista) {
    if (l.tipo === 'acerto') { if (l.item === 'ac_semana') semanas++; acertos += l.pontos; }
    else if (l.tipo === 'erro') erros += l.pontos;
    linha.push({ dia: dataDo(l), saldo: Math.max(0, Math.min(acertos, 100) - erros), tipo: l.tipo });
  }
  const saldo = Math.max(0, Math.min(acertos, 100) - erros), teto = Math.max(0, 100 - erros);
  return { acertos, erros, semanas, saldo, teto, reais: saldo * REAIS_POR_PONTO, perdidos: erros * REAIS_POR_PONTO, linha, lista };
}
// Mesmo contrato das rules (a regra é a guarda real; isto dá a mensagem clara antes de gravar).
export function montarLancamento({ id, pessoa, tipo, itemId, pontos, motivo, autor, autorEmail, agora = new Date() }) {
  const alvo = pessoaPorNome(pessoa), quem = pessoaPorEmail(autorEmail), chris = autorEmail === 'christopherveloso0@gmail.com';
  if (!alvo) throw Error('Escolha uma pessoa da equipe.');
  if (!chris && !(quem && quem.pessoa === 'Amanda')) throw Error('Só o Chris e a Amanda lançam no gráfico.');
  if (alvo.email === autorEmail) throw Error('Ninguém lança no próprio gráfico.');
  if (alvo.pessoa === 'Amanda' && !chris) throw Error('O gráfico da Amanda é lançado só pelo Chris.');
  const texto = String(motivo || '').trim();
  if (texto.length > 600) throw Error('Escreva o motivo em até 600 letras.');
  let item = itemId, nome = '';
  if (tipo === 'anotacao') { if (texto.length < 3) throw Error('Escreva a anotação.'); item = 'anotacao'; nome = 'Anotação'; pontos = 0; }
  else {
    const it = itensPara(pessoa, tipo).find(x => x.id === itemId);
    if (!it) throw Error('Escolha um item da lista.');
    nome = it.texto;
    if (tipo === 'acerto') pontos = it.pontos;
    else {
      pontos = Number(pontos || it.pontos);
      if (!Number.isInteger(pontos) || pontos < 1 || pontos > 100) throw Error('Valor do erro inválido.');
      if (!chris && !VALORES_ERRO_TABELA.includes(pontos)) throw Error('Só o Chris muda o valor de um erro.');
      if (texto.length < 5) throw Error('Escreva o motivo do erro: a pessoa vai ler.');
    }
  }
  if (!/^cap279_[a-z0-9]{12,40}$/.test(id || '')) throw Error('Identificador inválido.');
  const dia = hojeSP(agora);
  return { id, schema: 1, ciclo: cicloDe(dia), dia, pessoa: alvo.pessoa, pessoaEmail: alvo.email, tipo, item, itemTexto: nome, pontos, motivo: texto, lancadoPor: chris ? 'Chris' : 'Amanda', lancadoPorEmail: autorEmail };
}

/* ======================== TELA ======================== */
const CSS = `
.cap279{--c-ok:var(--green,#4caf72);--c-er:var(--red,#e07a7a);--c-y:var(--yellow,#FBBC19);--c-line:var(--line,#3A3A3D);--c-paper:var(--paper,#26272a);--c-mut:var(--muted,#8a8a8d);--c-fg:var(--offwhite,#F0F1ED);display:flex;flex-direction:column;gap:18px;color:var(--c-fg);max-width:1100px}
.cap279 *{box-sizing:border-box}
.cap279 .cap-top{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}
.cap279 .cap-ciclo{display:flex;gap:6px;align-items:center;font-weight:700}
.cap279 .cap-voltar{align-self:flex-start}
.cap279 .cap-ciclo button,.cap279 .cap-voltar{background:var(--c-paper);border:1px solid var(--c-line);color:var(--c-fg);border-radius:8px;padding:6px 11px;cursor:pointer;font:inherit}
.cap279 .cap-sub{color:var(--c-mut);font-size:13px}
.cap279 .cap-treino{background:rgba(251,188,25,.12);border:1px solid rgba(251,188,25,.5);color:var(--c-y);padding:9px 12px;border-radius:10px;font-size:13.5px}
.cap279 .cap-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
.cap279 .cap-card{background:var(--c-paper);border:1px solid var(--c-line);border-radius:14px;padding:14px;display:flex;gap:12px;align-items:center;cursor:pointer;text-align:left;color:var(--c-fg);font:inherit;min-width:0}
.cap279 .cap-card:hover{border-color:var(--c-y)}
.cap279 .cap-card b{display:block;font-size:15px}
.cap279 .cap-mini{width:62px;height:62px;flex:none}
.cap279 .cap-total{background:var(--c-paper);border:1px solid var(--c-line);border-radius:12px;padding:12px 14px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
.cap279 .cap-grid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:16px}
.cap279 .cap-grid.um{grid-template-columns:minmax(0,760px)}
@media (max-width:900px){.cap279 .cap-grid{grid-template-columns:minmax(0,1fr)}}
.cap279 .cap-pane{background:var(--c-paper);border:1px solid var(--c-line);border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:14px;min-width:0}
.cap279 .cap-score{display:flex;gap:18px;align-items:center;flex-wrap:wrap}
.cap279 .cap-ring{position:relative;width:160px;height:160px;flex:none}
.cap279 .cap-ring>svg{width:100%;height:100%;display:block}
.cap279 .cap-ring .cap-c{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.cap279 .cap-pct{font-size:36px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1}
.cap279 .cap-ring .cap-face{width:50px;height:32px;margin-bottom:4px;display:block}
.cap279 .cap-face path{transition:d .4s}
.cap279 .cap-big{font-size:28px;font-weight:900;font-variant-numeric:tabular-nums}
.cap279 .cap-teto{display:inline-block;font-size:12.5px;padding:4px 10px;border-radius:999px;background:var(--redbg,#3a2323);color:var(--c-er)}
.cap279 .cap-teto.ok{background:var(--greenbg,#1e3428);color:var(--c-ok)}
.cap279 .cap-chart{width:100%;height:auto;display:block}
.cap279 .cap-feed{display:flex;flex-direction:column;gap:6px}
.cap279 .cap-row{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:10px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.03);font-size:13.5px}
.cap279 .cap-row .d{color:var(--c-mut);font-size:12px;font-variant-numeric:tabular-nums}
.cap279 .cap-row small{display:block;color:var(--c-mut);font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere}
.cap279 .cap-row .v{font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums}
.cap279 .cap-row.acerto .v{color:var(--c-ok)}.cap279 .cap-row.erro .v{color:var(--c-er)}.cap279 .cap-row.anotacao .v{color:#7fb3e8}
.cap279 .cap-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.cap279 .cap-tab{border:1px solid var(--c-line);background:transparent;color:var(--c-fg);border-radius:10px;padding:10px 4px;font:700 14px inherit;cursor:pointer}
.cap279 .cap-tab[aria-selected="true"][data-tipo="acerto"]{background:var(--greenbg,#1e3428);border-color:var(--c-ok);color:var(--c-ok)}
.cap279 .cap-tab[aria-selected="true"][data-tipo="erro"]{background:var(--redbg,#3a2323);border-color:var(--c-er);color:var(--c-er)}
.cap279 .cap-tab[aria-selected="true"][data-tipo="anotacao"]{background:#1f2c3a;border-color:#7fb3e8;color:#7fb3e8}
.cap279 .cap-itens{display:flex;flex-direction:column;gap:6px}
.cap279 .cap-item{display:flex;justify-content:space-between;gap:10px;align-items:center;text-align:left;border:1px solid var(--c-line);background:transparent;color:var(--c-fg);border-radius:10px;padding:10px 12px;font:500 14px inherit;cursor:pointer}
.cap279 .cap-item[aria-pressed="true"]{border-color:var(--c-y);background:rgba(251,188,25,.08)}
.cap279 .cap-item small{display:block;color:var(--c-mut);font-size:11px}
.cap279 .cap-item .p{font-weight:800;white-space:nowrap}
.cap279 .cap-item.acerto .p{color:var(--c-ok)}.cap279 .cap-item.erro .p{color:var(--c-er)}
.cap279 textarea,.cap279 select{width:100%;background:var(--deep,#212123);color:var(--c-fg);border:1px solid var(--c-line);border-radius:10px;padding:9px;font:14px inherit}
.cap279 textarea{min-height:64px;resize:vertical}
.cap279 .cap-conf{border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:10px;border:1px solid var(--c-line)}
.cap279 .cap-conf.acerto{border-color:var(--c-ok);background:var(--greenbg,#1e3428)}
.cap279 .cap-conf.erro{border-color:var(--c-er);background:var(--redbg,#3a2323)}
.cap279 .cap-btn{position:relative;overflow:hidden;border:0;border-radius:10px;padding:12px;font:800 15px inherit;cursor:pointer;background:var(--c-y);color:#1b1b1b;touch-action:none;user-select:none;-webkit-user-select:none}
.cap279 .cap-btn.acerto{background:var(--c-ok);color:#0e1a12}.cap279 .cap-btn.erro{background:var(--c-er);color:#2a0f0f}
.cap279 .cap-btn.ghost{background:transparent;color:var(--c-fg);border:1px solid var(--c-line)}
.cap279 .cap-btn:disabled{opacity:.6;cursor:wait}
.cap279 .cap-btn .fill{position:absolute;inset:0;background:rgba(0,0,0,.28);transform-origin:left;transform:scaleX(0)}
.cap279 .cap-btn span{position:relative}
.cap279 .cap-toast{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.07)}
.cap279 .cap-msg{font-size:13.5px}
.cap279 .cap-msg.erro{color:var(--c-er)}
.cap279 .shake{animation:cap279shake .5s}
.cap279 .pop{animation:cap279pop .6s cubic-bezier(.2,1.6,.4,1)}
@keyframes cap279shake{20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(3px)}}
@keyframes cap279pop{40%{transform:scale(1.1)}}
.cap279-fx{position:fixed;inset:0;pointer-events:none;z-index:9999;width:100%;height:100%}
@media (prefers-reduced-motion:reduce){.cap279 *{animation:none!important;transition:none!important}}
`;
const C = 2 * Math.PI * 70;
const cor = s => s >= 70 ? '#4caf72' : s >= 35 ? '#FBBC19' : '#e07a7a';
const boca = (s, triste) => triste ? 'M11 28 Q25 16 39 28' : s >= 35 ? 'M9 20 Q25 32 41 20' : 'M11 24 L39 24';
// CP284 (01/12, Chris): todo valor em % e R$.
const valorTexto = l => l.tipo === 'acerto' ? `+${l.pontos}% (+R$ ${l.pontos * REAIS_POR_PONTO})` : l.tipo === 'erro' ? `−${l.pontos}% (−R$ ${l.pontos * REAIS_POR_PONTO})` : 'nota';
function anel(saldo, teto, tam = 160, com = true) {
  return `<svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="70" fill="none" stroke="#3A3A3D" stroke-width="14"/>
  <circle cx="80" cy="80" r="70" fill="none" stroke="#e07a7a" stroke-opacity=".35" stroke-width="14" transform="rotate(-90 80 80)" stroke-dasharray="0 ${C * teto / 100} ${C * (1 - teto / 100)} 0"/>
  <circle data-arco cx="80" cy="80" r="70" fill="none" stroke="${cor(saldo)}" stroke-width="14" stroke-linecap="round" transform="rotate(-90 80 80)" stroke-dasharray="${C * saldo / 100} ${C}" style="transition:stroke-dasharray .9s cubic-bezier(.3,1.3,.5,1)"/>
  ${com ? '' : `<text x="80" y="92" text-anchor="middle" fill="#F0F1ED" font-size="36" font-weight="900">${saldo}%</text>`}</svg>`;
}
function grafico(ciclo, linha) {
  const { inicio, fim } = intervaloDo(ciclo), d0 = Date.parse(inicio + 'T12:00:00Z'), total = Math.round((Date.parse(fim + 'T12:00:00Z') - d0) / 864e5);
  const W = 480, H = 170, L = 34, R = 12, T = 12, B = 26, w = W - L - R, h = H - T - B;
  const xi = dia => L + w * Math.max(0, Math.min(total, Math.round((Date.parse(dia + 'T12:00:00Z') - d0) / 864e5))) / total, y = v => T + h * (1 - v / 100);
  const hoje = hojeSP(), ate = hoje < inicio ? inicio : hoje > fim ? fim : hoje;
  let s = '';
  for (const v of [0, 50, 100]) s += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#3A3A3D" ${v ? 'stroke-dasharray="3 4"' : ''}/><text x="${L - 6}" y="${y(v) + 4}" fill="#8a8a8d" font-size="11" text-anchor="end">${v}%</text>`;
  s += `<text x="${L}" y="${H - 6}" fill="#8a8a8d" font-size="11">${br(inicio)}</text><text x="${W - R}" y="${H - 6}" fill="#8a8a8d" font-size="11" text-anchor="end">${br(fim)}</text>`;
  if (hoje >= inicio && hoje <= fim) s += `<line x1="${xi(hoje)}" x2="${xi(hoje)}" y1="${T}" y2="${T + h}" stroke="#FBBC19" stroke-opacity=".5" stroke-dasharray="2 3"/>`;
  const seq = [[inicio, 0]]; let cur = 0;
  for (const p of linha) { seq.push([p.dia, cur]); seq.push([p.dia, p.saldo]); cur = p.saldo; }
  seq.push([ate, cur]);
  const path = seq.map((p, i) => (i ? 'L' : 'M') + xi(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join(' ');
  s += `<path d="${path} L${xi(ate)} ${y(0)} L${xi(inicio)} ${y(0)} Z" fill="#4caf72" fill-opacity=".12"/><path d="${path}" fill="none" stroke="#4caf72" stroke-width="2.5" stroke-linejoin="round"/>`;
  let ant = 0; for (const p of linha) { if (p.saldo !== ant) s += `<circle cx="${xi(p.dia)}" cy="${y(p.saldo)}" r="3.5" fill="${p.saldo < ant ? '#e07a7a' : '#4caf72'}"/>`; ant = p.saldo; }
  s += `<circle cx="${xi(ate)}" cy="${y(cur)}" r="5" fill="#FBBC19"/>`;
  return `<svg class="cap-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Linha do ciclo: ${cur}%">${s}</svg>`;
}
function efeitos() {
  let cv = null, cx = null, parts = [], raf = null;
  const reduz = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pronto = () => {
    if (cv?.isConnected) return true;
    cv = document.createElement('canvas'); cv.className = 'cap279-fx'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
    cx = cv.getContext('2d'); if (!cx) return false;
    const dpr = window.devicePixelRatio || 1; cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); return true;
  };
  const loop = () => {
    cx.clearRect(0, 0, innerWidth, innerHeight); parts = parts.filter(p => p.vida > 0);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vida--; p.rot += p.vr; cx.save(); cx.globalAlpha = Math.min(1, p.vida / 30); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillStyle = p.c;
      if (p.gota) { cx.beginPath(); cx.ellipse(0, 0, 2, 6, 0, 0, 7); cx.fill(); } else cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); cx.restore();
    }
    if (parts.length) raf = requestAnimationFrame(loop); else { raf = null; cv.remove(); }
  };
  const ir = () => { if (!raf) raf = requestAnimationFrame(loop); };
  return {
    festa(el) { if (reduz() || !el || !pronto()) return; const r = el.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2, cs = ['#FBBC19', '#4caf72', '#F0F1ED', '#7fb3e8'];
      for (let i = 0; i < 90; i++) { const a = Math.random() * 6.28, v = 3 + Math.random() * 6; parts.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, g: .18, vida: 70 + Math.random() * 40, s: 6 + Math.random() * 6, rot: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cs[i % 4] }); } ir(); },
    chuva(el) { if (reduz() || !el || !pronto()) return; const r = el.getBoundingClientRect();
      for (let i = 0; i < 46; i++) parts.push({ x: r.left + Math.random() * r.width, y: r.top - 30 - Math.random() * 80, vx: 0, vy: 4 + Math.random() * 3, g: .05, vida: 50 + Math.random() * 20, rot: 0, vr: 0, c: '#7fb3e8', gota: true }); ir(); },
  };
}

// deps: { somenteLeitura (link próprio: só ver), db, fs:{collection,doc,getDocs,setDoc,query,where,serverTimestamp}, pessoaAtual, emailAtual, avisarChris(titulo,descricao), novoId() }
export function montarCapacidadeCp279(raiz, deps) {
  if (!raiz) return null;
  if (!document.getElementById('cap279css')) { const st = document.createElement('style'); st.id = 'cap279css'; st.textContent = CSS; document.head.appendChild(st); }
  const email = String(deps.emailAtual || '').trim().toLowerCase();
  const gestao = email === 'christopherveloso0@gmail.com' || email === 'amandachamorrosm@gmail.com';
  const eu = pessoaPorEmail(email);
  const fx = efeitos();
  // CP282 (30/11, Chris): só ciclos de 15/12/2026 em diante; o treino de novembro some da tela (os dados ficam no banco).
  // CP283 (30/11, Chris: "Deixe livre agora pode liberar"): enquanto o ciclo de hoje for o treino (15/11 → 14/12), ele abre e aceita lançamentos.
  const cicloHoje = () => cicloDe(hojeSP());
  const primeiro = /^\d{4}-\d{2}$/.test(deps.primeiroCiclo || '') ? deps.primeiroCiclo : (cicloHoje() === CICLO_TREINO ? CICLO_TREINO : PRIMEIRO_CICLO);
  const ultimo = () => { const h = cicloHoje(); return h > PRIMEIRO_CICLO ? h : PRIMEIRO_CICLO; };
  const s = { ciclo: cicloHoje() >= primeiro ? cicloHoje() : ultimo(), lanc: [], carregado: false, erro: '', aberta: gestao ? '' : (eu?.pessoa || ''), tipo: 'acerto', escolha: null, pend: null, ultimo: {}, efeito: '' };
  const novoId = deps.novoId || (() => 'cap279_' + (crypto.randomUUID?.() || String(Math.random()).slice(2) + Date.now()).replace(/-/g, '').toLowerCase().slice(0, 32));
  let vivo = true;
  const $ = sel => raiz.querySelector(sel);
  async function carregar() {
    s.carregado = false; s.erro = ''; desenhar();
    const { collection, getDocs, query, where } = deps.fs;
    try {
      const col = collection(deps.db, COLECAO);
      const q = gestao ? query(col, where('ciclo', '==', s.ciclo)) : query(col, where('pessoaEmail', '==', email), where('ciclo', '==', s.ciclo));
      const snap = await getDocs(q);
      if (!vivo) return;
      s.lanc = snap.docs.map(d => ({ ...d.data(), ordem: d.data().criadoEm?.toMillis?.() ? String(d.data().criadoEm.toMillis()).padStart(15, '0') : '' }));
      s.carregado = true;
    } catch (e) { s.erro = 'Não consegui abrir o gráfico agora (' + (e?.code || e?.message || 'sem conexão') + '). Tente de novo em instantes.'; }
    desenhar();
  }
  const doPessoa = p => s.lanc.filter(l => l.pessoa === p);
  function topo() {
    return `<div class="cap-top"><div><h1>📈 Gráfico de <span class="y">Capacidade</span></h1><div class="cap-sub">Cada 1% = R$ ${REAIS_POR_PONTO}. Acertos somam até 100% (R$ ${BONUS}). Erro desconta e não volta.</div></div>
      <div class="cap-ciclo"><button type="button" data-cap="ciclo-ant" aria-label="Ciclo anterior" ${s.ciclo <= primeiro ? 'disabled' : ''}>‹</button><span data-cap-ciclo>${esc(textoCiclo(s.ciclo))}</span>
      <button type="button" data-cap="ciclo-prox" aria-label="Próximo ciclo" ${s.ciclo >= ultimo() ? 'disabled' : ''}>›</button></div></div>
      ${cicloHoje() < s.ciclo ? `<div class="cap-treino">O primeiro ciclo começa em ${br(intervaloDo(s.ciclo).inicio)}/${intervaloDo(s.ciclo).inicio.slice(0, 4)}. Os lançamentos abrem nesse dia.</div>` : ehTreino(s.ciclo) ? `<div class="cap-treino">Treino: o que for lançado até 14/12 aparece aqui, mas não vale bônus. O primeiro ciclo de verdade começa em 15/12/2026 e é pago em 15/01/2027.</div>` : ''}`;
  }
  function cartoes() {
    // CP284: quem é da gestão e também tem gráfico (Amanda) vê o próprio cartão primeiro, só para ler.
    const lista = [...EQUIPE.filter(p => p.email === email), ...EQUIPE.filter(p => p.email !== email)];
    const contas = lista.map(p => ({ p, c: calcular(doPessoa(p.pessoa)) }));
    const total = contas.reduce((a, x) => a + x.c.reais, 0);
    return `<div class="cap-total"><span>${ehTreino(s.ciclo) ? 'Total do treino (não é pago)' : 'Total de bônus da equipe neste ciclo (até agora)'}</span><b class="num" data-cap-total>R$ ${total}</b></div>
      <div class="cap-cards">${contas.map(({ p, c }) => `<button type="button" class="cap-card" data-cap="abrir" data-pessoa="${esc(p.pessoa)}">
        <span class="cap-mini">${anel(c.saldo, c.teto, 62, false)}</span><span><b>${p.email === email ? 'Meu gráfico' : esc(p.pessoa)}</b><span class="cap-sub">${p.email === email ? esc(p.pessoa) + ' · ' : ''}${esc(p.funcao)}</span><br><span class="num">R$ ${c.reais}${c.erros ? ` · <span style="color:var(--red,#e07a7a)">−R$ ${c.perdidos}</span>` : ''}</span></span></button>`).join('')}</div>`;
  }
  function detalhe(pessoa) {
    const c = calcular(doPessoa(pessoa)), ant = s.ultimo[pessoa] ?? c.saldo, falta = c.teto - c.saldo;
    const p = pessoaPorNome(pessoa);
    const podeLancar = !deps.somenteLeitura && gestao && p && p.email !== email && (p.pessoa !== 'Amanda' || email === 'christopherveloso0@gmail.com') && s.ciclo === cicloDe(hojeSP());
    const feed = c.lista.slice().reverse().map(l => `<div class="cap-row ${esc(l.tipo)}" data-cap-lanc="${esc(l.id)}"><span class="d">${esc(br(dataDo(l)))}</span>
      <div>${esc(l.itemTexto)}${l.motivo ? `<small>${esc(l.motivo)}</small>` : ''}<small>lançado por ${esc(l.lancadoPor)}</small></div><span class="v">${valorTexto(l)}</span></div>`).join('');
    return `${gestao ? `<button type="button" class="cap-voltar" data-cap="voltar">‹ Equipe</button>` : ''}
    <div class="cap-grid${podeLancar ? '' : ' um'}"><div class="cap-pane" data-cap-painel>
      <div class="cap-sub">${esc(pessoa)} · ${esc(p?.funcao || '')}</div>
      <div class="cap-score"><div class="cap-ring" data-cap-anel>${anel(ant, c.teto)}<div class="cap-c">
        <svg class="cap-face" viewBox="0 0 50 32" aria-hidden="true"><circle cx="14" cy="8" r="4" fill="#F0F1ED"/><circle cx="36" cy="8" r="4" fill="#F0F1ED"/><path data-cap-boca d="${boca(c.saldo, s.efeito === 'erro')}" stroke="#F0F1ED" stroke-width="4" fill="none" stroke-linecap="round"/></svg>
        <div class="cap-pct" data-cap-pct>${c.saldo}%</div></div></div>
        <div style="display:flex;flex-direction:column;gap:6px;min-width:0"><span class="cap-sub">${p && p.email === email ? 'Seu bônus até agora' : `Bônus de ${esc(pessoa)} até agora`} (${c.saldo}%)</span><span class="cap-big" data-cap-reais>R$ ${c.reais}</span>
        <span class="cap-sub">${falta > 0 ? `Faltam R$ ${falta * REAIS_POR_PONTO} para o máximo do mês` : c.teto > 0 ? 'Chegou no máximo do mês 🎉' : ''}</span>
        <span class="cap-teto ${c.erros ? '' : 'ok'}" data-cap-teto>${c.erros ? `Máximo possível agora: R$ ${c.teto * REAIS_POR_PONTO} (perdeu R$ ${c.perdidos} em erros)` : `Máximo possível: R$ ${BONUS}`}</span>
        <span class="cap-sub">Semanas em dia: ${c.semanas} de ${MAX_SEMANAS} (cada uma vale +15% = R$ 45)</span></div></div>
      ${grafico(s.ciclo, c.linha)}
      <div class="cap-sub" style="font-weight:700">Lançamentos</div>
      <div class="cap-feed">${feed || '<p class="cap-sub">Nenhum lançamento neste ciclo ainda. O gráfico começa em 0%.</p>'}</div>
    </div>
    ${podeLancar ? `<div class="cap-pane" data-cap-lancar>${painelLancar(pessoa, c)}</div>` : gestao && deps.somenteLeitura ? '<p class="cap-sub">Para lançar, abra a aba Capacidade no Escritório.</p>' : ''}</div>`;
  }
  function painelLancar(pessoa, c) {
    const t = s.tipo, chris = email === 'christopherveloso0@gmail.com';
    const tabs = ['acerto', 'erro', 'anotacao'].map(k => `<button type="button" class="cap-tab" role="tab" data-cap="tipo" data-tipo="${k}" aria-selected="${k === t}">${k === 'acerto' ? 'Acerto' : k === 'erro' ? 'Erro' : 'Anotação'}</button>`).join('');
    let corpo = '';
    if (t === 'anotacao') corpo = `<label class="cap-sub" for="cap279nota">Anotação sobre ${esc(pessoa)} (fora da função). Vale 0 ponto.</label><textarea id="cap279nota" maxlength="600" placeholder="Ex.: ficou até mais tarde para fechar a postagem da Stokki."></textarea>`;
    else corpo = `<div class="cap-itens">${itensPara(pessoa, t).map(it => {
      const semanaCheia = it.id === 'ac_semana' && c.semanas >= MAX_SEMANAS;
      return `<button type="button" class="cap-item ${t}" data-cap="item" data-item="${it.id}" aria-pressed="${s.escolha?.id === it.id}" ${semanaCheia ? 'disabled title="Já tem 4 semanas em dia neste ciclo"' : ''}><span>${esc(it.texto)}<small>${esc(GRUPOS[it.grupo])}${semanaCheia ? ' · já tem 4 neste ciclo' : ''}</small></span><span class="p">${valorTexto({ tipo: t, pontos: it.pontos })}</span></button>`;
    }).join('')}</div>`;
    let conf = '';
    const e = s.escolha;
    if (s.pend) conf = `<div class="cap-toast"><span data-cap-contagem>Gravando em ${s.pend.seg}s…</span><button type="button" class="cap-btn ghost" data-cap="cancelar"><span>Cancelar</span></button></div>`;
    else if (t === 'anotacao') conf = `<button type="button" class="cap-btn" data-cap="gravar"><span>Salvar anotação</span></button>`;
    else if (e && t === 'acerto') conf = `<div class="cap-conf acerto"><b>${esc(pessoa)} ganha ${valorTexto({ tipo: 'acerto', pontos: e.pontos })}</b><span class="cap-sub">${esc(e.texto)}</span>
      <label class="cap-sub" for="cap279motivo">Comentário (opcional)</label><textarea id="cap279motivo" maxlength="600"></textarea>
      <button type="button" class="cap-btn acerto" data-cap="gravar"><span>Lançar acerto</span></button></div>`;
    else if (e && t === 'erro') conf = `<div class="cap-conf erro"><b data-cap-resumo-erro>${esc(pessoa)} perde ${valorTexto({ tipo: 'erro', pontos: s.valorErro || e.pontos })}. Definitivo: depois de gravado, não tem volta.</b><span class="cap-sub">${esc(e.texto)}</span>
      ${chris ? `<label class="cap-sub" for="cap279valor">Valor do desconto</label><select id="cap279valor">${[...new Set([e.pontos, ...VALORES_ERRO_CHRIS])].sort((a, b) => a - b).map(v => `<option value="${v}" ${v === (s.valorErro || e.pontos) ? 'selected' : ''}>R$ ${v * REAIS_POR_PONTO}${v === e.pontos ? ' (tabela)' : ''}</option>`).join('')}</select>` : ''}
      <label class="cap-sub" for="cap279motivo">Motivo que ${esc(pessoa)} vai ler (obrigatório)</label><textarea id="cap279motivo" maxlength="600" placeholder="Ex.: vídeo 2 da Vitalle saiu com o telefone errado."></textarea>
      <button type="button" class="cap-btn erro" data-cap="segurar"><span class="fill"></span><span>Segure para lançar o erro</span></button></div>`;
    return `<div class="cap-sub" style="font-weight:700">Lançar para ${esc(pessoa)}</div><div class="cap-tabs" role="tablist">${tabs}</div>${corpo}${conf}<div class="cap-msg" data-cap-msg aria-live="polite">${esc(s.msg || '')}</div>`;
  }
  function desenhar() {
    if (!vivo || !raiz.isConnected) return;
    const rascunho = { motivo: $('#cap279motivo')?.value, nota: $('#cap279nota')?.value };
    let corpo;
    if (!gestao && !eu) { raiz.innerHTML = '<div class="cap279"><h1>📈 Gráfico de <span class="y">Capacidade</span></h1><p class="cap-sub">Você não participa do Gráfico de Capacidade. Se isso estiver errado, fale com a Amanda.</p></div>'; return; }
    else if (s.erro) corpo = `<p class="cap-msg erro">${esc(s.erro)}</p><button type="button" class="cap-btn ghost" data-cap="recarregar"><span>Tentar de novo</span></button>`;
    else if (!s.carregado) corpo = '<p class="cap-sub">Abrindo o gráfico…</p>';
    else corpo = s.aberta ? detalhe(s.aberta) : cartoes();
    raiz.innerHTML = `<div class="cap279">${topo()}${corpo}</div>`;
    if (rascunho.motivo != null && $('#cap279motivo')) $('#cap279motivo').value = rascunho.motivo;
    if (rascunho.nota != null && $('#cap279nota')) $('#cap279nota').value = rascunho.nota;
    const arco = $('[data-arco]');
    if (s.aberta && s.carregado && arco) {
      const c = calcular(doPessoa(s.aberta));
      requestAnimationFrame(() => { arco.setAttribute('stroke-dasharray', `${C * c.saldo / 100} ${C}`); arco.setAttribute('stroke', cor(c.saldo)); });
      const ant = s.ultimo[s.aberta];
      if (ant != null && ant !== c.saldo) contar($('[data-cap-pct]'), ant, c.saldo, v => v + '%'), contar($('[data-cap-reais]'), ant * REAIS_POR_PONTO, c.reais, v => 'R$ ' + v);
      s.ultimo[s.aberta] = c.saldo;
      const anelEl = $('[data-cap-anel]'), painel = $('[data-cap-painel]');
      if (s.efeito === 'acerto') { anelEl?.classList.add('pop'); fx.festa(anelEl); }
      if (s.efeito === 'erro') { painel?.classList.add('shake'); fx.chuva(anelEl); }
      s.efeito = '';
    }
    const seg = $('[data-cap="segurar"]'); if (seg) segurar(seg);
  }
  function contar(el, de, ate, fmt) {
    if (!el) return; const t0 = performance.now();
    const passo = t => { const k = Math.min(1, (t - t0) / 700); el.textContent = fmt(Math.round(de + (ate - de) * (1 - Math.pow(1 - k, 3)))); if (k < 1 && el.isConnected) requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
    setTimeout(() => { if (el.isConnected) el.textContent = fmt(ate); }, 800); // aba em segundo plano pausa a animação: o número final nunca fica para trás
  }
  function segurar(btn) {
    let raf = null; const fill = btn.querySelector('.fill'), D = 1400;
    const parar = () => { cancelAnimationFrame(raf); raf = null; if (fill) fill.style.transform = 'scaleX(0)'; };
    const comecar = ev => { ev.preventDefault(); if (raf) return; const t0 = performance.now();
      const tick = t => { const k = Math.min(1, (t - t0) / D); if (fill) fill.style.transform = `scaleX(${k})`; if (k < 1) raf = requestAnimationFrame(tick); else { parar(); preparar(); } }; raf = requestAnimationFrame(tick); };
    btn.addEventListener('pointerdown', comecar); ['pointerup', 'pointerleave', 'pointercancel'].forEach(x => btn.addEventListener(x, parar));
    btn.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && !ev.repeat) comecar(ev); }); btn.addEventListener('keyup', parar);
    btn.addEventListener('click', ev => ev.preventDefault());
  }
  function preparar() {
    const pessoa = s.aberta, t = s.tipo; let reg;
    try {
      reg = montarLancamento({ id: novoId(), pessoa, tipo: t, itemId: s.escolha?.id, pontos: t === 'erro' ? (Number($('#cap279valor')?.value) || s.escolha?.pontos) : undefined,
        motivo: t === 'anotacao' ? $('#cap279nota')?.value : $('#cap279motivo')?.value, autorEmail: email });
    } catch (e) { s.msg = e.message; desenhar(); return; }
    s.msg = ''; s.pend = { reg, seg: 5, iv: null };
    s.pend.iv = setInterval(() => {
      if (!vivo) return clearInterval(s.pend?.iv);
      s.pend.seg--; const el = $('[data-cap-contagem]');
      if (s.pend.seg > 0) { if (el) el.textContent = `Gravando em ${s.pend.seg}s…`; return; }
      clearInterval(s.pend.iv); gravar(s.pend.reg);
    }, 1000);
    desenhar();
  }
  async function gravar(reg) {
    const { doc, setDoc, serverTimestamp } = deps.fs;
    const el = $('[data-cap-contagem]'); if (el) el.textContent = 'Gravando…';
    raiz.querySelector('[data-cap="cancelar"]')?.setAttribute('disabled', '');
    try {
      await setDoc(doc(deps.db, COLECAO, reg.id), { ...reg, criadoEm: serverTimestamp() });
      s.lanc.push({ ...reg, ordem: String(Date.now()).padStart(15, '0') });
      s.efeito = reg.tipo === 'acerto' ? 'acerto' : reg.tipo === 'erro' ? 'erro' : '';
      s.msg = reg.tipo === 'erro' ? 'Erro gravado. Fica no histórico para sempre.' : reg.tipo === 'acerto' ? 'Acerto gravado.' : 'Anotação gravada.';
      s.escolha = null; s.valorErro = 0;
      if (reg.tipo === 'erro' && reg.lancadoPor !== 'Chris' && deps.avisarChris) {
        try { await deps.avisarChris(`Capacidade: erro lançado para ${reg.pessoa} (−R$ ${reg.pontos * REAIS_POR_PONTO})`, `${reg.lancadoPor} lançou "${reg.itemTexto}" para ${reg.pessoa} no ciclo ${textoCiclo(reg.ciclo)}.\nMotivo: ${reg.motivo}\nO erro é definitivo e já aparece para ${reg.pessoa}.`); } catch (_) { /* o aviso não desfaz o lançamento */ }
      }
    } catch (e) {
      s.msg = /permission|insufficient/i.test(String(e?.code || e?.message)) ? 'O servidor recusou este lançamento. Nada foi gravado. Confira se ainda é o ciclo atual e recarregue a tela.' : 'Não consegui gravar (sem conexão?). Nada foi gravado. Tente de novo.';
    }
    s.pend = null; desenhar();
  }
  raiz.addEventListener('click', ev => {
    const b = ev.target.closest('[data-cap]'); if (!b || !raiz.contains(b) || b.disabled) return;
    const a = b.dataset.cap;
    if (a === 'abrir') { s.aberta = b.dataset.pessoa; s.tipo = 'acerto'; s.escolha = null; s.msg = ''; desenhar(); }
    else if (a === 'voltar') { if (s.pend) return; s.aberta = ''; s.msg = ''; desenhar(); }
    else if (a === 'ciclo-ant' || a === 'ciclo-prox') { if (s.pend) return; const novo = somarMes(s.ciclo, a === 'ciclo-ant' ? -1 : 1); if (novo < primeiro || novo > ultimo()) return; s.ciclo = novo; s.ultimo = {}; s.escolha = null; carregar(); }
    else if (a === 'recarregar') carregar();
    else if (a === 'tipo') { if (s.pend) return; s.tipo = b.dataset.tipo; s.escolha = null; s.msg = ''; desenhar(); }
    else if (a === 'item') { if (s.pend) return; const it = itensPara(s.aberta, s.tipo).find(x => x.id === b.dataset.item); s.escolha = it || null; s.valorErro = 0; s.msg = ''; desenhar(); }
    else if (a === 'gravar') { if (!s.pend) preparar(); }
    else if (a === 'cancelar') { if (s.pend) { clearInterval(s.pend.iv); s.pend = null; s.msg = 'Cancelado. Nada foi gravado.'; desenhar(); } }
  });
  raiz.addEventListener('change', ev => {
    if (ev.target.id === 'cap279valor') { s.valorErro = Number(ev.target.value) || 0; const r = $('[data-cap-resumo-erro]'); if (r) r.textContent = `${s.aberta} perde ${valorTexto({ tipo: 'erro', pontos: s.valorErro })}. Definitivo: depois de gravado, não tem volta.`; }
  });
  carregar();
  return { recarregar: carregar, destruir() { vivo = false; if (s.pend) clearInterval(s.pend.iv); raiz.replaceChildren(); }, get estado() { return { ...s }; } };
}
