import { brl, brlWhole, dateShort, firstName, monthName, moneyShort, numberLabel, parseDate } from '../../../component/format.js';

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

const capital = text => text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1);
const plural = (value, singular, many) => numberLabel(value) + ' ' + (value === 1 ? singular : many);

// Diferença de contagem contra o mês anterior, só para meses fechados (mês em andamento ainda não é comparável).
// `fewerIsBetter` inverte a cor: menos faltas é bom.
export function countChange(value, previous, overview, fewerIsBetter = false) {
    if (overview.status !== 'CLOSED' || value == null || previous == null)
        return null;
    const month = monthName(overview.previous.month);
    const diff = Number(value) - Number(previous);
    if (diff === 0)
        return { tone: 'flat', text: 'Igual a ' + month };
    const better = fewerIsBetter ? diff < 0 : diff > 0;
    return { tone: better ? 'good' : 'bad', text: numberLabel(Math.abs(diff)) + (diff > 0 ? ' a mais que ' : ' a menos que ') + month };
}

// Frase de abertura do Painel: quantos pacientes e quanto as faltas deixaram de render.
export function clinicSummary(overview, dentistName) {
    const month = monthName(overview.month);
    const who = dentistName ? firstName(dentistName) : 'a clínica';
    const { attended } = overview.patients;
    const previous = overview.previous.patients?.attended;
    const opening = overview.status === 'IN_PROGRESS' ? `Até agora, em ${month}, ${who} atendeu` : `Em ${month} ${who} atendeu`;
    let comparison = '';
    if (overview.status === 'CLOSED' && previous != null && attended > 0) {
        const diff = attended - previous;
        comparison = diff === 0 ? `, o mesmo que em ${monthName(overview.previous.month)}`
            : `, ${numberLabel(Math.abs(diff))} ${diff > 0 ? 'a mais' : 'a menos'} que em ${monthName(overview.previous.month)}`;
    }
    return {
        opening, patients: plural(attended, 'paciente', 'pacientes'), comparison,
        lost: Number(overview.lost.value) > 0 ? brlWhole(overview.lost.value) : null,
    };
}

const fractions = [[1, 2], [2, 3], [3, 4], [4, 5], [9, 10]];
function shareText(share) {
    if (share >= .995)
        return { phrase: 'todos os atendimentos', plural: true };
    const near = fractions.find(([part, whole]) => Math.abs(share - part / whole) <= .025);
    return near ? { phrase: `${near[0]} em cada ${near[1]} atendimentos`, plural: true } : { phrase: `${Math.round(share * 100)}% dos atendimentos`, plural: true };
}

const dayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
// Mapa de calor da agenda do mês: atendimentos concluídos por dia da semana e hora de início.
// Mostra só as horas e os fins de semana em que houve alguma consulta marcada; sem horário cadastrado, não afirma que um horário vazio estava aberto.
export function heatMap(appointments, month) {
    const items = (appointments ?? []).map(item => ({ ...item, date: parseDate(item.scheduledAt.slice(0, 10)), hour: Number(item.scheduledAt.slice(11, 13)) }));
    const hours = [...new Set(items.map(item => item.hour))].sort((a, b) => a - b);
    const days = [1, 2, 3, 4, 5, 6, 0].filter(day => day >= 1 && day <= 5 || items.some(item => item.date.getDay() === day));
    const done = items.filter(item => item.status === 'CONCLUIDO');
    const count = (day, hour) => done.filter(item => item.date.getDay() === day && item.hour === hour).length;
    const max = Math.max(0, ...days.flatMap(day => hours.map(hour => count(day, hour))));
    const level = value => value === 0 ? 0 : value > max * 2 / 3 ? 3 : value > max / 3 ? 2 : 1;
    const rows = days.map(day => ({ day, name: dayNames[day], short: dayNames[day].slice(0, 3),
        cells: hours.map(hour => { const value = count(day, hour); return { hour, value, level: level(value) }; }) }));
    const total = done.length;
    const morning = done.filter(item => item.hour < 12).length;
    let title = null;
    if (total > 0) {
        const share = morning / total;
        const name = monthName(month);
        if (share >= .6)
            title = `${shareText(share).phrase} de ${name} foram de manhã`;
        else if (share <= .4)
            title = `${shareText(1 - share).phrase} de ${name} foram à tarde`;
        else
            title = `Os atendimentos de ${name} se dividiram entre manhã e tarde`;
        title = capital(title);
    }
    return { hours, rows, total, title };
}

// Extrato do mês: entrou, menos cada saída, igual a o que sobrou. Usa só o que o Painel já recebe.
// "Despesas e vales" é o que o mapa do dia descontou além da maquininha (despesas, vales e outros descontos).
export function moneyStatement(overview) {
    const { gross, finalBalance, materialCost, realResult, workedDays } = overview.current;
    if (!workedDays || gross == null || finalBalance == null)
        return null;
    const fees = Number(overview.cardFees ?? 0);
    const expenses = Number(gross) - Number(finalBalance) - fees;
    const withMaterial = materialCost != null && realResult != null;
    return {
        gross: Number(gross),
        outs: [
            { key: 'expenses', label: 'Despesas e vales', hint: 'Aluguel, contas, vales e outros descontos lançados no mapa do dia.', value: expenses },
            { key: 'material', label: 'Material usado', hint: withMaterial ? 'O que saiu do estoque nos atendimentos.' : 'Medido só para a clínica toda.', value: withMaterial ? Number(materialCost) : null },
            { key: 'fees', label: 'Taxas do cartão', hint: 'O que a maquininha descontou.', value: fees },
        ],
        left: withMaterial ? Number(realResult) : Number(finalBalance),
        leftLabel: withMaterial ? 'Sobrou' : 'Sobrou antes do material',
        leftHint: withMaterial ? 'O que ficou para a clínica.' : 'Sem descontar o material, que é medido só para a clínica toda.',
    };
}

// Frase de abertura do Financeiro e a comparação com o mês anterior.
export function financeSummary(overview, dentistName) {
    const month = monthName(overview.month);
    const statement = moneyStatement(overview);
    if (!statement)
        return null;
    const progress = overview.status === 'IN_PROGRESS';
    const opening = progress ? `Até agora, em ${month}, entraram` : `Em ${month} entraram`;
    const owner = dentistName ? ` nos atendimentos de ${firstName(dentistName)}` : '';
    const left = overview.current.realResult;
    const prior = overview.previous;
    let change = null;
    if (overview.status === 'CLOSED') {
        const [value, base, noun] = left != null ? [left, prior.realResult, 'Sobrou'] : [overview.current.gross, prior.gross, 'Entrou'];
        const diff = comparison(value, base);
        if (diff != null) {
            const rounded = Math.round(Math.abs(diff));
            change = rounded === 0 ? { tone: 'flat', text: `${noun} o mesmo que em ${monthName(prior.month)}` }
                : { tone: diff > 0 ? 'good' : 'bad', text: `${noun} ${rounded}% ${diff > 0 ? 'mais' : 'menos'} que em ${monthName(prior.month)} (${brlWhole(base)})` };
        }
    }
    return {
        opening, gross: brlWhole(overview.current.gross), owner,
        left: left != null ? brlWhole(left) : null, change,
        forecast: progress && overview.forecast ? `No ritmo atual, ${month} deve fechar perto de ${brlWhole(overview.forecast.projectedGross)} de faturamento.` : null,
    };
}

// Últimos seis meses com dados e o título que responde "este mês foi melhor ou pior que de costume?".
export function trendWindow(overview) {
    const points = overview.trend;
    const first = points.findIndex(point => point.gross != null);
    const shown = first < 0 ? [] : points.slice(Math.max(first, points.length - 6));
    const others = shown.slice(0, -1).filter(point => point.gross != null).map(point => Number(point.gross));
    const name = monthName(overview.month);
    const average = others.length ? others.reduce((sum, value) => sum + value, 0) / others.length : null;
    const progress = overview.status === 'IN_PROGRESS';
    const current = progress ? overview.forecast?.projectedGross : overview.current.workedDays ? overview.current.gross : null;
    let title = 'Faturamento dos últimos meses';
    if (average && current != null) {
        const diff = (Number(current) - average) / average * 100;
        const span = `dos últimos ${others.length} ${others.length === 1 ? 'mês' : 'meses'}`;
        const rounded = Math.round(Math.abs(diff));
        if (progress)
            title = rounded < 5 ? `No ritmo atual, ${name} deve fechar na média ${span}` : `No ritmo atual, ${name} deve fechar ${rounded}% ${diff > 0 ? 'acima' : 'abaixo'} da média ${span}`;
        else
            title = rounded < 5 ? `${capital(name)} ficou na média ${span} (${moneyShort(average)})` : `${capital(name)} faturou ${rounded}% ${diff > 0 ? 'acima' : 'abaixo'} da média ${span}`;
    }
    return { points: shown, title };
}
