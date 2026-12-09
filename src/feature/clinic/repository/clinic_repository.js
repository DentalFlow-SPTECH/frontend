import { toClinicPayload, toDentistPayload, toProcedurePayload, toUserPayload, userProfileFields } from '../model/clinic_model.js';

// Catálogos, dados da clínica e gestão de usuários autorizados pela API.
export function createClinicRepository({ api, lookups, cep, clinicId }) {
    return {
        clinic: () => api.clinic.get(clinicId()),
        updateClinic: form => api.clinic.update(clinicId(), toClinicPayload(form)),
        createClinic: form => api.clinic.create(toClinicPayload(form)),
        members: (id, params) => api.clinic.members(id, params),
        grant: (id, userId, dentistId) => api.clinic.grant(id, userId, dentistId),
        revoke: (id, userId) => api.clinic.revoke(id, userId),
        findAddress: value => cep.lookup(value),
        dentists: () => lookups.dentists(),
        clinicDentists: id => api.dentist.forClinic(id),
        dashboards: (year, month) => api.dashboard.clinics({ year, month }),
        claims: (year, month) => api.insuranceClaim.clinics({ year, month }),
        backupStatus: () => api.dashboard.backupStatus(),
        dentist: id => api.dentist.get(id),
        schedule: (id, from, to) => api.dentist.schedule(id, { from, to }),
        saveHours: (id, hours) => api.dentist.saveHours(id, hours),
        block: (id, block) => api.dentist.block(id, block),
        unblock: (id, blockId) => api.dentist.unblock(id, blockId),
        performance: (id, year, month) => api.dentist.performance(id, { year, month }),
        async saveDentist(id, form) {
            const payload = toDentistPayload(form, clinicId());
            const saved = id ? await api.dentist.update(id, payload) : await api.dentist.create(payload);
            lookups.invalidate('dentist');
            return saved;
        },
        procedures: () => lookups.procedures(),
        procedure: id => api.procedure.get(id),
        async saveProcedure(id, form) {
            const payload = toProcedurePayload(form, clinicId());
            const saved = id ? await api.procedure.update(id, payload) : await api.procedure.create(payload);
            lookups.invalidate('procedure');
            return saved;
        },
        createUser: form => api.user.create(toUserPayload(form, clinicId())),
        users: () => api.user.list(),
        updateUser: (id, form) => api.user.update(id, userProfileFields(form)),
        setUserActive: (id, active) => api.user.setActive(id, active),
        permissions: id => api.user.permissions(id),
        updatePermissions: (id, selected) => api.user.updatePermissions(id, selected),
    };
}
