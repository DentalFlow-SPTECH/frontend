import { enrich, indexById, toAppointmentPayload } from '../model/agenda_model.js';

export function createAgendaRepository({ api, lookups, clinicId, user }) {
    async function references() {
        const [dentists, procedures, patients] = await Promise.all([lookups.dentists(), lookups.procedures(), lookups.patients()]);
        return { dentists, procedures, patients, index: { dentists: indexById(dentists), procedures: indexById(procedures), patients: indexById(patients) } };
    }
    async function byDate(dates, dentistId) {
        if (!dates.length)
            return {};
        const params = dates.length === 1 ? { date: dates[0] } : { from: dates[0], to: dates.at(-1) };
        if (dentistId)
            params.dentistId = dentistId;
        const appointments = await api.appointment.list(params);
        const groups = Object.fromEntries(dates.map(date => [date, []]));
        for (const appointment of appointments)
            groups[appointment.scheduledAt.slice(0, 10)]?.push(appointment);
        return groups;
    }

    return {
        references,
        async days(dates, dentistId) {
            const [refs, days] = await Promise.all([references(), byDate(dates, dentistId)]);
            const enriched = Object.fromEntries(Object.entries(days).map(([date, items]) => [date, items.map(item => enrich(item, refs.index))]));
            return { byDate: enriched, dentists: refs.dentists, procedures: refs.procedures, patients: refs.patients };
        },
        async monthCounts(dates) {
            const days = await byDate(dates);
            return Object.fromEntries(Object.entries(days).map(([date, items]) => [date, items.filter(item => item.status !== 'CANCELADO').length]));
        },
        async get(id) {
            const [refs, appointment] = await Promise.all([references(), api.appointment.get(id)]);
            return { appointment: enrich(appointment, refs.index), ...refs };
        },
        async setStatus(id, status) {
            const [refs, appointment] = await Promise.all([references(), api.appointment.setStatus(id, status)]);
            return enrich(appointment, refs.index);
        },
        create(form) {
            return api.appointment.create(toAppointmentPayload(form, { clinicId: clinicId(), userId: user()?.id }));
        },
        update(id, form, current) {
            const { status: _status, ...payload } = toAppointmentPayload(form, { clinicId: clinicId(), userId: current.userId ?? user()?.id });
            if (form.date === current.date && form.time === current.time)
                payload.scheduledAt = current.scheduledAt;
            return api.appointment.update(id, payload);
        },
    };
}
