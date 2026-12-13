/*
 * CP315 — "Escolher a saída correta" (Chris, 12/12/2026: "Pode criar"). Duas saídas datadas diferentes do mesmo cliente travam parte do
 * Financeiro. A escolha é sempre humana, para qualquer cliente: abrir a lista não grava; confirmar relê tudo no servidor, aponta a ficha
 * para a saída escolhida e guarda as outras no histórico (soft-delete, com o estado anterior). Contrato e mensalidades não são tocados.
 */
const texto = v => String(v ?? '').trim();
const ativa = v => !!v && v.excluido !== true && !['cancelada', 'cancelado'].includes(texto(v.statusSaida).toLowerCase());
const dia = v => { const d = texto(v).slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.split('-').reverse().join('/') : ''; };
const MOTIVOS = { preco: 'Preço', resultado: 'Resultado', atendimento: 'Atendimento', mudanca_interna: 'Mudança interna do cliente', fim_projeto: 'Fim do projeto', outro: 'Outro' };

export function criarEscolhaSaidaCp315(d) {
  const { db, doc, getDoc, runTransaction, serverTimestamp, Core, lerFontes, hashDocumento, podeEscolher, nomeMes, esc, escAttr, mostrarToast, hojeLocal, aposEscolha } = d;
  let ocupado = false;
  const abertas = new Set(); // CP316: dado novo redesenha o Financeiro; a lista aberta continua aberta.

  const registros = (fontes, cliente) => {
    const conflito = Core.deduplicarSaidas(fontes?.saidas || []).conflitos.find(c => (c.codigo || c.motivo) === 'SAIDA_DUPLICADA_DIVERGENTE' && c.canonicalId === cliente);
    return conflito ? fontes.saidas.filter(v => v.canonicalId === cliente && ativa(v) && conflito.ids.includes(v.id)).sort((a, b) => a.id.localeCompare(b.id)) : [];
  };
  const ficha = (fontes, cliente) => (fontes?.clientes_config || []).find(v => v.id === cliente) || null;
  const contrato = (fontes, cliente) => (fontes?.contratos || []).find(v => v.id === cliente) || null;
  /** O que ainda diz outra coisa, para a pessoa decidir vendo e saber o próximo passo. */
  function diferencas(saida, cfg, ct) {
    const fora = [], naFicha = texto(cfg?.saidaProgramadaPara || cfg?.inativoDesde).slice(0, 10), ultima = texto(ct?.ultimaCompetenciaPagamento);
    if (naFicha && naFicha !== texto(saida.dataSaida).slice(0, 10)) fora.push(`a ficha diz saída em ${dia(naFicha)}`);
    if (ultima && ultima !== texto(saida.ultimaCompetenciaPagamento)) fora.push(`o contrato diz último mês ${nomeMes(ultima)}`);
    return fora;
  }

  function html(conflito, fontes) {
    if ((conflito.codigo || conflito.motivo) !== 'SAIDA_DUPLICADA_DIVERGENTE') return '';
    if (!podeEscolher()) return '<div class="desc" style="margin:6px 0 0;">Quem resolve é o Chris, na tela Financeiro.</div>';
    if (!fontes?.clientes_config) return '<div class="desc" style="margin:6px 0 0;">Para resolver, abra a tela Financeiro: o botão fica neste mesmo aviso.</div>';
    const cliente = texto(conflito.canonicalId), lista = registros(fontes, cliente), cfg = ficha(fontes, cliente), ct = contrato(fontes, cliente);
    if (lista.length < 2) return '';
    const linhas = lista.map(v => {
      const fora = diferencas(v, cfg, ct), quem = texto(v.criadoPor || v.atualizadoPor);
      return `<div class="item" style="margin-top:8px;"><b>Sai em ${esc(dia(v.dataSaida) || 'data não informada')} · último mês cobrado: ${esc(Core.competenciaValida(texto(v.ultimaCompetenciaPagamento)) ? nomeMes(v.ultimaCompetenciaPagamento) : 'não informado')}</b>
        <div class="meta">${esc([MOTIVOS[v.motivo] || texto(v.motivo), texto(v.motivoDetalhe)].filter(Boolean).join(': ') || 'Sem motivo registrado')}${quem ? ' · registrada por ' + esc(quem) : ''}</div>
        <div class="desc" style="margin:4px 0 0;">${fora.length ? 'Atenção: ' + esc(fora.join(' e ')) + '.' : '✔ Confere com a ficha e o contrato.'}</div>
        <button class="btn secondary" style="width:auto;margin-top:8px;" data-saida-correta-cp315="${escAttr(v.id)}" data-cliente="${escAttr(cliente)}">Esta é a correta</button></div>`;
    }).join('');
    return `<details data-escolher-saida-cp315="${escAttr(cliente)}"${abertas.has(cliente) ? ' open' : ''} style="margin-top:8px;"><summary class="btn secondary" style="width:auto;display:inline-block;cursor:pointer;">Escolher a saída correta</summary>
      <div class="desc" style="margin:8px 0 0;">Abrir esta lista não salva nada. As que não forem escolhidas vão para o histórico, sem serem apagadas. Contrato e mensalidades não mudam.</div>${linhas}</details>`;
  }

  async function escolher(cliente, saidaId, botao) {
    if (ocupado || !podeEscolher()) return false;
    ocupado = true; const rotulo = botao?.textContent;
    if (botao) { botao.disabled = true; botao.textContent = 'Conferindo…'; }
    try {
      const vistas = [...(botao?.closest('[data-escolher-saida-cp315]')?.querySelectorAll('[data-saida-correta-cp315]') || [])].map(b => b.dataset.saidaCorretaCp315).sort();
      const fontes = await lerFontes(), lista = registros(fontes, cliente), correta = lista.find(v => v.id === saidaId);
      if (!correta || JSON.stringify(lista.map(v => v.id).sort()) !== JSON.stringify(vistas)) throw new Error('As saídas deste cliente mudaram desde que a tela abriu. Confira a lista atualizada e escolha de novo.');
      const outras = lista.filter(v => v !== correta);
      if (!confirm(`Manter a saída de ${dia(correta.dataSaida) || 'data não informada'} e guardar ${outras.length === 1 ? 'a outra' : `as outras ${outras.length}`} no histórico? Nada é apagado; contrato e mensalidades não mudam.`)) return false;
      if (botao) botao.textContent = 'Salvando…';
      const cfgRef = doc(db, 'clientes_config', cliente), refs = lista.map(v => doc(db, 'clientes_encerrados', v.id));
      const puro = ({ canonicalId, id, ...resto }) => resto; // a leitura da tela acrescenta estes dois campos
      const cfgLida = ficha(fontes, cliente), esperado = await Promise.all([hashDocumento(cfgLida ? puro(cfgLida) : null), ...lista.map(v => hashDocumento(puro(v)))]);
      await runTransaction(db, async tx => {
        const snaps = await Promise.all([cfgRef, ...refs].map(r => tx.get(r)));
        const agora = await Promise.all(snaps.map(s => hashDocumento(s.exists() ? puro(s.data()) : null)));
        if (agora.some((h, i) => h !== esperado[i])) throw new Error('A ficha ou uma das saídas mudou enquanto você confirmava. Nada foi salvo; confira a lista e escolha de novo.');
        const em = serverTimestamp();
        if (snaps[0].exists()) tx.set(cfgRef, { saidaAtivaId: saidaId, atualizadoPor: 'Chris', atualizadoEm: em }, { merge: true });
        lista.forEach((v, i) => { if (v.id !== saidaId) tx.set(refs[i], {
          excluido: true, statusSaida: 'cancelada', motivoExclusao: 'Outra saída foi escolhida como a correta no Financeiro',
          unificadoNoId: saidaId, unificadoEm: em, unificadoPor: 'Chris',
          escolhaSaidaCp315: { versao: 1, escolhida: saidaId, anterior: { excluido: v.excluido ?? null, statusSaida: v.statusSaida ?? null } },
        }, { merge: true }); });
      });
      const [cfgFinal, ...finais] = await Promise.all([getDoc(cfgRef), ...refs.map(r => getDoc(r))]);
      const certo = finais.every((s, i) => s.exists() && (lista[i].id === saidaId ? ativa(s.data()) : !ativa(s.data()) && texto(s.data().unificadoNoId) === saidaId)) && (!cfgFinal.exists() || texto(cfgFinal.data().saidaAtivaId) === saidaId);
      if (!certo) throw new Error('A gravação terminou, mas a conferência não confirmou. Atualize a tela antes de tentar de novo.');
      const fora = diferencas(correta, cfgLida, contrato(fontes, cliente));
      mostrarToast('Saída correta confirmada. As outras foram para o histórico.' + (fora.length ? ` Próximo passo: ${fora.join(' e ')}. ${texto(correta.dataSaida).slice(0, 10) > texto(hojeLocal()).slice(0, 10) ? 'Na Central de Clientes, clique em "Revisar saída" deste cliente e salve.' : 'Confira o contrato deste cliente.'}` : ''));
      await aposEscolha();
      return true;
    } catch (e) {
      console.warn('CP315: escolha da saída não concluída.', e);
      mostrarToast('Saída não alterada: ' + (e.message || e), 'erro');
      await aposEscolha().catch(() => {});
      return false;
    } finally { ocupado = false; if (botao?.isConnected) { botao.disabled = false; botao.textContent = rotulo; } }
  }

  document.addEventListener('toggle', e => { const el = e.target; if (el?.dataset?.escolherSaidaCp315 !== undefined) abertas[el.open ? 'add' : 'delete'](el.dataset.escolherSaidaCp315); }, true);
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-saida-correta-cp315]'); if (b) escolher(b.dataset.cliente, b.dataset.saidaCorretaCp315, b); });
  return { html };
}
