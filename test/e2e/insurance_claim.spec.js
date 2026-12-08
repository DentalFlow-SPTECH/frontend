import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures.js';
import { signIn, useFakeApi as installFakeApi } from './fake_api.js';
import { permissions } from '../../src/feature/auth/model/permissions.js';

const item = {
    claim: { id: 21, status: 'GLOSA_ABERTA', version: 2, denied: 150, recovered: 0, denialReason: 'Comprovante faltante',
        details: { procedure: 'Coroa provisória', operator: 'Convênio B', amount: 400, guide: 'TESTE-11', deadline: '2026-12-20' } },
    visit: { date: '2026-10-27', dentistName: 'Dra. Ana Lima' },
};
const pending = {
    claim: { id: 22, status: 'AGUARDANDO_COMPROVANTES', denied: 0, recovered: 0,
        details: { procedure: 'Restauração em resina', operator: 'Convênio A', amount: 280, missingDocuments: 'Foto clínica' } },
    visit: { date: '2026-10-29', dentistName: 'Dra. Ana Lima' },
};

async function claimsFixture(page, login, capabilities) {
    const db = await installFakeApi(page);
    db.users.find(user => user.login === login).permissions = capabilities;
    await page.route(url => url.pathname.startsWith('/dentalflow-api/v1/insurance-claims'), route => {
        const url = new URL(route.request().url());
        let data = [item, pending];
        if (url.pathname.endsWith('/summary')) {
            data = { totals: { documents: { count: 1, amount: 280 }, openDenials: { count: 1, amount: 150 },
                confirmedLoss: { count: 0, amount: 0 }, documentsWithoutAmount: 0 }, priorities: [item, pending] };
        }
        if (url.pathname.endsWith('/21'))
            data = { item, history: [{ action: 'REGISTRAR_GLOSA', date: '2026-12-02', recordedAt: '2026-12-02T09:00:00', actor: 'Dra. Ana Lima', amount: 150, note: 'Comprovante faltante' }] };
        return route.fulfill({ json: { data } });
    });
}

test('Painel apresenta cobrança e glosa em colunas e leva à fila do mesmo mês e dentista', async ({ page }) => {
    await claimsFixture(page, 'ana', Object.values(permissions));
    await signIn(page, 'ana', '/painel?mes=2026-10&dentista=3');
    const card = page.getByRole('heading', { name: 'Cobranças de convênio' }).locator('../..');
    await expect(card.getByText('Glosas em aberto')).toBeVisible();
    const procedure = card.getByRole('row', { name: /Coroa provisória/ });
    await expect(procedure).toContainText(/R\$\s*400,00/);
    await expect(procedure).toContainText(/R\$\s*150,00/);
    expect((await new AxeBuilder({ page }).include('section:has(#resumo-convenios)').analyze()).violations.map(item => item.id)).toEqual([]);
    await card.getByRole('link', { name: 'Revisar cobranças' }).click();
    await expect(page).toHaveURL(/convenios\?mes=2026-10&dentista=3/);
    await page.getByRole('button', { name: 'Filtrar Convênio' }).click();
    const filter = page.getByRole('dialog', { name: 'Filtrar convênio' });
    await filter.getByRole('checkbox', { name: 'Convênio A', exact: true }).uncheck();
    await filter.getByRole('button', { name: 'Aplicar' }).click();
    await expect(page.getByRole('link', { name: /Restauração em resina/ })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Coroa provisória/ })).toBeVisible();
    await page.setViewportSize({ width: 320, height: 760 });
    await page.evaluate(() => document.documentElement.style.setProperty('--account-text-scale', '200%'));
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('recepção com consulta delegada abre cobranças sem controles de alteração', async ({ page }) => {
    await claimsFixture(page, 'carla', [permissions.claimRead]);
    await signIn(page, 'carla', '/convenios?mes=2026-10');
    await expect(page.getByRole('link', { name: 'Nova cobrança' })).toHaveCount(0);
    await page.getByRole('link', { name: /Coroa provisória/ }).click();
    await expect(page.getByRole('heading', { name: 'Histórico da cobrança' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Editar cobrança' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Registrar recurso' })).toHaveCount(0);
    await page.goto('./#/convenios/21/editar');
    await expect(page.getByText('Sua conta não tem acesso a esta área')).toBeVisible();
});
