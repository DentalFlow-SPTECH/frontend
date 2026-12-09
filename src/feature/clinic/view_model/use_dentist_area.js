import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth, useRepository } from '../../../app/app_provider.jsx';
import { addDays, clock, isoDate, minutesOf, rangeLabel, weekdayShort, dayOfMonth } from '../../../component/format.js';
import { useNow } from '../../../component/use_media_query.js';
import { useQuery } from '../../../component/use_query.js';
import { useToast } from '../../../component/ui/index.js';
import { can, permissions } from '../../auth/model/permissions.js';
import { hourWindow, weekOf } from '../../agenda/model/agenda_model.js';
import { useAppointmentActions } from '../../agenda/view_model/use_appointment_actions.js';
import { dayAvailability, editableHours } from '../model/dentist_schedule.js';

export function useDentistArea() {
    const { user } = useAuth();
    const { id = user.dentistId } = useParams();
    const repository = useRepository('clinic');
    const [params, setParams] = useSearchParams();
    const self = String(user.dentistId) === String(id);
    const allowed = Boolean(id && (self || user.clinicOwner || user.accessLevel === 'RECEPCIONISTA'));
    const agenda = can(user, permissions.agendaRead);
    const performance = user.accessLevel === 'DENTISTA' && can(user, permissions.dashboardRead);
    const edit = can(user, permissions.dentistEdit);
    const tabs = [agenda && { value: 'agenda', label: 'Agenda' }, (agenda || edit) && { value: 'horarios', label: 'Horários' },
        performance && { value: 'desempenho', label: 'Desempenho' }].filter(Boolean);
    const active = tabs.find(tab => tab.value === params.get('aba'))?.value ?? tabs[0]?.value;
    const dentist = useQuery(`dentist-area:${user.clinicId}:${id}:${allowed}`, () => allowed && tabs.length ? repository.dentist(id) : null);
    return { allowed: allowed && tabs.length > 0, dentist, id, tabs, active, edit, self, clinicName: user.clinics?.find(item => item.id === user.clinicId)?.name,
        back: user.clinicOwner ? { to: '/clinica/dentistas', label: 'Dentistas' } : { to: '/agenda', label: 'Agenda' },
        changeTab: value => setParams({ aba: value }, { replace: true }) };
}

export function useDentistWeek(id) {
    const repository = useRepository('clinic');
    const agenda = useRepository('agenda');
    const navigate = useNavigate();
    const now = useNow();
    const today = isoDate(now);
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const [anchor, setAnchor] = useState(today);
    const [selectedId, select] = useState(null);
    const days = weekOf(anchor);
    const from = days[0];
    const to = days.at(-1);
    const query = useQuery(`${id}:${from}`, async () => {
        const [schedule, data] = await Promise.all([repository.schedule(id, from, to), agenda.days(days, id)]);
        return { schedule, byDate: data.byDate };
    });
    const actions = useAppointmentActions(changed => query.setData(current => ({ ...current, byDate: {
        ...current.byDate, [changed.date]: current.byDate[changed.date].map(item => item.id === changed.id ? changed : item),
    } })));
    const all = Object.values(query.data?.byDate ?? {}).flat();
    const window = hourWindow(all);
    const hours = query.data?.schedule.workHours ?? [];
    window.from = Math.min(window.from, ...hours.map(item => Math.floor(minutesOf(item.start.slice(0, 5)) / 60) * 60));
    window.to = Math.max(window.to, ...hours.map(item => Math.ceil(minutesOf(item.end.slice(0, 5)) / 60) * 60));
    const columns = days.map(date => {
        const items = query.data?.byDate[date] ?? [];
        const earliest = date < today ? 1440 : date === today ? nowMinutes : 0;
        return { key: date, date, dentistId: id, title: `${weekdayShort(date)} ${dayOfMonth(date)}`, isToday: date === today, past: date < today,
            items, availability: query.data ? dayAvailability(date, query.data.schedule, items, window, earliest) : [] };
    });
    return { query, actions, columns, window, today, now: { minutes: nowMinutes }, select,
        selected: all.find(item => item.id === selectedId), title: rangeLabel(from, to), total: all.length,
        open: item => select(item.id), move: weeks => { select(null); setAnchor(addDays(anchor, weeks * 7)); },
        goToday: () => { select(null); setAnchor(today); },
        newLink: `/agenda/nova?data=${anchor < today ? today : anchor}&dentista=${id}`,
        createAt: ({ date, minutes }) => navigate(`/agenda/nova?data=${date}&hora=${clock(minutes)}&dentista=${id}`) };
}

const emptyBlock = { start: '', end: '', type: 'FOLGA', reason: '' };

export function useDentistHours(id) {
    const repository = useRepository('clinic');
    const toast = useToast();
    const query = useQuery(`hours:${id}`, () => repository.schedule(id));
    const [draft, setDraft] = useState(null);
    const [block, setBlock] = useState(null);
    const [remove, setRemove] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const work = draft ?? editableHours(query.data?.workHours ?? []);
    const change = (index, field, value) => setDraft(work.map((item, i) => i === index ? { ...item, [field]: value } : item));

    async function save(operation, message, success) {
        setBusy(true);
        setError(null);
        try {
            await operation();
            success();
            query.reload();
            toast({ title: message });
        }
        catch (failure) { setError(failure); }
        finally { setBusy(false); }
    }

    return { query, work, busy, error, change, block, remove, dirty: draft !== null,
        addHour: weekday => setDraft([...work, { weekday, start: '', end: '' }]),
        removeHour: index => setDraft(work.filter((_item, i) => i !== index)),
        saveHours: () => save(() => repository.saveHours(id, work), 'Jornada salva', () => setDraft(null)),
        editBlock: value => { setError(null); setBlock(value ? emptyBlock : null); },
        changeBlock: (field, value) => setBlock({ ...block, [field]: value }),
        saveBlock: () => save(() => repository.block(id, block), 'Bloqueio salvo', () => setBlock(null)),
        selectRemove: value => { setError(null); setRemove(value); },
        removeBlock: () => save(() => repository.unblock(id, remove.id), 'Bloqueio removido', () => setRemove(null)) };
}

export function useDentistPerformance(id) {
    const clinic = useRepository('clinic');
    const [period, setPeriod] = useState(() => isoDate(new Date()).slice(0, 7));
    const [year, month] = period.split('-').map(Number);
    const query = useQuery(`performance:${id}:${period}`, () => clinic.performance(id, year, month));
    return { query, period, setPeriod, month, current: query.data?.months.at(-1), previous: query.data?.months.at(-2) };
}
