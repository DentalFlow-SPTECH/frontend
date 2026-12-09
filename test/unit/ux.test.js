import test from 'node:test';
import assert from 'node:assert/strict';
import { pageList, paginate } from '../../src/component/pagination.js';
import { composeAddress, composeClinicAddress, splitAddress, splitClinicAddress } from '../../src/component/address.js';
import { moneyShort } from '../../src/component/format.js';
import { comparisonText, countChange, financeSummary, heatMap, moneyStatement, trendWindow } from '../../src/feature/dashboard/model/dashboard_model.js';
import { createCepApi } from '../../src/data/api/cep_api.js';

test('paginação limita a página pedida e informa o intervalo mostrado', () => {
    const items = Array.from({ length: 45 }, (_, index) => index + 1);
    assert.deepEqual(paginate(items, 2, 20), { items: items.slice(20, 40), page: 2, pageCount: 3, total: 45, from: 21, to: 40 });
    assert.equal(paginate(items, 9, 20).page, 3);
    assert.equal(paginate(items, 'x', 20).page, 1);
    assert.deepEqual(paginate([], null, 20), { items: [], page: 1, pageCount: 1, total: 0, from: 0, to: 0 });
    assert.deepEqual(pageList(1, 1), [1]);
    assert.deepEqual(pageList(1, 5), [1, 2, '…', 5]);
    assert.deepEqual(pageList(3, 5), [1, 2, 3, 4, 5]);
    assert.deepEqual(pageList(6, 12), [1, '…', 5, 6, 7, '…', 12]);
});

test('endereço: monta e separa rua, número e complemento sem perder texto', () => {
    assert.equal(composeAddress({ street: 'Rua A', number: '10', complement: '' }), 'Rua A, 10');
    assert.equal(composeAddress({ street: ' Praça da Sé ', number: '100', complement: 'Sala 2' }), 'Praça da Sé, 100 - Sala 2');
    assert.deepEqual(splitAddress('Praça da Sé, 100 - Sala 2'), { street: 'Praça da Sé', number: '100', complement: 'Sala 2' });
    assert.deepEqual(splitAddress('Rua B, s/n'), { street: 'Rua B', number: 's/n', complement: '' });
    for (const legacy of ['Avenida Paulista 1000', 'Rua X, fundos', 'Rua X, 12, casa 2', ''])
        assert.equal(composeAddress(splitAddress(legacy)), legacy);
    const clinic = { street: 'Rua X', number: '123', complement: 'Sala 2', neighborhood: 'Vila Mariana', city: 'São Paulo', state: 'SP', zipCode: '04010-100' };
    assert.equal(composeClinicAddress({ ...clinic, state: 'sp' }), 'Rua X, 123 - Sala 2, Vila Mariana, São Paulo/SP, 04010-100');
    assert.deepEqual(splitClinicAddress('Rua X, 123 - Sala 2, Vila Mariana, São Paulo/SP, 04010-100'), clinic);
    for (const legacy of ['Rua das Flores, 100', 'Av. Paulista, 1000 - Bela Vista, São Paulo - SP'])
        assert.equal(composeClinicAddress(splitClinicAddress(legacy)), legacy);
});

test('valores curtos em reais', () => {
    assert.equal(moneyShort(800), 'R$ 800');
    assert.equal(moneyShort(1200), 'R$ 1,2 mil');
    assert.equal(moneyShort(2500000), 'R$ 2,5 mi');
});

test('mapa de calor conta só atendimentos concluídos, mostra só horas usadas e responde em frase', () => {
    const at = (day, hour, status = 'CONCLUIDO') => ({ status, scheduledAt: `2026-11-${day}T${hour}:00:00` });
    const heat = heatMap([at('02', '08'), at('02', '09'), at('03', '08'), at('04', '10'), at('05', '15'), at('07', '15'), at('06', '16', 'FALTOU')], 11);
    assert.deepEqual(heat.hours, [8, 9, 10, 15, 16]);
    assert.deepEqual(heat.rows.map(row => row.short), ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']);
    assert.equal(heat.total, 6);
    assert.equal(heat.title, '2 em cada 3 atendimentos de novembro foram de manhã');
    assert.deepEqual(heat.rows[0].cells.map(cell => cell.level), [3, 3, 0, 0, 0]);
    assert.equal(heatMap([at('05', '15')], 11).title, 'Todos os atendimentos de novembro foram à tarde');
    assert.equal(heatMap([], 11).title, null);
});

test('extrato fecha a conta: entrou menos saídas igual ao que sobrou', () => {
    const overview = { month: 11, status: 'CLOSED', cardFees: 276.04, previous: { month: 10, gross: 19124, realResult: 11939.14 },
        current: { gross: 18907, finalBalance: 12968.99, materialCost: 1292.54, realResult: 11676.45, workedDays: 19 } };
    const statement = moneyStatement(overview);
    assert.equal(statement.outs[0].value.toFixed(2), '5661.97');
    assert.equal((statement.gross - statement.outs.reduce((sum, out) => sum + out.value, 0)).toFixed(2), statement.left.toFixed(2));
    assert.deepEqual(financeSummary(overview).change, { tone: 'bad', text: 'Sobrou 2% menos que em outubro (R$\u00a011.939)' });
    assert.equal(moneyStatement({ ...overview, current: { ...overview.current, workedDays: 0 } }), null);
    const dentist = moneyStatement({ ...overview, current: { ...overview.current, materialCost: null, realResult: null } });
    assert.equal(dentist.leftLabel, 'Sobrou antes do material');
    assert.equal(dentist.outs[1].value, null);
});

test('últimos meses: ignora meses antes do primeiro mapa e compara com a média', () => {
    const trend = [null, null, 1000, 1000, 1200].map((gross, index) => ({ year: 2026, month: index + 6, gross }));
    const closed = trendWindow({ month: 10, status: 'CLOSED', trend, current: { gross: 1200, workedDays: 5 } });
    assert.equal(closed.points.length, 3);
    assert.equal(closed.title, 'Outubro faturou 20% acima da média dos últimos 2 meses');
    const progress = trendWindow({ month: 10, status: 'IN_PROGRESS', trend, forecast: { projectedGross: 1010 }, current: { gross: 300, workedDays: 2 } });
    assert.equal(progress.title, 'No ritmo atual, outubro deve fechar na média dos últimos 2 meses');
});

test('mudança de contagem só vale para mês fechado e menos faltas é bom', () => {
    const closed = { status: 'CLOSED', previous: { month: 9 } };
    assert.deepEqual(countChange(3, 5, closed, true), { tone: 'good', text: '2 a menos que setembro' });
    assert.deepEqual(countChange(5, 5, closed), { tone: 'flat', text: 'Igual a setembro' });
    assert.equal(countChange(3, 5, { ...closed, status: 'IN_PROGRESS' }), null);
});

test('comparativo mantém mês sem dados distinto de zero e lê redução de prejuízo como alta', () => {
    assert.equal(comparisonText(50, null, 'setembro'), null);
    assert.equal(comparisonText(50, 0, 'setembro'), null);
    assert.deepEqual(comparisonText(0, 50, 'setembro'), { direction: 'down', text: '100% abaixo de setembro' });
    assert.deepEqual(comparisonText(-50, -100, 'setembro'), { direction: 'up', text: '50% acima de setembro' });
});

test('ViaCEP: só manda o CEP, sem credenciais; CEP inexistente vira null e demora vira erro', async () => {
    const calls = [];
    const reply = body => async (url, options) => {
        calls.push({ url, options });
        return { ok: true, status: 200, json: async () => body };
    };
    const found = await createCepApi({ fetch: reply({ cep: '01001-000', logradouro: 'Praça da Sé', bairro: 'Sé', localidade: 'São Paulo', uf: 'SP' }) }).lookup('01001-000');
    assert.deepEqual(found, { zipCode: '01001-000', street: 'Praça da Sé', neighborhood: 'Sé', city: 'São Paulo', state: 'SP' });
    assert.equal(calls[0].url, 'https://viacep.com.br/ws/01001000/json/');
    assert.equal(calls[0].options.credentials, 'omit');
    assert.equal(calls[0].options.headers, undefined);
    assert.equal(await createCepApi({ fetch: reply({ erro: true }) }).lookup('99999999'), null);
    assert.equal(await createCepApi({ fetch: reply({}) }).lookup('0100'), null);
    assert.equal(calls.length, 2);
    const never = (_, { signal }) => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('tempo esgotado'))));
    await assert.rejects(createCepApi({ fetch: never, timeout: 10 }).lookup('01001000'));
});
