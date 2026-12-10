import { expect, test } from './fixtures.js';
import { signIn, useFakeApi } from './fake_api.js';

async function openSettings(page) {
    await page.getByRole('button', { name: /menu da conta/ }).click();
    await page.getByRole('menuitem', { name: 'Configurações' }).click();
    await expect(page.getByRole('heading', { name: 'Configurações da conta' })).toBeVisible();
}

test('Configurações volta para a tela de origem com os parâmetros mesmo após cancelar a senha', async ({ page }) => {
    await useFakeApi(page);
    await signIn(page, 'carla', '/agenda?ver=dia&data=2026-10-29');
    await openSettings(page);
    await page.getByRole('link', { name: /Trocar senha/ }).click();
    await expect(page.getByRole('link', { name: 'Configurações', exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Cancelar', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Configurações da conta' })).toBeVisible();
    await page.getByRole('link', { name: 'Voltar', exact: true }).press('Enter');
    await expect(page).toHaveURL(/#\/agenda\?ver=dia&data=2026-10-29$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Agenda' })).toBeFocused();
});

test('a senha aberta por endereço direto volta para Configurações e dali para Hoje', async ({ page }) => {
    await useFakeApi(page);
    await signIn(page, 'carla', '/minha-conta/senha');
    await page.getByRole('link', { name: 'Configurações', exact: true }).click();
    await page.getByRole('link', { name: 'Voltar', exact: true }).click();
    await expect(page).toHaveURL(/#\/hoje$/);
});

test('Configurações aberta sem origem pela conta técnica volta para Administração', async ({ page }) => {
    const db = await useFakeApi(page);
    db.users.push({ id: 9, clinicId: null, dentistId: null, login: 'suporte', name: 'Suporte',
        password: 'senha123', accessLevel: 'ADMIN', active: true, permissions: [] });
    await signIn(page, 'suporte', '/minha-conta/configuracoes');
    await page.getByRole('link', { name: 'Voltar', exact: true }).click();
    await expect(page).toHaveURL(/#\/administracao$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Administração do sistema' })).toBeVisible();
});

test('Início fica fixo e os grupos funcionam com e sem os rótulos no menu lateral', async ({ page, isMobile }) => {
    test.skip(isMobile, 'o celular usa as abas');
    await useFakeApi(page);
    await signIn(page);
    const nav = page.getByRole('navigation', { name: 'Navegação principal' });
    const home = nav.getByRole('link', { name: 'Início' });
    const treatment = nav.getByRole('button', { name: 'Atendimento' });
    const management = nav.getByRole('button', { name: 'Gestão' });
    await expect(home).toHaveAttribute('aria-current', 'page');
    await treatment.press('Enter');
    await expect(treatment).toHaveAttribute('aria-expanded', 'false');
    await expect(nav.getByRole('link', { name: 'Agenda', exact: true })).toBeHidden();
    await expect(nav.getByRole('link', { name: 'Minha agenda', exact: true })).toBeHidden();
    await expect(nav.getByRole('link', { name: 'Painel' })).toBeVisible();
    await page.getByRole('button', { name: 'Recolher menu lateral' }).click();
    await expect(home.locator('span')).toBeHidden();
    await management.press('Space');
    await expect(nav.getByRole('link', { name: 'Painel' })).toBeHidden();
    await treatment.press('Enter');
    await nav.getByRole('link', { name: 'Agenda', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Agenda' })).toBeVisible();
    await expect(home).toBeVisible();
    await page.getByRole('button', { name: 'Expandir menu lateral' }).click();
    await expect(home.locator('span')).toBeVisible();
});

test('as preferências mudam a leitura, sobrevivem ao recarregamento e podem ser restauradas', async ({ page }) => {
    const db = await useFakeApi(page);
    await page.route('https://vlibras.gov.br/app/vlibras-plugin.js', route => route.fulfill({
        contentType: 'application/javascript',
        body: 'document.body.dataset.vlibras = "carregado";',
    }));
    await signIn(page, 'carla');
    await openSettings(page);
    await page.getByRole('radio', { name: 'Escuro', exact: true }).check();
    await expect.poll(() => db.preferences.get(8)?.theme).toBe('DARK');
    await page.getByRole('radio', { name: 'Alto contraste' }).check();
    await expect.poll(() => db.preferences.get(8)?.theme).toBe('CONTRAST');
    await page.getByRole('button', { name: 'Aumentar o texto' }).press('Enter');
    await expect(page.getByLabel('Tamanho atual do texto')).toHaveText('125%');
    await expect(page.locator('html')).toHaveCSS('font-size', '20px');
    const libras = page.getByRole('switch', { name: 'VLibras' });
    await libras.click();
    await expect.poll(() => db.preferences.get(8)).toEqual({ textScale: 125, theme: 'CONTRAST', vlibrasEnabled: true });
    await page.reload();
    await expect(libras).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('radio', { name: 'Alto contraste' })).toBeChecked();
    await expect(page.locator('iframe')).toHaveCount(0);
    await page.getByRole('button', { name: 'VLibras', exact: true }).click();
    const iframe = page.getByTitle('Orientações com tradução em Libras');
    await expect(iframe).toHaveAttribute('sandbox', 'allow-scripts');
    const frame = iframe.contentFrame();
    await expect(frame.getByText(/Na seção Segurança/)).toBeVisible();
    await expect(frame.locator('body')).toHaveAttribute('data-vlibras', 'carregado');
    await expect(frame.getByText('Ana Clara', { exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Fechar VLibras' }).click();
    await page.getByRole('button', { name: 'Restaurar padrão' }).click();
    await expect.poll(() => db.preferences.get(8)).toEqual({ textScale: 100, theme: 'LIGHT', vlibrasEnabled: false });
    await expect(page.getByRole('button', { name: 'VLibras', exact: true })).toHaveCount(0);
    await page.getByRole('link', { name: /Trocar senha/ }).click();
    await expect(page.getByRole('heading', { name: 'Trocar minha senha' })).toBeVisible();
    await page.getByRole('link', { name: 'Configurações', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Configurações da conta' })).toBeVisible();
});

test('uma falha ao salvar desfaz a mudança e permite tentar de novo', async ({ page }) => {
    const db = await useFakeApi(page);
    let failNextSave = true;
    await page.route('**/auth/preferences', async route => {
        if (failNextSave && route.request().method() === 'PUT') {
            failNextSave = false;
            await route.fulfill({ status: 500, json: { message: 'Falha da API' } });
        }
        else {
            await route.fallback();
        }
    });
    await signIn(page, 'ana', '/minha-conta/configuracoes');
    await page.getByRole('radio', { name: 'Escuro', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('Não foi possível salvar as preferências');
    await expect(page.getByRole('radio', { name: 'Claro', exact: true })).toBeChecked();
    await page.getByRole('radio', { name: 'Escuro', exact: true }).check();
    await expect.poll(() => db.preferences.get(7)?.theme).toBe('DARK');
});

test('as configurações cabem em 320 pixels com texto a 150%, o maior tamanho', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 780 });
    const db = await useFakeApi(page);
    db.preferences.set(7, { textScale: 150, theme: 'CONTRAST', vlibrasEnabled: true });
    await signIn(page, 'ana', '/minha-conta/configuracoes');
    await expect(page.getByLabel('Tamanho atual do texto')).toHaveText('150%');
    await expect(page.getByRole('button', { name: 'Aumentar o texto' })).toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByText(/use o zoom do navegador/)).toBeVisible();
    await expect(page.getByRole('link', { name: /Trocar senha/ })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.getByRole('link', { name: /Trocar senha/ }).focus();
    await expect(page.getByRole('link', { name: /Trocar senha/ })).toBeInViewport();
});
