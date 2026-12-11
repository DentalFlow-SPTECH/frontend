import assert from 'node:assert/strict';
import test from 'node:test';
import { createLookups } from '../../src/data/lookups.js';
import { createRepositories } from '../../src/data/repositories.js';
import { emptyDailyMapForm } from '../../src/feature/daily_map/model/daily_map_model.js';

const actor = { id: 2, clinicId: 9, dentistId: 3 };
const day = '2026-10-02';
const session = { user: () => actor };
const dentists = [{ id: 3, name: 'Dra. Aline' }];
const procedures = [{ id: 4, name: 'Limpeza', durationMinutes: 60 }];
const patient = { id: 5, name: 'Paciente de teste', cpf: '12345678901' };
const appointment = { id: 6, patientId: 5, procedureId: 4, dentistId: 3, scheduledAt: day + 'T09:00:00', status: 'CONFIRMADO', userId: 7 };

test('referências de uma clínica compartilham requisições e uma falha permite tentar novamente', async t => {
    let clinicId = 9;
    const list = t.mock.fn(async ({ clinicId }) => [{ id: clinicId }]);
    const lookups = createLookups({ dentist: { list } }, { user: () => ({ clinicId }) });
    assert.strictEqual(lookups.dentists(), lookups.dentists());
    assert.deepEqual(await lookups.dentists(), [{ id: 9 }]);
    clinicId = 10;
    assert.deepEqual(await lookups.dentists(), [{ id: 10 }]);
    assert.equal(list.mock.callCount(), 2);
    lookups.invalidate('patient');
    await lookups.dentists();
    assert.equal(list.mock.callCount(), 2);
    lookups.invalidate('dentist');
    list.mock.mockImplementationOnce(async () => { throw new Error('Sem rede'); });
    await assert.rejects(lookups.dentists(), /Sem rede/);
    assert.deepEqual(await lookups.dentists(), [{ id: 10 }]);
    assert.equal(list.mock.callCount(), 4);
});

test('Agenda usa um intervalo, agrupa consultas e preserva o status durante a remarcação', async t => {
    const list = t.mock.fn(async () => [appointment, { ...appointment, id: 10, status: 'CANCELADO' }]);
    const record = t.mock.fn(async () => appointment);
    const api = {
        appointment: { list, get: record, update: record, create: record, setStatus: record },
        dentist: { list: async () => dentists }, procedure: { list: async () => procedures }, patient: { list: async () => [patient] },
    };
    const { agenda } = createRepositories(api, session);
    assert.deepEqual(await agenda.monthCounts([]), {});
    const dates = [day, '2026-10-03'];
    const result = await agenda.days(dates);
    assert.deepEqual(list.mock.calls[0].arguments, [{ from: day, to: dates.at(-1) }]);
    assert.equal(result.byDate[day][0].patientName, patient.name);
    assert.deepEqual(result.byDate[dates.at(-1)], []);
    assert.deepEqual(await agenda.monthCounts([day]), { [day]: 1 });
    assert.deepEqual(list.mock.calls[1].arguments, [{ date: day }]);
    assert.equal((await agenda.get(6)).appointment.end, 600);
    assert.equal((await agenda.setStatus(6, 'CONFIRMADO')).status, 'CONFIRMADO');
    const form = { date: day, time: '10:00', dentistId: '3', patientId: '5', procedureId: '4', notes: '' };
    await agenda.create(form);
    await agenda.update(6, form, appointment);
    const [created] = record.mock.calls[2].arguments;
    const [id, updated] = record.mock.calls[3].arguments;
    assert.equal(created.status, 'AGENDADO');
    assert.equal(created.userId, actor.id);
    assert.equal(id, 6);
    assert.equal(updated.userId, appointment.userId);
    assert.equal(updated.clinicId, actor.clinicId);
    assert.equal(updated.scheduledAt, day + 'T10:00:00');
    assert.equal(Object.hasOwn(updated, 'status'), false);

    const historical = { ...appointment, date: day, time: '09:00', scheduledAt: day + 'T09:00:45' };
    await agenda.update(6, { ...form, time: historical.time, notes: 'Observação atualizada' }, historical);
    assert.equal(record.mock.calls.at(-1).arguments[1].scheduledAt, historical.scheduledAt);
});

test('Mapa consulta o dentista vinculado e distingue mapa ausente de falha da API', async t => {
    const list = t.mock.fn(async () => []);
    const submit = t.mock.fn(async () => ({ id: 1 }));
    const calls = t.mock.fn(async () => [appointment]);
    const api = {
        dailyMap: { list, get: submit, create: submit, update: submit, close: submit },
        appointment: { list: calls }, dentist: { list: async () => dentists },
        procedure: { list: async () => procedures }, patient: { list: async () => [patient] },
    };
    const { dailyMap } = createRepositories(api, session);
    await dailyMap.range(day, day);
    assert.deepEqual(list.mock.calls[0].arguments, [{ start: day, end: day }]);
    list.mock.mockImplementationOnce(async () => { throw Object.assign(new Error('Mapa ausente'), { status: 404 }); });
    assert.equal(await dailyMap.byDate(day), null);
    list.mock.mockImplementationOnce(async () => { throw Object.assign(new Error('Falha da API'), { status: 503 }); });
    await assert.rejects(dailyMap.byDate(day), /Falha da API/);
    assert.equal((await dailyMap.appointmentsOf(day)).appointments[0].procedureName, 'Limpeza');
    assert.deepEqual(calls.mock.calls[0].arguments, [{ date: day, dentistId: 3 }]);
    assert.deepEqual(await dailyMap.references(), { procedures, patients: [patient] });
    const form = emptyDailyMapForm(day);
    await dailyMap.save(null, form);
    await dailyMap.save(1, form);
    await dailyMap.close(1);
    assert.equal(submit.mock.calls[0].arguments[0].date, day);
    assert.equal(submit.mock.calls[1].arguments[0], 1);
    assert.deepEqual(submit.mock.calls[2].arguments, [1]);
});

test('cadastros invalidam referências após alteração e permissões são salvas no usuário escolhido', async t => {
    const send = t.mock.fn(async (...args) => args.at(-1));
    const patientList = t.mock.fn(async () => [patient]);
    const dentistList = t.mock.fn(async () => dentists);
    const procedureList = t.mock.fn(async () => procedures);
    const api = {
        patient: { list: patientList, create: send, update: send, setActive: send },
        dentist: { list: dentistList, update: send },
        procedure: { list: procedureList, create: send },
        user: { permissions: send, updatePermissions: send },
    };
    const repositories = createRepositories(api, session);
    const { clinic } = repositories;
    await clinic.dentists();
    const updated = await clinic.saveDentist(3, { name: ' Dra. Aline ', cro: 'cro-sp-1', specialty: '', phone: '' });
    assert.deepEqual(updated, { name: 'Dra. Aline', cro: 'CRO-SP-1', specialty: null, phone: null, clinicId: 9 });
    await clinic.dentists();
    assert.equal(dentistList.mock.callCount(), 2);
    await clinic.procedures();
    const created = await clinic.saveProcedure(null, { name: 'Novo', price: '125,50', durationMinutes: '45' });
    assert.equal(created.price, 125.5);
    await clinic.procedures();
    assert.equal(procedureList.mock.callCount(), 2);
    await repositories.patient.list();
    await repositories.patient.setActive(patient.id, false);
    await repositories.patient.list();
    assert.equal(patientList.mock.callCount(), 2);
    await clinic.permissions(8);
    const selected = ['INVENTORY_READ'];
    await clinic.updatePermissions(8, selected);
    assert.deepEqual(send.mock.calls.slice(-2).map(call => call.arguments), [[8], [8, selected]]);
});
