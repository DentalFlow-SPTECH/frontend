import { dateShort } from '../../../component/format.js';

export const weekdayOptions = [
    { value: 1, label: 'Segunda' }, { value: 2, label: 'Terça' }, { value: 3, label: 'Quarta' }, { value: 4, label: 'Quinta' },
    { value: 5, label: 'Sexta' }, { value: 6, label: 'Sábado' }, { value: 7, label: 'Domingo' },
];
const weekdayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const backupKinds = { daily: 'Diária', weekly: 'Semanal', safety: 'Antes da restauração' };

// "Hoje, 03:02", "Ontem, 03:01", "Domingo, 04:10" na última semana e a data depois disso.
export function dayLabel(value, now = new Date()) {
    if (!value)
        return '—';
    const date = new Date(value);
    const time = String(value).slice(11, 16);
    const start = day => new Date(day.getFullYear(), day.getMonth(), day.getDate());
    const days = Math.round((start(now) - start(date)) / 86400000);
    if (days === 0)
        return `Hoje, ${time}`;
    if (days === 1)
        return `Ontem, ${time}`;
    if (days > 1 && days < 7)
        return `${weekdayNames[date.getDay()]}, ${time}`;
    return `${dateShort(String(value).slice(0, 10))}, ${time}`;
}

const newest = list => [...list].sort((a, b) => String(b.at ?? b.createdAt).localeCompare(String(a.at ?? a.createdAt)))[0] ?? null;

export function lastCopy(items = [], events = []) {
    const copy = newest(items.filter(item => item.kind !== 'safety'));
    if (!copy)
        return null;
    const event = events.find(entry => entry.kind === 'daily' && entry.ok && entry.backup === copy.name);
    return { ...copy, seconds: event?.seconds ?? null };
}

export const lastRehearsal = (events = []) => newest(events.filter(event => event.kind === 'rehearsal'));

// Histórico numa lista só: cada cópia guardada (com Baixar e Restaurar) e os eventos que não viraram arquivo
// (falhas, ensaios e restaurações). Cópias diárias bem-sucedidas já aparecem pelo arquivo.
export function historyRows(items = [], events = []) {
    const copies = items.map(item => ({ key: item.name, at: item.createdAt, kind: backupKinds[item.kind] ?? item.kind, ok: true,
        result: resultOfCopy(item, events), bytes: item.bytes, backup: item.name }));
    const others = events.filter(event => !(event.kind === 'daily' && event.ok)).map((event, index) => ({
        key: `${event.kind}-${event.at}-${index}`, at: event.at, ok: event.ok, bytes: null, backup: null,
        kind: { daily: 'Diária', rehearsal: 'Ensaio', restore: 'Restauração' }[event.kind],
        result: event.ok ? event.kind === 'rehearsal' ? `Conferida: ${event.detail}` : event.kind === 'restore' ? 'Restauração concluída' : 'Concluída'
            : `Falhou · ${event.detail || 'erro desconhecido'}`,
    }));
    return [...copies, ...others].sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

function resultOfCopy(item, events) {
    const event = events.find(entry => entry.kind === 'daily' && entry.ok && entry.backup === item.name);
    return event?.seconds != null ? `Concluída em ${event.seconds} s` : 'Concluída';
}

export function scheduleProblem(form) {
    const time = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (!time.test(form.dailyTime ?? '') || !time.test(form.rehearsalTime ?? ''))
        return 'Informe os horários no formato 00:00.';
    const daily = Number(form.keepDaily);
    const weekly = Number(form.keepWeekly);
    if (!Number.isInteger(daily) || daily < 3 || daily > 30)
        return 'Guarde de 3 a 30 cópias diárias.';
    if (!Number.isInteger(weekly) || weekly < 0 || weekly > 12)
        return 'Guarde até 12 cópias semanais.';
    return null;
}

export const rehearsalPlan = schedule => schedule
    ? `${weekdayOptions.find(option => option.value === schedule.rehearsalDay)?.label ?? 'Domingo'}, ${schedule.rehearsalTime}` : '—';
