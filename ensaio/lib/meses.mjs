// CP312 — meses das jornadas contados a partir do mês atual. Mês fixo vence: desde a CP249 o servidor só aceita do mês passado em diante.
// Cada jornada mantém a sua distância (mesEnsaio(0) = mês atual), então os pares cliente+mês continuam sem se cruzar quando o mês vira.
import { mesAtualBRT, somarMes } from '../../gs-estado-mes.mjs';
const ATUAL = mesAtualBRT(), NOMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
/** Mês atual + n, em AAAA-MM. */
export const mesEnsaio = (n = 0) => somarMes(ATUAL, n);
/** "dezembro 2026" — como o site escreve a competência nos avisos e listas. */
export const mesEscrito = mes => `${NOMES[Number(mes.slice(5)) - 1]} ${mes.slice(0, 4)}`;
