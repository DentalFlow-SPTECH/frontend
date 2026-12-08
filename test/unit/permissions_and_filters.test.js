import assert from 'node:assert/strict';
import test from 'node:test';
import { applyColumnFilters, columnOptions } from '../../src/component/column_filters.js';
import { appointmentStatusPermission, can, permissions } from '../../src/feature/auth/model/permissions.js';
import { changePermission, permissionGroups } from '../../src/feature/clinic/model/user_permissions_model.js';

test('uma lista vazia de permissões efetivas bloqueia recursos do perfil padrão', () => {
    const reception = { accessLevel: 'RECEPCIONISTA' };
    const dentist = { accessLevel: 'DENTISTA', dentistId: 4 };
    assert.ok(can(reception, permissions.agendaRead));
    assert.equal(can(reception, permissions.inventoryRead), false);
    assert.equal(can({ ...reception, permissions: [] }, permissions.agendaRead), false);
    assert.equal(can(null, permissions.agendaRead), false);
    assert.ok(can(dentist, permissions.mapRead));
    assert.equal(can({ ...dentist, dentistId: null }, permissions.mapRead), false);
    assert.ok(can(dentist, permissions.manageUsers));
    assert.equal(can({ ...reception, permissions: [permissions.manageUsers] }, permissions.manageUsers), false);
    assert.equal(appointmentStatusPermission('FALTOU'), permissions.appointmentMissed);
    assert.equal(appointmentStatusPermission('CANCELADO'), permissions.appointmentCancel);
    assert.equal(appointmentStatusPermission('CONCLUIDO'), permissions.appointmentStatus);
});

test('ações incluem dependências transitivas e remoção de Ver preserva recursos independentes', () => {
    const options = new Map([
        { id: 'PATIENT_READ', available: true, requires: [] },
        { id: 'AGENDA_READ', available: true, requires: ['PATIENT_READ'] },
        { id: 'APPOINTMENT_CREATE', available: true, requires: ['AGENDA_READ'] },
        { id: 'INVENTORY_READ', available: true, requires: [] },
        { id: 'MAP_READ', available: false, requires: [] },
    ].map(option => [option.id, option]));
    const selected = ['INVENTORY_READ'];
    const expanded = changePermission(selected, options, 'APPOINTMENT_CREATE', true);
    assert.deepEqual(expanded, ['INVENTORY_READ', 'PATIENT_READ', 'AGENDA_READ', 'APPOINTMENT_CREATE']);
    assert.deepEqual(changePermission(expanded, options, 'PATIENT_READ', false), selected);
    assert.deepEqual(changePermission(selected, options, 'MAP_READ', true), selected);
    assert.deepEqual(changePermission(selected, options, 'UNKNOWN', true), selected);

    const actions = permissionGroups.flatMap(group => group.resources.flatMap(resource => resource.actions.map(([id]) => id)));
    assert.deepEqual(actions.sort(), Object.values(permissions).filter(id => id !== permissions.manageUsers).sort());
});

test('colunas distinguem um valor ausente de zero e ordenam números sem usar o rótulo formatado', () => {
    const columns = [
        { label: 'Material', value: row => row.name },
        { label: 'Saldo', value: row => row.stock, numeric: true, format: value => `${value} caixas` },
        { label: 'Ativo', value: row => row.active },
    ];
    const rows = [
        { name: 'Luva 10', stock: 10, active: true },
        { name: 'Luva 2', stock: 0, active: false },
        { name: 'Máscara', active: true },
        { name: 'Algodão', stock: 2, active: true },
    ];
    assert.deepEqual(columnOptions(rows, columns[1]), [
        { value: 0, label: '0 caixas' }, { value: 2, label: '2 caixas' }, { value: 10, label: '10 caixas' }, { value: null, label: 'Sem informação' },
    ]);
    assert.deepEqual(applyColumnFilters(rows, columns, { Ativo: [true], Saldo: [2, 10, null] }, { label: 'Saldo', direction: 'desc' })
        .map(row => row.name), ['Luva 10', 'Algodão', 'Máscara']);
    assert.deepEqual(applyColumnFilters(rows, columns, { Saldo: [] }, null), []);
    assert.deepEqual(columnOptions(rows, columns[0]).map(option => option.label), ['Algodão', 'Luva 2', 'Luva 10', 'Máscara']);
    assert.equal(rows[0].name, 'Luva 10');
});
