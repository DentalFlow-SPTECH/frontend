import { join } from 'node:path';
import { expect, test } from './fixtures.js';

test.skip(!process.env.E2E_REAL_API, 'defina E2E_REAL_API=1 com uma stack descartável');
test.describe.configure({ mode: 'serial' });

async function signIn(page, login, route, password = process.env.E2E_PASSWORD ?? 'senha123') {
    await page.goto(`./#/entrar?volta=${encodeURIComponent(route)}`);
    await page.getByLabel('Usuário').fill(login);
    await page.getByLabel('Senha', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page).toHaveURL(new RegExp(`#${route}`), { timeout: 20_000 });
}

async function evidence(page, name) {
    if (process.env.DENTALFLOW_UAT_DIR)
        await page.screenshot({ path: join(process.env.DENTALFLOW_UAT_DIR, name + '.png'), animations: 'disabled' });
}

test('dentista persiste um bloqueio e consulta o desempenho no MySQL', async ({ page, isMobile }) => {
    test.skip(isMobile, 'o fluxo real roda uma vez por execução');
    test.setTimeout(75_000);
    await signIn(page, 'ana', '/minha-agenda');
    await expect(page.getByRole('region', { name: /Agenda de / })).toBeVisible();
    await page.getByRole('button', { name: 'Horários', exact: true }).click();
    await page.getByRole('button', { name: 'Novo bloqueio' }).click();
    const day = new Date();
    day.setDate(day.getDate() + 75);
    const date = day.toISOString().slice(0, 10);
    const reason = `Curso UAT ${Date.now().toString().slice(-6)}`;
    await page.getByLabel('Início do bloqueio').fill(`${date}T08:00`);
    await page.getByLabel('Fim do bloqueio').fill(`${date}T10:00`);
    await page.getByLabel('Motivo', { exact: true }).fill(reason);
    await page.getByRole('button', { name: 'Salvar bloqueio' }).click();
    await expect(page.getByText(reason, { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText(reason, { exact: true })).toBeVisible();
    await evidence(page, 'uat_dentista_horarios');
    const entry = page.getByRole('listitem').filter({ hasText: reason });
    await entry.getByRole('button', { name: 'Remover bloqueio' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Remover bloqueio' }).click();
    await expect(page.getByText(reason, { exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Desempenho', exact: true }).click();
    await page.getByLabel('Mês do desempenho').selectOption('2026-10');
    await expect(page.getByRole('heading', { name: 'Procedimentos mais feitos' })).toBeVisible();
    await expect(page.getByText('Ticket médio', { exact: true })).toBeVisible();
    await evidence(page, 'uat_dentista_desempenho');
});

test('proprietária cadastra uma clínica, concede e remove acesso e consolida os dados', async ({ page, isMobile }) => {
    test.skip(isMobile, 'o fluxo real roda uma vez por execução');
    test.setTimeout(75_000);
    await signIn(page, 'ana', '/clinicas/nova');
    const name = `Clínica UAT ${Date.now().toString().slice(-6)}`;
    await page.getByLabel('Nome da clínica').fill(name);
    await page.getByRole('button', { name: 'Cadastrar clínica' }).click();
    await expect(page.getByRole('heading', { name: 'Minhas clínicas' })).toBeVisible();
    await page.getByRole('listitem').filter({ hasText: name }).getByRole('link', { name: 'Gerenciar acessos' }).click();
    await page.getByLabel('Buscar pessoa').fill('carla');
    const carla = page.getByRole('listitem').filter({ hasText: /Carla/ });
    await carla.getByRole('button', { name: 'Conceder acesso' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Salvar acesso' }).click();
    await expect(carla.getByText('Com acesso', { exact: true })).toBeVisible();
    await carla.getByRole('button', { name: 'Remover acesso' }).click();
    await dialog.getByRole('button', { name: 'Remover acesso' }).click();
    await expect(carla.getByText('Sem acesso', { exact: true })).toBeVisible();
    await page.goto('./#/painel');
    await page.getByRole('button', { name: /Clínica atual:/ }).click();
    await page.getByRole('menuitem', { name: 'Todas as clínicas' }).click();
    await expect(page.getByRole('heading', { name: 'Por clínica' })).toBeVisible();
    await expect(page.getByText(name, { exact: true })).toBeVisible();
    const october = page.waitForResponse(result => result.ok() && /\/dashboard\/clinics\?/.test(result.url())
        && new URL(result.url()).searchParams.get('month') === '10');
    await page.getByLabel('Mês', { exact: true }).selectOption('2026-10');
    const { data } = await (await october).json();
    const gross = data.reduce((sum, row) => sum + Math.round(Number(row.gross || 0) * 100), 0) / 100;
    expect(gross).toBeGreaterThan(0);
    const amount = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(gross);
    await expect(page.getByText(amount, { exact: true }).first()).toBeVisible();
    await evidence(page, 'uat_clinicas_painel');
    await page.goto('./#/convenios');
    await expect(page.getByRole('heading', { name: 'Por clínica' })).toBeVisible();
    await page.goto('./#/pacientes');
    await expect(page.getByRole('heading', { name: 'Escolha uma clínica' })).toBeVisible();
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Pacientes' })).toBeVisible();
    await expect(page.getByText('Nenhum paciente', { exact: false }).first()).toBeVisible();
});

test('a área técnica real mostra saúde, auditoria e sessões com menu independente', async ({ page, isMobile }) => {
    test.skip(isMobile || !process.env.E2E_ADMIN_PASSWORD, 'requer a conta técnica da stack descartável');
    test.setTimeout(75_000);
    await signIn(page, process.env.E2E_ADMIN_LOGIN ?? 'qa.fase7', '/administracao', process.env.E2E_ADMIN_PASSWORD);
    await expect(page.getByRole('heading', { name: 'Administração do sistema' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pacientes' })).toHaveCount(0);
    await expect(page.getByText('No ar', { exact: true })).toHaveCount(2);
    await page.getByLabel('Janela das métricas').selectOption('168');
    await expect(page.getByRole('heading', { name: 'Desempenho por rota' })).toBeVisible();
    await evidence(page, 'uat_admin_visao_geral');
    await page.getByRole('button', { name: 'Auditoria', exact: true }).click();
    await page.getByLabel('Buscar pessoa').fill('Ana');
    await page.getByRole('button', { name: /Ana.*ana/ }).first().click();
    await page.getByRole('button', { name: 'Aplicar filtros' }).click();
    await expect(page.getByRole('table')).toBeVisible();
    await page.getByRole('button', { name: 'Sessões', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Sessões abertas' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Encerrar sessões' }).first()).toBeVisible();
});
