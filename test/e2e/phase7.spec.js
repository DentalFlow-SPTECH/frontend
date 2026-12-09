import { expect, test } from './fixtures.js';
import { signIn, useFakeApi } from './fake_api.js';
import { permissions } from '../../src/feature/auth/model/permissions.js';

const ok = (data, status = 200) => ({ status, body: { data } });
const noContent = { status: 204, body: undefined };
const deny = { status: 403, body: { status: 403, message: 'Acesso restrito' } };

test('a área do dentista mostra a jornada, salva um bloqueio e expõe os indicadores mensais', async ({ page }) => {
    const db = await useFakeApi(page);
    let hours = [];
    let blocks = [];
    db.extra = ({ method, path, body }) => {
        if (path === '/dentist/3/schedule') return ok({ workHours: hours, blocks });
        if (path === '/dentist/3/work-hours') { hours = body; return ok(hours); }
        if (path === '/dentist/3/blocks') { blocks = [{ ...body, id: 1 }]; return ok(blocks[0], 201); }
        if (path === '/dentist/3/blocks/1' && method === 'DELETE') { blocks = []; return noContent; }
        if (path === '/dentist/3/performance') return ok({ months: [
            { month: '2026-09', visits: 4, revenue: 600, averageTicket: 150, missed: 0, cancelled: 1, newPatients: 1 },
            { month: '2026-10', visits: 7, revenue: 900, averageTicket: 128.57, missed: 2, cancelled: 0, newPatients: 2 },
        ], procedures: [{ name: 'Limpeza', visits: 3 }] });
    };
    await signIn(page, 'ana', '/minha-agenda');
    await expect(page.getByRole('heading', { name: 'Dra. Ana Lima' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Agenda de Dra. Ana Lima' })).toBeVisible();
    await page.getByRole('button', { name: 'Próxima semana' }).click();
    await page.getByRole('button', { name: 'Hoje', exact: true }).click();
    await page.getByRole('button', { name: 'Horários', exact: true }).click();
    const monday = page.getByRole('group', { name: 'Segunda-feira' });
    await monday.getByRole('button', { name: 'Adicionar horário' }).click();
    await monday.getByLabel('Início 1').fill('08:00');
    await monday.getByLabel('Fim 1').fill('12:00');
    await page.getByRole('button', { name: 'Salvar jornada' }).click();
    await expect(page.getByText('Jornada salva', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Novo bloqueio' }).click();
    await page.getByLabel('Início do bloqueio').fill('2026-10-30T08:00');
    await page.getByLabel('Fim do bloqueio').fill('2026-10-30T12:00');
    await page.getByLabel('Motivo', { exact: true }).fill('Curso de atualização');
    await page.getByRole('button', { name: 'Salvar bloqueio' }).click();
    await expect(page.getByText('Curso de atualização', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Remover bloqueio' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Remover bloqueio' }).click();
    await expect(page.getByText('Nenhum bloqueio atual ou futuro.')).toBeVisible();
    await page.getByRole('button', { name: 'Desempenho', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Procedimentos mais feitos' })).toBeVisible();
    await page.getByText('Ver dados mensais').click();
    await expect(page.getByText(/7 atendimentos.*2 pacientes novos/)).toBeVisible();
});

test('seleção de clínica consolida Painel e Convênios e exige uma unidade em Pacientes', async ({ page }) => {
    const db = await useFakeApi(page);
    const allowed = Object.values(permissions);
    db.users[0].clinics = [
        { id: 1, name: 'Clínica Centro', owner: true, dentistId: 3, permissions: allowed },
        { id: 2, name: 'Clínica Bairro Novo', owner: true, dentistId: null, permissions: allowed.filter(value => !value.startsWith('MAP_')) },
    ];
    let scoped;
    db.extra = ({ path, headers }) => {
        if (path === '/dashboard/backup-status') return ok({ failed: true });
        if (path === '/dashboard/clinics') return ok(db.users[0].clinics.map(clinic => ({ id: clinic.id, name: clinic.name,
            gross: 5230, realResult: 2500, visits: 35, noShows: 2, issues: 1, previousGross: 1200, previousResult: 900 })));
        if (path === '/insurance-claims/clinics') return ok([{ id: 2, name: 'Clínica Bairro Novo', totals: { documents: { amount: 46 }, openDenials: { amount: 32 }, confirmedLoss: { amount: 11 }, documentsWithoutAmount: 1 } }]);
        if (path === '/patient') scoped = headers['x-clinic-id'];
    };
    await signIn(page, 'ana', '/painel');
    await page.getByRole('button', { name: 'Clínica atual: Clínica Centro' }).click();
    await page.getByRole('menuitem', { name: 'Todas as clínicas' }).click();
    await expect(page.getByText(/10\.460,00/)).toBeVisible();
    await expect(page.getByText('Cópia de segurança pendente', { exact: true })).toBeVisible();
    await page.goto('./#/financeiro');
    await expect(page.getByText(/10\.460,00/)).toBeVisible();
    await page.goto('./#/convenios');
    await expect(page.getByRole('heading', { name: 'Por clínica' })).toBeVisible();
    await page.goto('./#/pacientes');
    await expect(page.getByRole('heading', { name: 'Escolha uma clínica' })).toBeVisible();
    await page.getByRole('button', { name: 'Clínica Bairro Novo', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Pacientes', exact: true })).toBeVisible();
    await expect.poll(() => scoped).toBe('2');
});

test('a conta técnica vê métricas, confirmação de restauração, auditoria e sessões', async ({ page }) => {
    const db = await useFakeApi(page);
    db.users.push({ id: 9, clinicId: null, dentistId: null, login: 'suporte', name: 'Suporte', password: 'senha123', accessLevel: 'ADMIN', active: true, permissions: [] });
    let restored = false;
    let open = true;
    const metric = { label: 'GET /patient/{id}', requests: 12, averageMs: 110, p95Ms: 150, errors: 1 };
    const name = 'daily-20261028-030000.sql.gz';
    db.extra = ({ path, body, user, query }) => {
        if (!path.startsWith('/system/')) return;
        if (user.accessLevel !== 'ADMIN') return deny;
        if (path.endsWith('/overview')) return ok({ version: 'teste-fase-7', checkedAt: '2026-10-28T10:00', databaseUp: true,
            databaseBytes: 8_000_000, backupFreeBytes: 500_000_000, total: metric, routes: [metric],
            trend: [{ ...metric, label: '2026-10-28T09:00' }, { ...metric, label: '2026-10-28T10:00', averageMs: 95 }],
            errors: [{ when: '2026-10-28T09:40', route: metric.label, status: 404, message: 'Registro não encontrado' }] });
        if (path.endsWith('/backups')) return ok({ items: [{ name, createdAt: '2026-10-28T03:00:00', bytes: 4300000, kind: 'daily' }], restoreStatus: restored ? 'PENDING' : 'IDLE' });
        if (path.endsWith('/restore')) {
            if (body.confirmation !== 'RESTAURAR') return { status: 422, body: { message: 'Digite RESTAURAR' } };
            restored = true;
            return ok('PENDING', 202);
        }
        if (path.endsWith('/people')) return ok(query.get('search') ? [{ id: 8, name: 'Carla Souza', login: 'carla' }] : []);
        if (path.endsWith('/audit')) return ok({ items: [{ id: 1, when: '2026-10-28T09:40', person: 'Carla Souza', login: 'carla', table: 'agendamento', recordId: 18, action: 'CADASTRO_CRIADO' }], more: false });
        if (path.endsWith('/sessions')) return ok({ items: open ? [{ userId: 8, name: 'Carla Souza', login: 'carla', count: 2, renewedAt: '2026-10-28T08:00' }] : [], more: false });
        if (path.endsWith('/sessions/8')) { open = false; return noContent; }
    };
    await signIn(page, 'suporte', '/administracao');
    await expect(page.getByRole('heading', { name: 'Administração do sistema' })).toBeVisible();
    await page.getByLabel('Janela das métricas').selectOption('168');
    await expect(page.getByText('Registro não encontrado')).toBeVisible();
    await page.getByRole('button', { name: 'Restaurar cópia de', exact: false }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Restaurar dados' }).click();
    await expect(dialog.getByText('Digite RESTAURAR', { exact: true })).toBeVisible();
    await dialog.getByLabel('Confirmação').fill('RESTAURAR');
    await dialog.getByRole('button', { name: 'Restaurar dados' }).click();
    await expect(page.getByText('Restauração solicitada', { exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Auditoria', exact: true }).click();
    await page.getByLabel('Buscar pessoa').fill('Carla');
    await page.getByRole('button', { name: 'Carla Souza · carla' }).click();
    await page.getByRole('button', { name: 'Aplicar filtros' }).click();
    await expect(page.getByRole('cell', { name: 'cadastro criado', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Sessões', exact: true }).click();
    await page.getByRole('button', { name: 'Encerrar sessões' }).click();
    await dialog.getByRole('button', { name: 'Encerrar sessões' }).click();
    await expect(page.getByText('Nenhuma sessão aberta.')).toBeVisible();
});
