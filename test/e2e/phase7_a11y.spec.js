import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test } from './fixtures.js';
import { signIn, useFakeApi } from './fake_api.js';
import { openTicket, systemHandler, systemState } from './fake_system.js';
import { permissions } from '../../src/feature/auth/model/permissions.js';

// Telas da Fase 7 sem violações do axe e com a árvore de acessibilidade (o que o leitor de tela anuncia)
// nomeada. Com EVIDENCE_DIR, a árvore de cada tela é gravada como evidência da UAT.
const ok = data => ({ status: 200, body: { data } });

async function check(page, name) {
    const violations = (await new AxeBuilder({ page }).include('main').analyze()).violations;
    expect(violations.map(item => `${item.id}: ${item.nodes.length}`), name).toEqual([]);
    const tree = await page.locator('main').ariaSnapshot();
    expect(tree).toMatch(/heading .*\[level=1\]/);
    expect(tree).not.toMatch(/- (button|textbox|combobox|link|checkbox|radio)(:|$| \[)/m);
    if (process.env.EVIDENCE_DIR) {
        mkdirSync(process.env.EVIDENCE_DIR, { recursive: true });
        writeFileSync(`${process.env.EVIDENCE_DIR}/${name}.txt`, tree, 'utf8');
    }
}

test('área do dentista: agenda, horários e desempenho', async ({ page }) => {
    const db = await useFakeApi(page);
    db.extra = ({ path }) => {
        if (path === '/dentist/3/schedule') return ok({ workHours: [{ weekday: 1, start: '08:00', end: '12:00' }],
            blocks: [{ id: 1, start: '2026-10-30T08:00', end: '2026-10-30T12:00', kind: 'FOLGA', reason: 'Curso de atualização' }] });
        if (path === '/dentist/3/performance') return ok({ months: [
            { month: '2026-09', visits: 4, revenue: 600, averageTicket: 150, missed: 0, cancelled: 1, newPatients: 1 },
            { month: '2026-10', visits: 7, revenue: 900, averageTicket: 128.57, missed: 2, cancelled: 0, newPatients: 2 },
        ], procedures: [{ name: 'Limpeza', visits: 3 }] });
    };
    await signIn(page, 'ana', '/minha-agenda');
    await expect(page.getByRole('region', { name: 'Agenda de Dra. Ana Lima' })).toBeVisible();
    await check(page, 'dentista_agenda');
    await page.getByRole('button', { name: 'Horários', exact: true }).click();
    await expect(page.getByRole('group', { name: 'Segunda-feira' })).toBeVisible();
    await check(page, 'dentista_horarios');
    await page.getByRole('button', { name: 'Desempenho', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Procedimentos mais feitos' })).toBeVisible();
    await check(page, 'dentista_desempenho');
});

test('Painel com todas as clínicas e escolha de clínica', async ({ page }) => {
    const db = await useFakeApi(page);
    const allowed = Object.values(permissions);
    db.users[0].clinics = [
        { id: 1, name: 'Clínica Centro', owner: true, dentistId: 3, permissions: allowed },
        { id: 2, name: 'Clínica Bairro Novo', owner: true, dentistId: null, permissions: allowed },
    ];
    db.extra = ({ path }) => {
        if (path === '/dashboard/backup-status') return ok({ failed: false });
        if (path === '/dashboard/clinics') return ok(db.users[0].clinics.map(clinic => ({ id: clinic.id, name: clinic.name,
            gross: 5230, realResult: 2500, visits: 35, noShows: 2, issues: 1, previousGross: 1200, previousResult: 900 })));
    };
    await signIn(page, 'ana', '/painel');
    await page.getByRole('button', { name: 'Clínica atual: Clínica Centro' }).click();
    await page.getByRole('menuitem', { name: 'Todas as clínicas' }).click();
    await expect(page.getByText(/10\.460,00/)).toBeVisible();
    await check(page, 'painel_todas_as_clinicas');
    await page.goto('./#/pacientes');
    await expect(page.getByRole('heading', { name: 'Escolha uma clínica' })).toBeVisible();
    await check(page, 'escolha_de_clinica');
});

test('administração do sistema', async ({ page }) => {
    const db = await useFakeApi(page);
    db.users.push({ id: 9, clinicId: null, dentistId: null, login: 'suporte', name: 'Suporte', password: 'senha123', accessLevel: 'ADMIN', active: true, permissions: [] });
    const metric = { label: 'GET /patient/{id}', requests: 12, averageMs: 110, p95Ms: 150, errors: 1 };
    const state = systemState();
    openTicket(state, db.users.find(user => user.login === 'ana'), 'Não consigo fechar o mapa do dia. Apareceu um erro.',
        { screen: 'Mapa do dia', version: '2026.12.09', browser: 'Edge 142 · Windows', lastError: '422 · PATCH /daily-map/31/close' });
    const system = systemHandler(db, state);
    db.extra = request => {
        const { path } = request;
        if (!path.startsWith('/system/')) return undefined;
        if (path.endsWith('/overview')) return ok({ version: 'teste', checkedAt: '2026-10-28T10:00', databaseUp: true,
            databaseBytes: 8_000_000, backupFreeBytes: 500_000_000, total: metric, routes: [metric],
            trend: [{ ...metric, label: '2026-10-28T09:00' }, { ...metric, label: '2026-10-28T10:00', averageMs: 95 }],
            errors: [{ when: '2026-10-28T09:40', route: metric.label, status: 404, message: 'Registro não encontrado' }] });
        if (path.endsWith('/people')) return ok([]);
        if (path.endsWith('/audit')) return ok({ items: [], more: false });
        if (path.endsWith('/sessions')) return ok({ items: [], more: false });
        return system(request);
    };
    await signIn(page, 'suporte', '/administracao');
    await expect(page.getByText('Registro não encontrado')).toBeVisible();
    await check(page, 'administracao');
    await page.getByRole('group', { name: 'Administração do sistema' }).getByRole('button', { name: /^Suporte/ }).click();
    await expect(page.getByText('422 · PATCH /daily-map/31/close')).toBeVisible();
    await check(page, 'administracao_suporte');
    await page.getByRole('button', { name: 'Cópias de segurança', exact: true }).click();
    await expect(page.getByText('Falhou · banco indisponível')).toBeVisible();
    await check(page, 'administracao_copias');
});
