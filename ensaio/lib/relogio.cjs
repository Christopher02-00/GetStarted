// CP312 — relógio do ensaio adiantado: ENSAIO_ADIANTAR_DIAS=53 roda a bateria como se fosse daqui a 53 dias (testes, Functions e
// navegador). Serve para provar que uma jornada continua valendo quando o mês virar. Sem a variável, nada muda.
// O horário gravado pelo próprio banco do emulador (serverTimestamp, request.time) continua sendo o real: J16,
// J146 e J153 comparam com ele e ficam vermelhas na simulação, e o motor roda em todo login (a trava dele parece vencida).
const dias = Number(process.env.ENSAIO_ADIANTAR_DIAS || 0);
function instalar(ms) {
  const Real = Date, agoraReal = Real.now.bind(Real), agora = () => agoraReal() + ms;
  Real.now = agora; // trocável como o original: há jornada que também desloca o Date.now (J141)
  globalThis.Date = new Proxy(Real, {
    construct: (alvo, args, novo) => Reflect.construct(alvo, args.length ? args : [agora()], novo),
    apply: () => new Real(agora()).toString(),
  });
}
if (dias && !globalThis.__relogioEnsaio) { globalThis.__relogioEnsaio = true; instalar(dias * 86400000); }
module.exports = { roteiroNavegador: dias ? `(${instalar})(${dias * 86400000})` : '', opcaoNode: dias ? `--require "${__filename.replace(/\\/g, '/')}"` : '' };
