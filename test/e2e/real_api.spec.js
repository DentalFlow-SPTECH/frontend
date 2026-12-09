import { expect, test } from './fixtures.js';

// Integração contra a API real (backend em localhost:8080 com os dados de test/seed/seed_api.mjs).
// Rode com E2E_REAL_API=1; sem isso os testes são ignorados. Cria registros novos a cada execução.
test.skip(!process.env.E2E_REAL_API, 'defina E2E_REAL_API=1 com o backend local no ar');
test.describe.configure({ mode: 'serial' });

async function signIn(page, login) {
    await page.goto('./#/entrar');
    await page.getByLabel('Usuário').fill(login);
    await page.getByLabel('Senha', { exact: true }).fill(process.env.E2E_PASSWORD ?? 'senha123');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page).toHaveURL(/#\/hoje/, { timeout: 20000 });
}

test('recepção agenda e dá baixa, e a dentista fecha o mapa com o atendimento', async ({ page, isMobile }) => {
    test.skip(isMobile, 'um fluxo completo basta para a integração');
    test.setTimeout(90_000);
    const stamp = Date.now().toString().slice(-8);
    await signIn(page, 'carla');
    await page.goto('./#/pacientes/novo');
    await page.getByLabel('Nome completo').fill(`Teste Integração ${stamp}`);
    await page.getByLabel('CPF').fill(`900${stamp}`);
    await page.getByLabel('CEP', { exact: true }).fill('01234567');
    await page.getByLabel('Bairro').fill('Centro');
    await page.getByLabel('Rua', { exact: true }).fill('Rua do Teste');
    await page.getByLabel('Número').fill('1');
    await page.getByRole('button', { name: 'Salvar paciente' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Teste Integração ${stamp}`);
    await page.getByRole('link', { name: 'Agendar consulta' }).click();
    await page.getByRole('group', { name: 'Dentista' }).getByRole('button', { name: 'Dra. Ana', exact: true }).click();
    await page.getByRole('combobox', { name: 'Procedimento' }).click();
    await page.getByRole('option').first().click();
    const testDate = new Date(Date.UTC(2030, 0, 1 + Math.floor(Date.now() / 1000) % 10000)).toISOString().slice(0, 10);
    await page.getByLabel('Data', { exact: true }).fill(testDate);
    await page.getByLabel('Horário').fill('07:05');
    await page.getByRole('button', { name: 'Agendar consulta' }).click();
    const panel = page.getByRole('dialog');
    await expect(panel.getByRole('heading', { name: `Teste Integração ${stamp}` })).toBeVisible();
    await panel.getByRole('button', { name: 'Confirmar' }).click();
    await expect(page.getByText(/confirmada/).first()).toBeVisible();
    await panel.getByRole('button', { name: 'Iniciar atendimento' }).click();
    await panel.getByRole('button', { name: 'Concluir atendimento' }).click();
    await expect(panel.getByText('Atendimento concluído', { exact: true })).toBeVisible();
    const response = await page.evaluate(async password => {
        const headers = { 'X-Requested-With': 'XMLHttpRequest', 'Content-Type': 'application/json' };
        const login = await (await fetch('/dentalflow-api/v1/auth/login', { method: 'POST', headers, body: JSON.stringify({ login: 'carla', password }) })).json();
        return (await fetch('/dentalflow-api/v1/dashboard/overview?year=2026&month=10', { headers: { ...headers, Authorization: `Bearer ${login.data.accessToken}` } })).status;
    }, process.env.E2E_PASSWORD ?? 'senha123');
    expect(response).toBe(403);

    await page.goto('./#/hoje');
    await page.getByRole('button', { name: /menu da conta/ }).click();
    await page.getByRole('menuitem', { name: 'Sair' }).click();
    await signIn(page, 'ana');
    await page.goto('./#/mapa/novo?data=' + testDate);
    await expect(page.getByLabel('Paciente', { exact: true })).toHaveValue('Teste Integração ' + stamp);
    await page.getByRole('button', { name: 'Marcar todos como conferidos' }).click();
    await page.getByRole('button', { name: 'Salvar mapa' }).click();
    await page.getByRole('button', { name: 'Fechar mapa' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Fechar mapa' }).click();
    await expect(page.getByText('Mapa fechado e conferido').first()).toBeVisible();
});

test('dentista vê o painel e o mapa do dia vindos da API', async ({ page, isMobile }) => {
    test.skip(isMobile, 'um fluxo completo basta para a integração');
    await signIn(page, 'ana');
    const response = page.waitForResponse(result => result.ok() && /\/dashboard\/overview\?/.test(result.url())
        && new URL(result.url()).searchParams.get('month') === '10');
    await page.goto('./#/painel?mes=2026-10');
    const { data } = await (await response).json();
    expect(data.current.workedDays).toBeGreaterThan(0);
    const amount = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(data.current.realResult);
    await expect(page.getByRole('heading', { name: 'Painel de outubro' })).toBeVisible();
    const indicators = page.getByLabel('Indicadores de outubro');
    await expect(indicators.getByText('Resultado real', { exact: true })).toBeVisible();
    await expect(indicators.getByText(amount, { exact: true })).toBeVisible();
    await page.goto('./#/mapa');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mapa do dia');
    await page.goto('./#/estoque');
    await expect(page.getByRole('link', { name: /Luva de procedimento/ })).toBeVisible();
});

test('a conta salva e recupera as preferências no sistema com MySQL', async ({ page, isMobile }) => {
    test.skip(isMobile, 'um fluxo completo basta para a integração');
    await signIn(page, 'ana');
    await page.getByRole('button', { name: /menu da conta/ }).click();
    await page.getByRole('menuitem', { name: 'Configurações' }).click();
    await page.getByRole('radio', { name: 'Alto contraste' }).check();
    await expect(page.getByText('Preferências salvas.', { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('radio', { name: 'Alto contraste' })).toBeChecked();
    await page.getByRole('button', { name: 'Restaurar padrão' }).click();
    await expect(page.getByText('Preferências salvas.', { exact: true })).toBeVisible();
});

test('dentista acompanha uma glosa parcial desde os comprovantes até o saldo encerrado', async ({ page, isMobile }) => {
    test.skip(isMobile, 'um fluxo com MySQL basta para a integração');
    test.setTimeout(90_000);
    // Cada execução cria um atendimento próprio em mapa fechado, pois a carga pode já ter cobrado os atendimentos dela.
    const session = await page.request.post('/dentalflow-api/v1/auth/login', {
        data: { login: 'ana', password: process.env.E2E_PASSWORD ?? 'senha123' },
    });
    expect(session.ok()).toBeTruthy();
    const { data: auth } = await session.json();
    const headers = { Authorization: `Bearer ${auth.accessToken}` };
    async function call(method, path, data) {
        const response = await page.request.fetch(`/dentalflow-api/v1${path}`, { method, headers, data });
        expect(response.ok(), `${method} ${path} retornou ${response.status()}`).toBeTruthy();
        return (await response.json()).data;
    }
    const month = '2026-07';
    const [patients, procedures, maps] = await Promise.all([
        call('GET', `/patient?clinicId=${auth.user.clinicId}`),
        call('GET', `/procedure?clinicId=${auth.user.clinicId}`),
        call('GET', `/daily-map?start=${month}-01&end=${month}-31`),
    ]);
    const dates = new Set(maps.map(map => map.date));
    const date = Array.from({ length: 31 }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`).find(day => !dates.has(day));
    expect(date).toBeTruthy();
    const map = await call('POST', '/daily-map', { date, visits: [{ patientId: patients[0].id, patientName: patients[0].name,
        procedureId: procedures[0].id, lineNumber: 1, entryTime: '09:00', exitTime: '09:30',
        paymentCode: 'CONVENIO', type: 'CLINICO', value: 400, checked: true }] });
    await call('PATCH', `/daily-map/${map.id}/close`);
    await signIn(page, 'ana');
    await page.goto(`./#/convenios/novo?mes=${month}&mapa=${map.id}`);
    const combobox = page.getByRole('combobox', { name: 'Atendimento de convênio' });
    await expect(combobox).toBeEnabled();
    await combobox.click();
    await expect(page.getByRole('option').first()).toBeVisible();
    await page.getByRole('option').first().click();
    const procedureField = page.getByLabel('Procedimento realizado');
    if (await procedureField.isVisible())
        await procedureField.fill('Procedimento demo');
    await page.getByLabel('Convênio', { exact: true }).fill('Convênio de teste integrado');
    await page.getByLabel('Número da guia').fill('Guia-' + Date.now());
    await page.getByLabel('Valor da cobrança').fill('400,00');
    await page.getByLabel('Comprovantes pendentes').fill('Radiografia');
    await page.getByRole('button', { name: 'Registrar cobrança', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Histórico da cobrança' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Registrar envio', exact: true })).toHaveCount(0);
    await page.getByRole('link', { name: 'Editar cobrança' }).click();
    await page.getByLabel('Comprovantes pendentes').clear();
    await page.getByRole('button', { name: 'Salvar alterações' }).click();

    await page.getByRole('button', { name: 'Registrar envio', exact: true }).click();
    await page.getByRole('dialog', { name: 'Registrar envio' }).getByRole('button', { name: 'Salvar no histórico' }).click();
    await page.getByRole('button', { name: 'Registrar glosa', exact: true }).click();
    const denial = page.getByRole('dialog', { name: 'Registrar glosa' });
    await denial.getByLabel('Valor glosado').fill('150,00');
    await denial.getByLabel('Motivo da glosa').fill('Documento solicitado pela operadora.');
    await denial.getByRole('button', { name: 'Salvar no histórico' }).click();
    await expect(page.getByText('Glosa parcial', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Registrar recurso', exact: true }).click();
    const appeal = page.getByRole('dialog', { name: 'Registrar recurso' });
    await appeal.getByRole('button', { name: 'Salvar no histórico' }).click();
    await expect(appeal).toBeHidden();
    await expect(page.getByText('Em recurso', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Registrar recuperação', exact: true }).click();
    const recovery = page.getByRole('dialog', { name: 'Registrar recuperação' });
    await recovery.getByLabel('Valor recuperado').fill('70,00');
    await recovery.getByRole('button', { name: 'Salvar no histórico' }).click();
    await expect(recovery).toBeHidden();
    await page.getByRole('button', { name: 'Encerrar com perda', exact: true }).click();
    const closed = page.getByRole('dialog', { name: 'Encerrar com perda' });
    await expect(closed).toContainText(/R\$\s*80,00/);
    await closed.getByLabel('Motivo do encerramento').fill('Saldo recusado no retorno final.');
    await closed.getByRole('button', { name: 'Confirmar encerramento' }).click();
    await expect(page.getByText('Perda confirmada', { exact: true }).first()).toBeVisible();
    await page.reload();
    await expect(page.getByText('Saldo recusado no retorno final.')).toBeVisible();
    await page.goto(`./#/painel?mes=${month}`);
    const loss = page.getByText('Perda confirmada', { exact: true }).locator('..');
    await expect(loss.getByText(/R\$\s*[\d.]*[1-9][\d.]*,\d\d/)).toBeVisible();
});
