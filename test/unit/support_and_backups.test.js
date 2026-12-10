import test from 'node:test';
import assert from 'node:assert/strict';
import { browserSummary, mentionsCpf, relativeTime, screenName, statusMeta, supportTextError, timeLabel } from '../../src/feature/support/model/support_model.js';
import { dayLabel, historyRows, lastCopy, lastRehearsal, rehearsalPlan, scheduleProblem } from '../../src/feature/system/model/backup_model.js';
import { forgetLastError, lastError, rememberError } from '../../src/data/api/last_error.js';

test('o pedido de ajuda recusa texto vazio, longo ou com CPF', () => {
    assert.equal(supportTextError('  '), 'Conte o que aconteceu.');
    assert.equal(supportTextError('x'.repeat(2001)), 'Use até 2.000 caracteres.');
    assert.match(supportTextError('A paciente 123.456.789-09 sumiu'), /Tire o CPF/);
    assert.ok(mentionsCpf('cpf 12345678909'));
    assert.ok(!mentionsCpf('Telefone (11) 98765-4321'));
    assert.equal(supportTextError('O mapa não fecha.'), null);
});

test('situações aparecem do lado de quem lê', () => {
    assert.deepEqual(statusMeta('AGUARDANDO_CLINICA'), { label: 'Aguardando a clínica', tone: 'warning' });
    assert.deepEqual(statusMeta('AGUARDANDO_CLINICA', 'clinic'), { label: 'Esperando sua resposta', tone: 'warning' });
    assert.equal(statusMeta('RESOLVIDO', 'clinic').label, 'Resolvido');
    assert.equal(statusMeta('OUTRA').tone, 'neutral');
});

test('o navegador vira nome, versão e sistema', () => {
    assert.equal(browserSummary('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36 Edg/142.0.0.0'), 'Edge 142 · Windows');
    assert.equal(browserSummary('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/141.0 Mobile Safari/537.36'), 'Chrome 141 · Android');
    assert.equal(browserSummary('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'), 'Safari 18 · iOS');
    assert.equal(browserSummary('Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0'), 'Firefox 133 · Linux');
    assert.equal(browserSummary(''), 'Navegador desconhecido');
});

test('tempo relativo dos pedidos', () => {
    const now = new Date(2026, 9, 28, 16, 40);
    assert.equal(relativeTime('2026-10-28T16:40:00', now), 'agora');
    assert.equal(relativeTime('2026-10-28T16:28:00', now), 'há 12 min');
    assert.equal(relativeTime('2026-10-28T14:40:00', now), 'há 2 h');
    assert.equal(relativeTime('2026-10-27T10:00:00', now), 'ontem');
    assert.equal(relativeTime('2026-10-20T10:00:00', now), '20/10/2026');
    assert.equal(relativeTime(null, now), '');
    assert.equal(timeLabel('2026-10-28T16:40:00'), '28/10/2026 às 16:40');
});

test('o último erro guarda código, método e rota, sem parâmetros', () => {
    forgetLastError();
    assert.equal(lastError(), null);
    rememberError({ method: 'patch', url: '/daily-map/31/close' }, 422);
    assert.equal(lastError(), '422 · PATCH /daily-map/31/close');
    rememberError({ url: 'http://127.0.0.1:5180/dentalflow-api/v1/patient?search=Maria' }, 0);
    assert.equal(lastError(), 'sem conexão · GET /patient');
    rememberError(null, 500);
    assert.equal(lastError(), 'sem conexão · GET /patient');
});

const items = [
    { name: 'daily-20261028-030000.sql.gz', createdAt: '2026-10-28T03:00:00', bytes: 37000, kind: 'daily' },
    { name: 'safety-20261028-100000.sql.gz', createdAt: '2026-10-28T10:00:00', bytes: 37000, kind: 'safety' },
    { name: 'weekly-20261025-030000.sql.gz', createdAt: '2026-10-25T03:00:00', bytes: 36000, kind: 'weekly' },
];
const events = [
    { at: '2026-10-28T03:00:04', kind: 'daily', ok: true, backup: 'daily-20261028-030000.sql.gz', seconds: 4, detail: '' },
    { at: '2026-10-27T03:00:00', kind: 'daily', ok: false, backup: null, seconds: 1, detail: 'banco indisponível' },
    { at: '2026-10-25T04:10:00', kind: 'rehearsal', ok: true, backup: 'weekly-20261025-030000.sql.gz', seconds: 9, detail: '24 tabelas e 310 registros conferidos' },
    { at: '2026-10-26T10:00:00', kind: 'restore', ok: false, backup: null, seconds: null, detail: '' },
];

test('cópias: última cópia, último ensaio e histórico numa lista só', () => {
    const now = new Date(2026, 9, 28, 16, 0);
    assert.equal(dayLabel('2026-10-28T03:02:00', now), 'Hoje, 03:02');
    assert.equal(dayLabel('2026-10-27T03:01:00', now), 'Ontem, 03:01');
    assert.equal(dayLabel('2026-10-25T04:10:00', now), 'Domingo, 04:10');
    assert.equal(dayLabel('2026-10-01T04:10:00', now), '01/10/2026, 04:10');
    assert.equal(dayLabel(null), '—');
    assert.equal(lastCopy(items, events).seconds, 4);
    assert.equal(lastCopy([], events), null);
    assert.equal(lastRehearsal(events).detail, '24 tabelas e 310 registros conferidos');
    assert.equal(lastRehearsal([]), null);
    const rows = historyRows(items, events);
    assert.deepEqual(rows.map(row => row.kind), ['Antes da restauração', 'Diária', 'Diária', 'Restauração', 'Ensaio', 'Semanal']);
    assert.equal(rows[1].result, 'Concluída em 4 s');
    assert.equal(rows[2].result, 'Falhou · banco indisponível');
    assert.equal(rows[3].result, 'Falhou · erro desconhecido');
    assert.equal(rows[4].result, 'Conferida: 24 tabelas e 310 registros conferidos');
    assert.equal(rows[5].result, 'Concluída');
});

test('agenda das cópias: horários e quantidades dentro dos limites', () => {
    const valid = { dailyTime: '03:00', rehearsalDay: 7, rehearsalTime: '04:00', keepDaily: 7, keepWeekly: 4 };
    assert.equal(scheduleProblem(valid), null);
    assert.match(scheduleProblem({ ...valid, dailyTime: '3:00' }), /formato/);
    assert.match(scheduleProblem({ ...valid, keepDaily: '2' }), /3 a 30/);
    assert.match(scheduleProblem({ ...valid, keepWeekly: 13 }), /até 12/);
    assert.equal(rehearsalPlan(valid), 'Domingo, 04:00');
    assert.equal(rehearsalPlan(null), '—');
});

test('a tela anexada vem da rota e nunca do título, que pode ter o nome de um paciente', () => {
    assert.equal(screenName('/hoje'), 'Início');
    assert.equal(screenName('/pacientes/31'), 'Ficha do paciente');
    assert.equal(screenName('/pacientes/31/editar'), 'Editar paciente');
    assert.equal(screenName('/mapa/12'), 'Mapa do dia (lançamento)');
    assert.equal(screenName('/clinica/usuarios/4/permissoes'), 'Clínica · Acessos');
    assert.equal(screenName('/rota-nova'), 'Outra tela');
    assert.equal(screenName(), 'Outra tela');
});
