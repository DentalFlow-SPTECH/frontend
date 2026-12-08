import { toClinicPayload, toDentistPayload, toProcedurePayload, toUserPayload, userProfileFields } from '../model/clinic_model.js';

// Catálogos, dados da clínica e gestão de usuários autorizados pela API.
export function createClinicRepository({ api, lookups, cep, clinicId }) {
    return {
        clinic: () => api.clinic.get(clinicId()),
        updateClinic: form => api.clinic.update(clinicId(), toClinicPayload(form)),
        findAddress: value => cep.lookup(value),
        dentists: () => lookups.dentists(),
        dentist: id => api.dentist.get(id),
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
