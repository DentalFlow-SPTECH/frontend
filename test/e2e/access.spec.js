import { expect, test } from './fixtures.js';
import { signIn, useFakeApi } from './fake_api.js';

test.describe('acesso e perfis', () => {
    test('a senha aberta em Acessos volta para a lista e a lista volta para Clínica', async ({ page }) => {
        await useFakeApi(page);
        await signIn(page, 'ana', '/clinica');
        await page.getByRole('link', { name: /^Acessos da clínica/ }).click();
        await expect(page.getByRole('heading', { level: 1, name: 'Acessos da clínica' })).toBeFocused();
        await page.getByRole('link', { name: 'Trocar minha senha' }).click();
        const back = page.getByRole('link', { name: 'Acessos da clínica', exact: true });
        await expect(back).toBeVisible();
        const currentPassword = page.getByLabel('Senha atual', { exact: true });
        await currentPassword.fill('exemplo');
        await back.press('Enter');
        const dialog = page.getByRole('dialog', { name: 'Descartar alterações?' });
        await expect(dialog.getByRole('button', { name: 'Continuar editando' })).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(back).toBeFocused();
        await expect(currentPassword).toHaveValue('exemplo');
        await back.press('Enter');
        await dialog.getByRole('button', { name: 'Descartar e sair' }).click();
        await expect(page).toHaveURL(/#\/clinica\/usuarios$/);
        await page.getByRole('main').getByRole('link', { name: 'Clínica', exact: true }).click();
        await expect(page.getByRole('heading', { level: 1, name: 'Clínica', exact: true })).toBeFocused();
    });

    test('a lista de acessos volta para Hoje se a conta não puder abrir Clínica', async ({ page }) => {
        const db = await useFakeApi(page);
        db.users[0].permissions = [];
        await signIn(page, 'ana', '/clinica/usuarios');
        const main = page.getByRole('main');
        await expect(main.getByRole('link', { name: 'Clínica', exact: true })).toHaveCount(0);
        await main.getByRole('link', { name: 'Hoje', exact: true }).click();
        await expect(page).toHaveURL(/#\/hoje$/);
    });

    test('a conta troca a própria senha e mantém a sessão atual', async ({ page }) => {
        await useFakeApi(page);
        await signIn(page, 'carla', '/minha-conta/senha');
        await page.getByLabel('Senha atual', { exact: true }).fill('senha123');
        await page.getByLabel('Nova senha', { exact: true }).fill('senhaNova2026');
        await page.getByLabel('Confirmar nova senha', { exact: true }).fill('senhaNova2026');
        await page.getByRole('button', { name: 'Salvar nova senha' }).click();
        await expect(page.getByText('Senha alterada').first()).toBeVisible();
        await expect(page).toHaveURL(/#\/hoje/);
    });
    test('entrar valida campos, recusa senha errada sem janela do navegador e leva para Hoje', async ({ page }) => {
        test.setTimeout(60_000);
        await useFakeApi(page);
        page.on('dialog', dialog => { throw new Error(`diálogo inesperado: ${dialog.message()}`); });
        await page.goto('./#/hoje');
        await expect(page).toHaveURL(/#\/entrar\?volta=%2Fhoje/);
        await page.getByRole('button', { name: 'Entrar' }).click();
        await expect(page.getByText('Informe o seu usuário.')).toBeVisible();
        await expect(page.getByText('Informe a sua senha.')).toBeVisible();
        await page.getByLabel('Usuário').fill('ana');
        await page.getByLabel('Senha', { exact: true }).fill('errada');
        await page.getByRole('button', { name: 'Entrar' }).click();
        await expect(page.getByRole('alert')).toContainText('Usuário ou senha incorretos');
        await expect(page.getByLabel('Senha', { exact: true })).toHaveValue('');
        await page.getByLabel('Senha', { exact: true }).fill('senha123');
        await page.getByRole('button', { name: 'Mostrar senha' }).click();
        await expect(page.getByLabel('Senha', { exact: true })).toHaveAttribute('type', 'text');
        await page.getByRole('button', { name: 'Entrar' }).click();
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bom dia, Dra. Ana');
    });

    test('recepção só vê atendimento e a gestão fica protegida por endereço direto', async ({ page }) => {
        test.setTimeout(60_000);
        await useFakeApi(page);
        await signIn(page, 'carla');
        const nav = page.getByRole('navigation', { name: 'Navegação principal' });
        await expect(nav.getByRole('link', { name: 'Agenda' })).toBeVisible();
        await expect(nav.getByRole('link', { name: 'Pacientes' })).toBeVisible();
        await expect(nav.getByRole('button', { name: /^(Gestão|Mais)$/ })).toHaveCount(0);
        for (const name of ['Painel', 'Mapa do dia', 'Estoque', 'Clínica'])
            await expect(nav.getByRole('link', { name })).toHaveCount(0);
        for (const path of ['/painel', '/clinica', '/clinica/dentistas', '/clinica/procedimentos', '/clinica/usuarios']) {
            await page.goto(`./#${path}`);
            await expect(page.getByText('Sua conta não tem acesso a esta área')).toBeVisible();
        }
    });

    test('recepção com Estoque de leitura vê apenas essa área e seus dados', async ({ page }) => {
        const db = await useFakeApi(page);
        db.users.find(user => user.login === 'carla').permissions = ['INVENTORY_READ'];
        await signIn(page, 'carla', '/estoque');
        const nav = page.getByRole('navigation', { name: 'Navegação principal' });
        for (const name of ['Painel', 'Clínica', 'Mapa do dia', 'Agenda', 'Pacientes'])
            await expect(nav.getByRole('link', { name })).toHaveCount(0);
        await expect(page.getByRole('heading', { name: 'Estoque' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Novo material' })).toHaveCount(0);
        await page.getByRole('link', { name: /Luva de procedimento/ }).click();
        await expect(page.getByRole('heading', { name: 'Movimentações' })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Editar' })).toHaveCount(0);
        await expect(page.getByRole('button', { name: 'Registrar entrada' })).toHaveCount(0);
        await page.goto('./#/estoque/materiais/1/editar');
        await expect(page.getByText('Sua conta não tem acesso a esta área')).toBeVisible();
    });

    test('dentista delega criação com a leitura correspondente e pode restaurar o perfil', async ({ page }) => {
        await useFakeApi(page);
        const defaults = ['PATIENT_READ'];
        const options = [
            { id: 'PATIENT_READ', available: true, requires: [] },
            { id: 'INVENTORY_READ', available: true, requires: [] },
            { id: 'INVENTORY_CREATE', available: true, requires: ['INVENTORY_READ'] },
            { id: 'MAP_READ', available: false, requires: [] },
        ];
        const account = { id: 8, name: 'Carla Souza', accessLevel: 'RECEPCIONISTA', permissions: defaults, defaults, options };
        await page.route('**/dentalflow-api/v1/user/8/permissions', route => {
            const updated = route.request().method() === 'PUT' ? route.request().postDataJSON() : {};
            return route.fulfill({ json: { data: { ...account, ...updated } } });
        });
        await signIn(page, 'ana', '/clinica/usuarios');
        await page.getByRole('link', { name: 'Permissões de Carla Souza' }).click();
        await expect(page.getByRole('heading', { name: 'Permissões de Carla Souza' })).toBeVisible();
        await expect(page.getByRole('checkbox', { name: 'Ver · Mapa do dia', exact: true })).toBeDisabled();
        const create = page.getByRole('checkbox', { name: 'Criar · Estoque', exact: true });
        const read = page.getByRole('checkbox', { name: 'Ver · Estoque', exact: true });
        await create.check();
        await expect(read).toBeChecked();
        await read.uncheck();
        await expect(create).not.toBeChecked();
        await create.check();
        await page.getByRole('button', { name: 'Restaurar padrão de Recepção' }).click();
        await expect(read).not.toBeChecked();
        await create.check();
        const save = page.waitForRequest(request => request.method() === 'PUT' && request.url().endsWith('/user/8/permissions'));
        await page.getByRole('button', { name: 'Salvar permissões' }).click();
        expect((await save).postDataJSON().permissions.sort()).toEqual(['INVENTORY_CREATE', 'INVENTORY_READ', 'PATIENT_READ']);
        await expect(page.getByRole('heading', { name: 'Acessos da clínica' })).toBeVisible();
    });

    test('sair apaga a sessão, revoga a renovação na API e a página protegida volta a pedir login', async ({ page }) => {
        const db = await useFakeApi(page);
        await signIn(page, 'ana');
        await page.getByRole('button', { name: /Dra. Ana Lima.*menu da conta/ }).click();
        await page.getByRole('menuitem', { name: 'Sair' }).click();
        await expect(page).toHaveURL(/#\/entrar$/);
        await expect.poll(() => db.refreshUser).toBeNull();
        // Espera a navegação de saída terminar; trocar o endereço no mesmo instante interrompe o roteador.
        await expect(page.getByLabel('Usuário')).toBeVisible();
        await page.goto('./#/pacientes');
        await expect(page.getByLabel('Usuário')).toBeVisible({ timeout: 15_000 });
        await expect(page).toHaveURL(/#\/entrar/);
    });

    test('sair de um formulário usa confirmação no sistema e mantém o acesso ao cancelar', async ({ page }) => {
        const db = await useFakeApi(page);
        page.on('dialog', dialog => { throw new Error(`Diálogo nativo inesperado: ${dialog.type()}`); });
        await signIn(page, 'ana', '/clinica/usuarios/8/editar');
        const name = page.getByLabel('Nome da pessoa');
        await name.fill('Carla Souza Nunes');
        await page.getByRole('link', { name: 'Acessos da clínica' }).click();
        const confirmation = page.getByRole('dialog', { name: 'Descartar alterações?' });
        await expect(confirmation.getByRole('button', { name: 'Continuar editando' })).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(confirmation).toHaveCount(0);
        await expect(name).toHaveValue('Carla Souza Nunes');

        await page.getByRole('button', { name: /Dra. Ana Lima.*menu da conta/ }).click();
        await page.getByRole('menuitem', { name: 'Sair' }).click();
        await confirmation.getByRole('button', { name: 'Continuar editando' }).click();
        expect(db.refreshUser).not.toBeNull();
        await expect(name).toHaveValue('Carla Souza Nunes');

        await page.getByRole('link', { name: 'Acessos da clínica' }).click();
        await confirmation.getByRole('button', { name: 'Descartar e sair' }).click();
        await expect(page.getByRole('heading', { name: 'Acessos da clínica' })).toBeVisible();
        await expect(page.getByText('Carla Souza', { exact: true })).toBeVisible();
    });

    test('F5 mantém a sessão pelo cookie de renovação e o navegador não guarda senha nem token', async ({ page }) => {
        await useFakeApi(page);
        await signIn(page, 'ana', '/pacientes');
        const stored = await page.evaluate(() => JSON.stringify({ ...sessionStorage }) + JSON.stringify({ ...localStorage }));
        expect(stored).not.toContain('senha123');
        expect(stored).not.toContain('eyJ');
        const refresh = page.waitForRequest(request => request.url().endsWith('/auth/refresh'));
        await page.reload();
        await refresh;
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pacientes');
        await expect(page).toHaveURL(/#\/pacientes/);
    });

    test('muitas tentativas erradas mostram o aviso de bloqueio da API', async ({ page }) => {
        await useFakeApi(page);
        await page.route('**/dentalflow-api/v1/auth/login', route => route.fulfill({ status: 429, contentType: 'application/json', headers: { 'Retry-After': '900' },
            body: JSON.stringify({ code: 'AUTH004', status: 429, message: 'Muitas tentativas de entrada. Aguarde alguns minutos e tente de novo.' }) }));
        await page.goto('./#/entrar');
        await page.getByLabel('Usuário').fill('ana');
        await page.getByLabel('Senha', { exact: true }).fill('senha123');
        await page.getByRole('button', { name: 'Entrar' }).click();
        await expect(page.getByRole('alert')).toContainText('Muitas tentativas de entrada');
    });

    test('sessão recusada pela API no meio do uso volta para Entrar com aviso', async ({ page }) => {
        await useFakeApi(page);
        await signIn(page, 'ana');
        // Recusa todas as chamadas e abre uma tela que sempre consulta a API (pacientes ficam em cache após Hoje).
        await page.route('**/dentalflow-api/v1/**', route => route.fulfill({ status: 401, body: '' }));
        await page.goto('./#/clinica');
        await expect(page).toHaveURL(/#\/entrar/);
        await expect(page.getByText('Sua sessão terminou. Entre novamente para continuar.')).toBeVisible();
    });
});
