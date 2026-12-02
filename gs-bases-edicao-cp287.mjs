// CP287 (02/12/2026, Chris) — Base editada. Muitos vídeos têm a base montada fora do editor (aqui no Mac) e o editor do vídeo
// (João Victor ou Helo) termina: efeitos sonoros, música, cor. A base fica presa ao MESMO card do vídeo (id = id do vídeo), nunca
// num card novo: troca de editor ou volta para correção não perdem a base. Coleção `bases_edicao_cp287`:
//   - só Chris/Amanda registram ou trocam a base; a anterior vai para `anteriores` (nada se apaga; rules não deixam apagar);
//   - o editor do vídeo marca "Peguei a base" (pegouPor/pegouEm, uma vez por versão);
//   - o link final do editor não pode ser o link da base (conferirEnvio), então ninguém aprova a base por engano.
// Sem ouvinte em tempo real: lê ao abrir cada tela (custo do Firebase).
export const COLECAO = 'bases_edicao_cp287';
export const FALTA = Object.freeze({ efeitos: 'efeitos sonoros', musica: 'música', cor: 'cor', outro: 'outro' });
export const HORAS_SEM_PEGAR = 4;
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ABERTOS = ['aguardando_edicao', 'correcao'];
const msData = v => v?.toDate ? v.toDate().getTime() : (v?.seconds ? v.seconds * 1000 : (typeof v === 'string' ? Date.parse(v) : NaN));
const dataBR = v => { const t = msData(v); return Number.isFinite(t) ? new Date(t).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'; };

export function linkValido(valor) {
  const v = String(valor || '').trim();
  let u; try { u = new URL(v); } catch { throw new Error('Cole o link completo da base no Drive (começa com https://).'); }
  if (u.protocol !== 'https:' || v.length > 500) throw new Error('O link da base precisa começar com https:// e ter até 500 caracteres.');
  return v;
}
const normalizar = l => String(l || '').trim().replace(/[?#].*$/, '').replace(/\/+$/, '').replace(/\/(view|edit|preview)$/, '');
export const mesmoLink = (a, b) => !!a && !!b && normalizar(a) === normalizar(b);
export const textoFalta = b => [...(b?.falta || []).filter(k => k !== 'outro').map(k => FALTA[k] || k), ...(b?.faltaOutro ? [b.faltaOutro] : [])].join(', ') || 'finalizar';

/** Estado da base para o painel: 'sem_pegar' | 'finalizando' | 'enviado' | 'fechado'. */
export function estadoBase(base, video) {
  if (!video || video.excluido) return 'fechado';
  if (ABERTOS.includes(video.status)) return base.pegouEm ? 'finalizando' : 'sem_pegar';
  if (video.status === 'aguardando_aprovacao') return 'enviado';
  return 'fechado';
}

/** Monta o documento novo (versão 1) ou a troca de base (versão +1, a anterior vai para o histórico). */
export function montarBase({ videoId, link, falta, faltaOutro, autor, autorEmail, anterior, carimbo }) {
  const lista = [...new Set((falta || []).filter(k => k in FALTA))];
  if (!lista.length && !String(faltaOutro || '').trim()) throw new Error('Marque o que o editor ainda precisa fazer (efeitos sonoros, música, cor ou outro).');
  if (lista.includes('outro') && !String(faltaOutro || '').trim()) throw new Error('Escreva o que é o "outro".');
  const d = { videoId, schema: 1, link: linkValido(link), falta: lista, faltaOutro: String(faltaOutro || '').trim().slice(0, 300),
    versao: anterior ? anterior.versao + 1 : 1, registradoPor: autor, registradoPorEmail: autorEmail, registradoEm: carimbo,
    anteriores: anterior ? [...(anterior.anteriores || []), { link: anterior.link, versao: anterior.versao, por: anterior.registradoPor, em: anterior.registradoEm }] : [] };
  if (anterior && mesmoLink(anterior.link, d.link)) throw new Error('Esse link já é a base atual. Para trocar, cole o link da versão nova.');
  return d;
}

async function lerBase(deps, videoId) {
  const s = await deps.fs.getDoc(deps.fs.doc(deps.db, COLECAO, videoId));
  return s.exists() ? s.data() : null;
}

/** Antes do editor enviar o final: o link não pode ser a base; se ele ainda não marcou "peguei", marca agora (o envio prova que pegou). */
// O envio do final nunca trava por causa da base: sem a regra publicada (permission-denied) não existe base gravada;
// a marca "peguei" é só um registro (quem não é o editor do vídeo, como a gestão, envia sem marcar).
export async function conferirEnvio(deps, videoId, linkFinal, pessoa) {
  let base;
  try { base = await lerBase(deps, videoId); } catch (e) { if (e?.code === 'permission-denied') return null; throw e; }
  if (!base) return null;
  if (mesmoLink(base.link, linkFinal)) throw Object.assign(new Error('Esse é o link da base editada, não o vídeo final. Termine a edição (' + textoFalta(base) + ') e cole o link do vídeo final.'), { recusa: true });
  if (!base.pegouEm) await deps.fs.updateDoc(deps.fs.doc(deps.db, COLECAO, videoId), { pegouPor: pessoa, pegouEmail: deps.emailAtual, pegouEm: deps.fs.serverTimestamp() }).catch(e => console.warn('base editada: marca de pegou não gravada', e?.code || e));
  return base;
}

// ---------- Ficha do vídeo (Chris e Amanda): registrar ou trocar a base ----------
export async function montarNoModal(el, deps) {
  const { videoId, video, gestao } = deps;
  const base = await lerBase(deps, videoId).catch(() => undefined);
  if (!el.isConnected) return;
  if (base === undefined) { el.innerHTML = '<div class="meta" style="color:var(--red);">Não consegui ler a base editada agora. Recarregue antes de mexer.</div>'; return; }
  const marcado = k => base?.falta?.includes(k) ? 'checked' : '';
  el.innerHTML = `<div class="field" style="margin-top:16px;border-top:1px dashed var(--line);padding-top:12px;" data-base287="${esc(videoId)}">
    <label>🧩 Base editada ${base ? '(versão ' + base.versao + ')' : ''}</label>
    ${base ? `<div class="meta"><a href="${esc(base.link)}" target="_blank" rel="noopener" style="color:var(--yellow);">Abrir a base ↗</a> · registrada por ${esc(base.registradoPor)} em ${dataBR(base.registradoEm)}</div>
      <div class="meta">Falta: <b>${esc(textoFalta(base))}</b> · ${base.pegouEm ? '✅ ' + esc(base.pegouPor) + ' pegou em ' + dataBR(base.pegouEm) : '⏳ ' + esc(video.editorAtribuido || 'o editor') + ' ainda não pegou'}</div>`
      : '<div class="meta">Use quando o vídeo foi editado em parte fora do editor (aqui no Mac) e o editor só finaliza.</div>'}
    ${gestao && ABERTOS.includes(video.status) ? `<input type="text" data-base287-link placeholder="${base ? 'Link da versão nova da base' : 'Link da base no Drive'}" style="margin-top:8px;">
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px;font-size:12px;">${Object.entries(FALTA).map(([k, t]) => `<label style="display:flex;gap:4px;align-items:center;"><input type="checkbox" data-base287-falta="${k}" ${marcado(k)}> ${t}</label>`).join('')}</div>
      <input type="text" data-base287-outro placeholder="O que mais falta (opcional)" value="${esc(base?.faltaOutro || '')}" style="margin-top:6px;">
      <button class="btn secondary" style="margin-top:8px;" data-base287-registrar>${base ? '🧩 Trocar a base' : '🧩 Registrar base editada'}</button>` : ''}
  </div>`;
  el.querySelector('[data-base287-registrar]')?.addEventListener('click', async ev => {
    const b = ev.currentTarget; b.disabled = true;
    try {
      const atual = await lerBase(deps, videoId);
      const d = montarBase({ videoId, link: el.querySelector('[data-base287-link]').value, falta: [...el.querySelectorAll('[data-base287-falta]:checked')].map(x => x.dataset.base287Falta),
        faltaOutro: el.querySelector('[data-base287-outro]').value, autor: deps.pessoa, autorEmail: deps.emailAtual, anterior: atual, carimbo: deps.fs.serverTimestamp() });
      await deps.fs.setDoc(deps.fs.doc(deps.db, COLECAO, videoId), d);
      deps.avisar?.((atual ? 'Base trocada' : 'Base registrada') + '. O ' + (video.editorAtribuido || 'editor') + ' vê no card do vídeo.');
      await montarNoModal(el, deps);
    } catch (e) { deps.avisar?.(e.message || 'Não consegui gravar a base.', 'erro'); b.disabled = false; }
  });
}

// ---------- Meus Vídeos (editor): ver a base e marcar "Peguei a base" ----------
export async function anexarEditor(cont, deps, ids) {
  for (const id of ids) {
    const card = cont.querySelector('#video_' + CSS.escape(id) + ', #correcao_' + CSS.escape(id));
    if (!card || card.querySelector('[data-base287-editor]')) continue;
    let base; try { base = await lerBase(deps, id); } catch { continue; }
    if (!base || !card.isConnected) continue;
    const caixa = document.createElement('div');
    caixa.dataset.base287Editor = id;
    caixa.className = 'avisoBanner'; caixa.style.cssText = 'border-color:var(--yellow);margin-top:10px;';
    const desenhar = b => {
      caixa.innerHTML = `<div class="icone">🧩</div><div class="texto">Base pronta — finalize: ${esc(textoFalta(b))}<span>
        <a href="${esc(b.link)}" target="_blank" rel="noopener" style="color:var(--yellow);font-weight:700;">Abrir a base no Drive ↗</a> (versão ${b.versao}, de ${esc(b.registradoPor)}).
        Termine em cima dela e cole abaixo o link do vídeo <b>final</b>.
        ${b.pegouEm ? '<br>✅ Você pegou em ' + dataBR(b.pegouEm) + '.' : '<br><button class="btn" style="width:auto;padding:6px 14px;margin-top:6px;" data-base287-pegar>✅ Peguei a base</button>'}</span></div>`;
      caixa.querySelector('[data-base287-pegar]')?.addEventListener('click', async ev => {
        ev.currentTarget.disabled = true;
        try {
          await deps.fs.updateDoc(deps.fs.doc(deps.db, COLECAO, id), { pegouPor: deps.pessoa, pegouEmail: deps.emailAtual, pegouEm: deps.fs.serverTimestamp() });
          desenhar(await lerBase(deps, id));
        } catch (e) { deps.avisar?.('Não consegui registrar. Recarregue e tente de novo.', 'erro'); ev.currentTarget.disabled = false; }
      });
    };
    desenhar(base);
    card.querySelector('.top')?.after(caixa);
  }
}

// ---------- Gerência → Vídeos (Chris e Amanda): o controle ----------
export async function montarPainel(el, deps) {
  el.textContent = 'Carregando as bases editadas…';
  let bases;
  try { bases = (await deps.fs.getDocs(deps.fs.collection(deps.db, COLECAO))).docs.map(s => ({ id: s.id, ...s.data() })); }
  catch (e) { el.innerHTML = '<div class="card"><div class="meta" style="color:var(--red);">⚠️ Não consegui ler as bases editadas agora. Nenhum zero foi inferido.</div></div>'; return; }
  const linhas = [];
  for (const b of bases) {
    let v = null; try { const s = await deps.fs.getDoc(deps.fs.doc(deps.db, 'videos_producao', b.id)); v = s.exists() ? s.data() : null; } catch { v = undefined; }
    const estado = v === undefined ? 'sem_pegar' : estadoBase(b, v);
    if (estado === 'fechado') continue;
    const horas = (deps.agora || Date.now()) - msData(b.registradoEm);
    linhas.push({ b, v: v || {}, estado, atrasado: estado === 'sem_pegar' && horas > HORAS_SEM_PEGAR * 3600e3 });
  }
  if (!el.isConnected) return;
  const GRUPOS = [['sem_pegar', '⏳ Base enviada — editor ainda não pegou'], ['finalizando', '🎬 Editor finalizando'], ['enviado', '📤 Final enviado — esperando aprovação']];
  const editores = [...new Set(linhas.map(l => l.v.editorAtribuido || 'sem editor'))].sort();
  const item = l => `<div class="item" style="cursor:pointer;${l.atrasado ? 'border-left:3px solid var(--red);' : ''}" data-base287-abrir="${esc(l.b.id)}">
      <div class="top"><div class="nome">${esc(l.v.titulo || l.b.id)}</div>${l.v.prazoEntrega ? '<span class="selo ' + (l.v.prazoEntrega < (deps.hoje || '') && l.estado !== 'enviado' ? 'atrasado' : 'pendente') + '">prazo ' + esc(l.v.prazoEntrega.split('-').reverse().join('/')) + '</span>' : ''}</div>
      <div class="meta">Falta: ${esc(textoFalta(l.b))} · base de ${dataBR(l.b.registradoEm)}${l.b.pegouEm ? ' · pegou ' + dataBR(l.b.pegouEm) : ''}${l.atrasado ? ' · <b style="color:var(--red);">ninguém pegou há mais de ' + HORAS_SEM_PEGAR + 'h</b>' : ''}</div></div>`;
  el.innerHTML = `<div class="card metaSec" data-bases287-painel>
    <div class="metaSecTit">🧩 Bases editadas — ${linhas.length} em aberto</div>
    <div class="desc" style="margin-bottom:10px;">Vídeos com a base montada fora do editor. Cada um só sai daqui quando o editor envia o final e ele é aprovado. Para registrar uma base, abra o vídeo (no Travado agora, aqui ou na distribuição) e use "🧩 Registrar base editada".</div>
    ${linhas.length ? editores.map(ed => `<div class="faixaDem" data-base287-editor-grupo="${esc(ed)}"><div class="faixaHead">${esc(ed)} <span class="qtd">(${linhas.filter(l => (l.v.editorAtribuido || 'sem editor') === ed).length})</span></div>
      ${GRUPOS.map(([k, t]) => { const ls = linhas.filter(l => (l.v.editorAtribuido || 'sem editor') === ed && l.estado === k); return ls.length ? `<div class="meta" style="margin:8px 0 4px;font-weight:700;" data-base287-grupo="${k}">${t} (${ls.length})</div>` + ls.map(item).join('') : ''; }).join('')}
    </div>`).join('') : '<div class="empty">Nenhuma base editada em aberto.</div>'}
  </div>`;
  el.querySelectorAll('[data-base287-abrir]').forEach(x => x.addEventListener('click', () => deps.abrirVideo?.(x.dataset.base287Abrir)));
}
