import { brl, dateShort, monthName, numberLabel, parseDate } from '../../../component/format.js';

export const firstDashboardYear = 2000;
const lastDashboardYear = 2100;

export function monthParam(value, today = new Date()) {
    const match = /^(\d{4})-(\d{2})$/.exec(value ?? '');
    if (match && Number(match[1]) >= firstDashboardYear && Number(match[1]) <= lastDashboardYear && Number(match[2]) >= 1 && Number(match[2]) <= 12)
        return { year: Number(match[1]), month: Number(match[2]) };
    return { year: today.getFullYear(), month: today.getMonth() + 1 };
}
export const monthKey = ({ year, month }) => year + '-' + String(month).padStart(2, '0');
export function shiftMonth({ year, month }, delta) {
    const date = new Date(year, month - 1 + delta, 1);
    return monthKey({ year: date.getFullYear(), month: date.getMonth() + 1 });
}

// Eixo do gráfico com valores redondos (passos de 1, 2, 2,5 ou 5 × 10ⁿ), ex.: 0, 200, 400, 600, 800.
export function niceScale(max, count = 4) {
    const top = Math.max(Number(max) || 0, 1);
    const raw = top / count;
    const power = 10 ** Math.floor(Math.log10(raw));
    const step = Math.max(1, [1, 2, 2.5, 5, 10].map(factor => factor * power).find(value => value >= raw));
    const ticks = Array.from({ length: Math.ceil(top / step) + 1 }, (_, index) => index * step);
    return { max: ticks.at(-1), ticks };
}

export function comparison(value, baseline) {
    if (value == null || baseline == null || Number(baseline) === 0)
        return null;
    return (Number(value) - Number(baseline)) / Math.abs(Number(baseline)) * 100;
}

export function comparisonText(value, baseline, period) {
    const change = comparison(value, baseline);
    if (change == null)
        return null;
    const rounded = Math.round(Math.abs(change));
    return {
        direction: rounded === 0 ? 'flat' : change > 0 ? 'up' : 'down',
        text: rounded === 0 ? 'Em linha com ' + period : rounded + '% ' + (change > 0 ? 'acima de ' : 'abaixo de ') + period,
    };
}

export function subtitleFor(overview) {
    const period = monthName(overview.month) + ' de ' + overview.year;
    if (overview.status !== 'IN_PROGRESS')
        return overview.status === 'FUTURE' ? 'Período futuro' : 'Resultado de ' + period;
    const date = parseDate(overview.today);
    const days = overview.forecast?.remainingWorkDays;
    const remaining = days == null ? '' : days === 1 ? ' · Resta 1 dia estimado de atendimento' : ' · Restam ' + days + ' dias estimados de atendimento';
    return 'Até ' + date.getDate() + ' de ' + period + remaining;
}

export function trendTitle(overview) {
    const current = overview.current.workedDays ? overview.current.gross : null;
    const prior = comparisonText(current, overview.previous.gross, monthName(overview.previous.month));
    if (prior)
        return 'Faturamento ' + (overview.status === 'IN_PROGRESS' ? 'até agora ' : '') + prior.text.toLocaleLowerCase('pt-BR');
    if (current != null)
        return brl(current) + ' faturados em ' + monthName(overview.month);
    return 'Faturamento e resultado dos últimos meses';
}

export function trendScale(points, projectedGross) {
    const values = points.flatMap(point => [point.gross, point.realResult]).filter(value => value != null).map(Number);
    const low = Math.min(0, ...values);
    const high = Math.max(0, projectedGross ?? 0, ...values);
    const step = niceScale(high - low).ticks[1];
    const min = Math.floor(low / step) * step;
    const max = Math.max(min + step, Math.ceil(high / step) * step);
    return { min, max, ticks: Array.from({ length: (max - min) / step + 1 }, (_, index) => min + index * step) };
}

const displayCount = (value, singular, plural) => numberLabel(value) + ' ' + (value === 1 ? singular : plural);

export function pendingItems(pending, dentistId) {
    const { openMaps, appointmentsWithoutOutcome, lowStock, uncheckedVouchers } = pending;
    const mapDate = openMaps.dates[0];
    const agendaDate = appointmentsWithoutOutcome.oldestDate;
    const voucherDate = uncheckedVouchers.oldestDate;
    const dentist = dentistId ? '&dentista=' + dentistId : '';
    return [
        openMaps.count > 0 && {
            type: 'maps', title: displayCount(openMaps.count, 'mapa do dia em aberto', 'mapas do dia em aberto'),
            detail: openMaps.dates.map(dateShort).join(' · '), action: 'Fechar mapas',
            to: mapDate ? '/mapa?mes=' + mapDate.slice(0, 7) : '/mapa',
        },
        appointmentsWithoutOutcome.count > 0 && {
            type: 'appointments', title: displayCount(appointmentsWithoutOutcome.count, 'consulta passada sem baixa', 'consultas passadas sem baixa'),
            detail: agendaDate ? 'Desde ' + dateShort(agendaDate) : '',
            action: 'Dar baixa', to: agendaDate ? '/agenda?ver=dia&data=' + agendaDate + dentist : '/agenda',
        },
        lowStock.count > 0 && {
            type: 'stock', title: displayCount(lowStock.count, 'material para repor', 'materiais para repor'),
            detail: lowStock.names.join(', '), action: 'Abrir estoque', to: '/estoque?aba=materiais',
        },
        uncheckedVouchers.count > 0 && {
            type: 'vouchers', title: displayCount(uncheckedVouchers.count, 'vale sem conferir', 'vales sem conferir'),
            detail: brl(uncheckedVouchers.total), action: 'Conferir vales',
            to: voucherDate ? '/mapa?mes=' + voucherDate.slice(0, 7) : '/mapa',
        },
    ].filter(Boolean);
}
