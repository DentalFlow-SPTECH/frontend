import { expect, test } from './fixtures.js';
import { signIn, useFakeApi } from './fake_api.js';

test('situações do estoque combinam valores da lista inteira e permitem limpar o resultado vazio', async ({ page }) => {
    const db = await useFakeApi(page);
    db.products.push(...Array.from({ length: 24 }, (_, index) => ({
        id: 40 + index, clinicId: 1, name: `Material ${index + 1}`, unit: 'CAIXA', unitCost: 18,
        currentStock: index === 20 ? 0 : 8, minimumStock: 3, lowStock: index === 20, active: true,
    })));
    await signIn(page, 'ana', '/estoque?pagina=2');
    const trigger = page.getByRole('button', { name: /^Filtrar Situação/ });
    await expect(page).toHaveURL(/pagina=2/);
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Filtrar situação' });
    await dialog.getByRole('checkbox', { name: 'Selecionar tudo', exact: true }).uncheck();
    await dialog.getByRole('checkbox', { name: 'Abaixo do mínimo', exact: true }).check();
    await dialog.getByRole('checkbox', { name: 'Em falta', exact: true }).check();
    await dialog.getByRole('button', { name: 'Aplicar' }).click();
    const items = page.locator('main a[href*="/estoque/materiais/"]:not([href$="/novo"])');
    await expect(items).toHaveCount(2);
    await expect(items).toContainText(['Máscara descartável', 'Material 21']);
    await expect(page).not.toHaveURL(/pagina=/);
    await expect(trigger).toHaveAccessibleName('Filtrar Situação (ativo)');

    await trigger.click();
    await dialog.getByRole('checkbox', { name: 'Abaixo do mínimo', exact: true }).uncheck();
    await dialog.getByRole('checkbox', { name: 'Em falta', exact: true }).uncheck();
    await dialog.getByRole('button', { name: 'Aplicar' }).click();
    await expect(page.getByText('Nada encontrado', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Limpar filtros de coluna' }).click();
    await expect(items).toHaveCount(20);
});

test('ordena o estoque pelo saldo numérico e guarda a seleção de cada aba durante a visita', async ({ page }) => {
    await useFakeApi(page);
    await signIn(page, 'ana', '/estoque');
    const stock = page.getByRole('button', { name: /^Filtrar Em estoque/ });
    await stock.click();
    const dialog = page.getByRole('dialog', { name: 'Filtrar em estoque' });
    await dialog.getByRole('button', { name: 'Menor primeiro' }).click();
    await dialog.getByRole('button', { name: 'Aplicar' }).click();
    const materials = page.locator('main a[href*="/estoque/materiais/"]:not([href$="/novo"])');
    await expect(materials).toContainText(['Máscara descartável', 'Luva de procedimento']);
    await page.getByRole('button', { name: 'Equipamentos', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Filtrar Custo por uso' })).toBeVisible();
    await page.getByRole('button', { name: 'Materiais', exact: true }).click();
    await expect(stock).toHaveAccessibleName('Filtrar Em estoque (ativo)');
    await expect(materials.first()).toContainText('Máscara descartável');
});

test('busca e aplica nomes de pacientes pela coluna e permite sair com Escape', async ({ page }) => {
    await useFakeApi(page);
    await signIn(page, 'carla', '/pacientes');
    const trigger = page.getByRole('button', { name: /^Filtrar Paciente/ });
    await trigger.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Filtrar paciente', exact: true });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('checkbox', { name: 'Selecionar tudo' }).uncheck();
    await dialog.getByRole('searchbox', { name: 'Buscar opções' }).fill('camila');
    await expect(dialog.getByRole('checkbox', { name: 'Ana Clara Mendes' })).toHaveCount(0);
    await dialog.getByRole('checkbox', { name: 'Selecionar resultados' }).check();
    await dialog.getByRole('button', { name: 'Aplicar' }).click();
    await expect(trigger).toBeFocused();
    await expect(page.getByRole('link', { name: /Camila Duarte/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Ana Clara Mendes/ })).toHaveCount(0);
    await expect(page).not.toHaveURL(/camila/i);
    await trigger.click();
    await dialog.getByRole('checkbox', { name: 'Camila Duarte' }).focus();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('a coluna de perfil nos Acessos mantém só os usuários selecionados', async ({ page }) => {
    await useFakeApi(page);
    await signIn(page, 'ana', '/clinica/usuarios');
    await page.getByRole('button', { name: 'Filtrar Perfil' }).click();
    const dialog = page.getByRole('dialog', { name: 'Filtrar perfil' });
    await dialog.getByRole('checkbox', { name: 'Dentista', exact: true }).uncheck();
    await dialog.getByRole('button', { name: 'Aplicar' }).click();
    const main = page.getByRole('main');
    await expect(main.getByText('Carla Souza', { exact: true })).toBeVisible();
    await expect(main.getByText('Dra. Ana Lima', { exact: true })).toHaveCount(0);
});

test('ordena procedimentos por preço e filtra dentistas pelo celular', async ({ page }) => {
    await useFakeApi(page);
    await signIn(page, 'ana', '/clinica/procedimentos');
    await page.getByRole('button', { name: 'Filtrar Preço' }).click();
    const price = page.getByRole('dialog', { name: 'Filtrar preço' });
    await price.getByRole('button', { name: 'Maior primeiro' }).click();
    await price.getByRole('button', { name: 'Aplicar' }).click();
    await expect(page.locator('main li').first()).toContainText('Tratamento de canal');

    await page.goto('./#/clinica/dentistas');
    await page.getByRole('button', { name: 'Filtrar Celular' }).click();
    const phone = page.getByRole('dialog', { name: 'Filtrar celular' });
    await phone.getByRole('checkbox', { name: 'Selecionar tudo' }).uncheck();
    await phone.getByRole('checkbox', { name: 'Sem informação' }).check();
    await phone.getByRole('button', { name: 'Aplicar' }).click();
    await expect(page.locator('main li')).toHaveCount(1);
    await expect(page.locator('main li')).toContainText('Dra. Júlia Costa');
});

test('filtra movimentações por tipo e mapas por situação sem alterar os totais do mês', async ({ page }) => {
    const db = await useFakeApi(page);
    db.movements[1].push({ id: 2, type: 'ENTRADA', quantity: 20, unitCostAtTime: 25.9, reason: 'Compra de outubro', occurredAt: '2026-10-15T10:00:00' });
    db.dailyMaps.push(
        { id: 31, date: '2026-10-15', status: 'FECHADO', generalGross: 150, finalBalance: 140, patientCount: 1 },
        { id: 32, date: '2026-10-17', status: 'ABERTO', generalGross: 250, finalBalance: 240, patientCount: 2 },
    );
    await signIn(page, 'ana', '/estoque/materiais/1');
    await page.getByRole('button', { name: 'Filtrar Movimentação' }).click();
    const history = page.getByRole('dialog', { name: 'Filtrar movimentação' });
    await history.getByRole('checkbox', { name: 'Entrada', exact: true }).uncheck();
    await history.getByRole('button', { name: 'Aplicar' }).click();
    await expect(page.getByText('Estoque inicial')).toBeVisible();
    await expect(page.getByText('Compra de outubro')).toHaveCount(0);

    await page.goto('./#/mapa?mes=2026-10');
    await page.getByRole('button', { name: 'Filtrar Situação' }).click();
    const map = page.getByRole('dialog', { name: 'Filtrar situação' });
    await map.getByRole('checkbox', { name: 'Aberto', exact: true }).uncheck();
    await map.getByRole('button', { name: 'Aplicar' }).click();
    await expect(page.getByRole('link', { name: /15 de outubro.*Fechado/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /17 de outubro.*Aberto/ })).toHaveCount(0);
    await expect(page.getByText(/R\$\s*400,00/)).toBeVisible();
});
