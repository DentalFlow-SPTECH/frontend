import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useAuth, useRepository } from '../../../app/app_provider.jsx';
import { useNow } from '../../../component/use_media_query.js';
import { useQuery } from '../../../component/use_query.js';
import { useUnsaved } from '../../../component/use_unsaved.js';
import { useToast } from '../../../component/ui/index.js';
import { brl, clock, dateLong, dateShort, digits, firstName, isoDate, minutesOf, normalizeText, weekdayShort } from '../../../component/format.js';
import { conflictsWith, defaultDuration, emptyAppointmentForm, formFromAppointment, isPastSlot, periodOf, validateAppointment } from '../model/agenda_model.js';
import { can, permissions } from '../../auth/model/permissions.js';

const slotStart = 7 * 60;
const slotEnd = 20 * 60;
const maxDentistChips = 6;

export function useAppointmentFormViewModel() {
    const repository = useRepository('agenda');
    const { user } = useAuth();
    const toast = useToast();
    const now = useNow();
    const { id } = useParams();
    const [params] = useSearchParams();
    const editing = Boolean(id);
    const [form, setForm] = useState(null);
    const [errors, setErrors] = useState({});
    const [failure, setFailure] = useState('');
    const [serverConflict, setServerConflict] = useState(false);
    const [busy, setBusy] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [search, setSearch] = useState('');

    const source = useQuery(`appointment-form:${id ?? 'new'}`, async () => {
        const data = editing ? await repository.get(Number(id)) : await repository.references();
        return data;
    });
    const initial = source.data ? (editing ? formFromAppointment(source.data.appointment) : emptyAppointmentForm({
        date: params.get('data') ?? isoDate(now), time: params.get('hora') ?? '', dentistId: params.get('dentista') ?? '', patientId: params.get('paciente') ?? '',
    })) : null;
    const current = form ?? initial;
    const day = useQuery(`appointment-day:${current?.date ?? ''}`, () => (current?.date ? repository.days([current.date]) : Promise.resolve(null)));
    const { confirmation, navigateAfterSave } = useUnsaved(dirty, busy);

    const patients = source.data?.patients ?? [];
    const dentists = source.data?.dentists ?? [];
    const procedures = source.data?.procedures ?? [];
    const patient = patients.find(item => String(item.id) === current?.patientId) ?? null;
    const procedure = procedures.find(item => String(item.id) === current?.procedureId) ?? null;
    const dentist = dentists.find(item => String(item.id) === current?.dentistId) ?? null;
    const duration = procedure?.durationMinutes || defaultDuration;
    const dayItems = day.data?.byDate?.[current?.date] ?? [];
    const candidate = current?.time && current?.dentistId ? { id: editing ? Number(id) : -1, dentistId: Number(current.dentistId), start: minutesOf(current.time), end: minutesOf(current.time) + duration } : null;
    const slotChanged = !editing || (initial && ['date', 'time', 'dentistId', 'procedureId', 'patientId'].some(field => initial[field] !== current?.[field]));
    const conflicts = candidate && slotChanged ? conflictsWith(dayItems, candidate) : [];

    // Horários livres do dentista no dia, de 30 em 30 minutos, considerando a duração do procedimento.
    const busyRanges = current?.dentistId ? dayItems.filter(item => String(item.dentistId) === current.dentistId && !['CANCELADO', 'FALTOU'].includes(item.status) && item.id !== Number(id)) : [];
    const freeSlots = [];
    if (current?.dentistId && current.date >= isoDate(now) && !day.loading) {
        for (let start = slotStart; start + duration <= slotEnd; start += 30) {
            const time = clock(start);
            if (start >= 12 * 60 && start < 13 * 60)
                continue;
            if (!isPastSlot(current.date, time, now) && !busyRanges.some(item => item.start < start + duration && start < item.end))
                freeSlots.push(time);
        }
    }

    const term = normalizeText(search);
    const termDigits = digits(search);
    const patientResults = term
        ? patients.filter(item => item.active !== false && (normalizeText(item.name).includes(term) || (termDigits.length >= 3 && (digits(item.cpf).includes(termDigits) || digits(item.phone).includes(termDigits))))).slice(0, 8)
        : [];

    function change(field, value) {
        setForm({ ...current, [field]: value });
        setErrors(found => field === 'date' ? { ...found, date: undefined, time: undefined } : { ...found, [field]: undefined });
        setFailure('');
        setServerConflict(false);
        setDirty(true);
    }

    async function submit() {
        if (busy || conflicts.length || serverConflict)
            return;
        const found = validateAppointment(current, slotChanged ? new Date() : undefined);
        if (!editing && patient?.active === false)
            found.patientId = 'Escolha um paciente ativo.';
        setErrors(found);
        if (Object.keys(found).length)
            return;
        setBusy(true);
        setFailure('');
        try {
            const saved = editing ? await repository.update(Number(id), current, source.data.appointment) : await repository.create(current);
            setDirty(false);
            toast({ title: editing ? 'Consulta remarcada' : 'Consulta agendada', description: `${firstName(patient?.name)} · ${current.date.split('-').reverse().join('/')} às ${current.time}` });
            navigateAfterSave(`/agenda?ver=dia&data=${current.date}&consulta=${saved.id}`, { replace: false });
        }
        catch (error) {
            if (error.code === 'AGD001') {
                setServerConflict(true);
                day.reload();
            }
            else
                setFailure(error.message);
        }
        finally {
            setBusy(false);
        }
    }

    // Horários livres agrupados por período (Manhã, Tarde, Noite), para a lista não ficar enorme no celular.
    const slotGroups = [];
    for (const time of freeSlots) {
        const title = periodOf(minutesOf(time));
        if (slotGroups.at(-1)?.title !== title)
            slotGroups.push({ title, times: [] });
        slotGroups.at(-1).times.push(time);
    }
    const start = current?.time ? minutesOf(current.time) : null;
    const summary = current ? {
        patient: patient?.name ?? null,
        dentist: dentist?.name ?? null,
        procedure: procedure ? `${procedure.name} · ${duration} min${procedure.price ? ` · ${procedure.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}` : ''}` : null,
        when: current.date ? `${dateLong(current.date)}${start !== null ? ` · ${current.time} às ${clock(start + duration)}` : ''}` : null,
        short: current.date ? `${weekdayShort(current.date)} ${dateShort(current.date).slice(0, 5)} · ${current.time || '--:--'} · ${duration} min` : '',
    } : null;
    const patientParams = new URLSearchParams({ agendar: '1' });
    if (!editing && current) {
        patientParams.set('data', current.date);
        patientParams.set('hora', current.time);
        patientParams.set('dentista', current.dentistId);
    }

    return {
        editing, loading: source.firstLoad, error: source.error, reload: source.reload, dentist, slotGroups, summary,
        form: current, errors, failure, busy, confirmation,
        newPatientLink: can(user, permissions.patientCreate) && can(user, permissions.appointmentCreate) ? `/pacientes/novo?${patientParams}` : null,
        patients, dentists, procedures, patient, procedure, duration,
        search, setSearch, patientResults,
        freeSlots, slotsLoading: day.loading, conflict: conflicts.length > 0 || serverConflict,
        // Poucos dentistas cabem em chips; acima disso, a escolha vira busca para a tela não encher de botões.
        dentistPicker: dentists.length > maxDentistChips ? 'search' : 'chips',
        dentistOptions: dentists.map(dentist => ({ value: String(dentist.id), label: firstName(dentist.name), avatar: dentist.name })),
        dentistSearchOptions: dentists.map(dentist => ({ value: String(dentist.id), label: dentist.name, detail: dentist.specialty ?? '', avatar: dentist.name })),
        procedureOptions: procedures.map(item => ({ value: String(item.id), label: item.name, detail: [item.durationMinutes && `${item.durationMinutes} min`, item.price && brl(item.price)].filter(Boolean).join(' · ') })),
        change, submit,
        choosePatient: item => { change('patientId', String(item.id)); setSearch(''); },
        clearPatient: () => change('patientId', ''),
        cancelLink: editing ? `/agenda?ver=dia&data=${initial?.date ?? ''}&consulta=${id}` : '/agenda',
    };
}
