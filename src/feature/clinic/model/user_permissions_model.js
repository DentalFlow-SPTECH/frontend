import { permissions } from '../../auth/model/permissions.js';

export const permissionGroups = [
    { name: 'Atendimento', resources: [
        { name: 'Pacientes', actions: [
            [permissions.patientRead, 'Ver'], [permissions.patientCreate, 'Criar'], [permissions.patientEdit, 'Editar'],
            [permissions.patientStatus, 'Inativar e reativar'], [permissions.patientPayments, 'Consultar pagamentos'],
        ] },
        { name: 'Agenda', actions: [
            [permissions.agendaRead, 'Ver'], [permissions.appointmentCreate, 'Criar'], [permissions.appointmentEdit, 'Editar'],
            [permissions.appointmentStatus, 'Dar baixa e confirmar'], [permissions.appointmentCancel, 'Cancelar consulta'],
            [permissions.appointmentMissed, 'Registrar falta'],
        ] },
    ] },
    { name: 'Gestão', resources: [
        { name: 'Painel financeiro', actions: [[permissions.dashboardRead, 'Ver']] },
        { name: 'Cobranças de convênio', actions: [
            [permissions.claimRead, 'Ver'], [permissions.claimCreate, 'Criar'], [permissions.claimUpdate, 'Editar e registrar retornos'],
        ] },
        { name: 'Clínica e catálogos', actions: [
            [permissions.clinicRead, 'Ver'], [permissions.clinicEdit, 'Editar os dados da clínica'],
            [permissions.dentistCreate, 'Cadastrar dentistas'], [permissions.dentistEdit, 'Editar dentistas'],
            [permissions.procedureCreate, 'Cadastrar procedimentos'], [permissions.procedureEdit, 'Editar procedimentos'],
        ] },
        { name: 'Estoque', actions: [
            [permissions.inventoryRead, 'Ver'], [permissions.inventoryCreate, 'Criar'],
            [permissions.inventoryEdit, 'Editar'], [permissions.inventoryMovement, 'Movimentar saldo'],
        ] },
        { name: 'Mapa do dia', actions: [
            [permissions.mapRead, 'Ver'], [permissions.mapCreate, 'Criar'],
            [permissions.mapEdit, 'Editar'], [permissions.mapClose, 'Fechar mapa'],
        ] },
    ] },
];

export function changePermission(selected, options, permission, checked) {
    const next = new Set(selected);
    if (checked) {
        function include(id) {
            const option = options.get(id);
            if (!option?.available || next.has(id))
                return;
            option.requires.forEach(include);
            next.add(id);
        }
        include(permission);
    }
    else {
        function exclude(id) {
            if (!next.delete(id))
                return;
            for (const option of options.values()) {
                if (option.requires.includes(id))
                    exclude(option.id);
            }
        }
        exclude(permission);
    }
    return [...next];
}
