export const permissions = {
    patientRead: 'PATIENT_READ', patientCreate: 'PATIENT_CREATE', patientEdit: 'PATIENT_EDIT',
    patientStatus: 'PATIENT_STATUS', patientPayments: 'PATIENT_PAYMENTS',
    agendaRead: 'AGENDA_READ', appointmentCreate: 'APPOINTMENT_CREATE', appointmentEdit: 'APPOINTMENT_EDIT',
    appointmentStatus: 'APPOINTMENT_STATUS', appointmentCancel: 'APPOINTMENT_CANCEL', appointmentMissed: 'APPOINTMENT_MISSED',
    dashboardRead: 'DASHBOARD_READ', clinicRead: 'CLINIC_READ', clinicEdit: 'CLINIC_EDIT',
    dentistCreate: 'DENTIST_CREATE', dentistEdit: 'DENTIST_EDIT', procedureCreate: 'PROCEDURE_CREATE', procedureEdit: 'PROCEDURE_EDIT',
    inventoryRead: 'INVENTORY_READ', inventoryCreate: 'INVENTORY_CREATE', inventoryEdit: 'INVENTORY_EDIT', inventoryMovement: 'INVENTORY_MOVEMENT',
    mapRead: 'MAP_READ', mapCreate: 'MAP_CREATE', mapEdit: 'MAP_EDIT', mapClose: 'MAP_CLOSE',
    claimRead: 'CLAIM_READ', claimCreate: 'CLAIM_CREATE', claimUpdate: 'CLAIM_UPDATE',
    manageUsers: 'MANAGE_USERS',
};

const reception = new Set([
    permissions.patientRead, permissions.patientCreate, permissions.patientEdit, permissions.patientStatus,
    permissions.agendaRead, permissions.appointmentCreate, permissions.appointmentEdit, permissions.appointmentStatus,
    permissions.appointmentCancel, permissions.appointmentMissed,
]);

export function can(user, permission) {
    if (!user || !permission)
        return false;
    if (permission === permissions.manageUsers)
        return user.accessLevel === 'DENTISTA';
    if (Array.isArray(user.permissions))
        return user.permissions.includes(permission);
    if (permission.startsWith('CLAIM_'))
        return false;
    // Sessões iniciadas pela API anterior usam os mesmos padrões dos perfis existentes.
    if (user.accessLevel === 'DENTISTA')
        return !permission.startsWith('MAP_') || user.dentistId != null;
    return user.accessLevel === 'RECEPCIONISTA' && reception.has(permission);
}

export function appointmentStatusPermission(status) {
    switch (status) {
        case 'CANCELADO': return permissions.appointmentCancel;
        case 'FALTOU': return permissions.appointmentMissed;
        default: return permissions.appointmentStatus;
    }
}
