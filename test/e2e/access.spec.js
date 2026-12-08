import { expect, test } from './fixtures.js';
import { signIn, useFakeApi } from './fake_api.js';

test.describe('acesso e perfis', () => {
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

    test('recepção não vê Painel, Mapa do dia nem Estoque e recebe tela de sem acesso', async ({ page, isMobile }) => {
        test.setTimeout(60_000);
        await useFakeApi(page);
        await signIn(page, 'carla');
        if (isMobile)
            await page.getByRole('button', { name: 'Mais' }).click();
        const nav = isMobile ? page.getByRole('dialog') : page.getByRole('navigation', { name: 'Navegação principal' }).first();
        await expect(nav.getByRole('link', { name: /Clínica/ })).toBeVisible();
        for (const name of ['Painel', 'Mapa do dia', 'Estoque'])
            await expect(nav.getByRole('link', { name })).toHaveCount(0);
        await page.goto('./#/painel');
        await expect(page.getByText('Esta área é do dentista responsável')).toBeVisible();
        await page.goto('./#/clinica/dentistas');
        await expect(page.getByText('Somente o dentista responsável pode cadastrar ou alterar')).toBeVisible({ timeout: 20_000 });
        await expect(page.getByRole('link', { name: 'Novo dentista' })).toHaveCount(0);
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
