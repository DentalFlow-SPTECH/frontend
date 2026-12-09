import { minutesOf, parseDate } from '../../../component/format.js';

export const weekdays = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'];
export const blockKinds = { FOLGA: 'Folga', FERIAS: 'Férias', AUSENCIA: 'Ausência' };

export function dayAvailability(date, schedule, items, { from, to }, earliest) {
    const weekday = parseDate(date).getDay() || 7;
    const hours = schedule.workHours.length ? schedule.workHours.filter(item => item.weekday === weekday)
        .map(item => ({ start: minutesOf(item.start.slice(0, 5)), end: minutesOf(item.end.slice(0, 5)) })) : [{ start: from, end: to }];
    const blocked = schedule.blocks.filter(item => item.start.slice(0, 10) <= date && item.end.slice(0, 10) >= date)
        .map(item => ({
            start: item.start.slice(0, 10) === date ? minutesOf(item.start.slice(11, 16)) : 0,
            end: item.end.slice(0, 10) === date ? minutesOf(item.end.slice(11, 16)) : 1440,
            label: `${blockKinds[item.type]} · ${item.reason}`,
        }));
    const occupied = items.filter(item => !['FALTOU', 'CANCELADO'].includes(item.status));
    const bounds = [...new Set([from, to, earliest, ...[...hours, ...blocked, ...occupied].flatMap(item => [item.start, item.end])])]
        .filter(value => value >= from && value <= to).sort((a, b) => a - b);
    const segments = [];
    for (let i = 1; i < bounds.length; i += 1) {
        const start = bounds[i - 1];
        const end = bounds[i];
        const covers = item => item.start <= start && item.end >= end;
        const block = blocked.find(covers);
        const label = block?.label ?? (hours.some(covers) ? null : 'Fora da jornada');
        const free = !label && start >= earliest && !occupied.some(covers);
        if (!label && !free)
            continue;
        const previous = segments.at(-1);
        if (previous?.end === start && previous.label === label && previous.free === free)
            previous.end = end;
        else
            segments.push({ start, end, label, free });
    }
    return segments.filter(segment => !segment.free || segment.end - segment.start >= 15);
}

export function editableHours(hours) {
    return hours.map(item => ({ ...item, start: item.start.slice(0, 5), end: item.end.slice(0, 5) }));
}
