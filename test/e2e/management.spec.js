import { expect, test } from './fixtures.js';
import { signIn, useFakeApi } from './fake_api.js';

test.describe('painel, estoque e mapa do dia', () => {
    test('painel responde em frase e mostra o mapa de calor da agenda do mês', async ({ page }) => {
        await useFakeApi(page);
        await signIn(page, 'ana', '/painel');
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Painel');
        await expect(page.getByRole('heading', { name: /Até agora, em outubro, a clínica atendeu 9 pacientes\. .*R\$\s*455/ })).toBeVisible();
        const numbers = page.getByLabel('Números de outubro');
        await expect(numbers).toContainText('3 pacientes novos e 6 que já eram da clínica.');
        await expect(numbers).toContainText('5 faltaram sem avisar e 2 desmarcaram.');
        await expect(page.getByRole('heading', { name: 'Todos os atendimentos de outubro foram de manhã' })).toBeVisible();
        await expect(page.getByRole('table', { name: /Atendimentos concluídos por dia da semana/ }).getByRole('row', { name: /Quarta/ })).toContainText('2');
        await page.getByRole('button', { name: 'Mês anterior' }).click();
        await expect(page.getByRole('heading', { name: /Em setembro a clínica atendeu 9 pacientes, 1 a menos que em agosto/ })).toBeVisible();
        await expect(page.getByLabel('Números de setembro')).toContainText('1 a menos que agosto');
    });

    test('financeiro mostra o extrato, a tabela dos últimos meses e o valor sem material por dentista', async ({ page }) => {
        await useFakeApi(page);
        await signIn(page, 'ana', '/financeiro');
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Financeiro');
        await expect(page.getByRole('heading', { name: /Até agora, em outubro, entraram R\$\s*1\.450 e sobraram R\$\s*1\.200 para a clínica/ })).toBeVisible();
        await expect(page.getByText(/No ritmo atual, outubro deve fechar perto de R\$\s*2\.417/)).toBeVisible();
        const statement = page.locator('section:has(#para-onde)');
        await expect(statement).toContainText(/Despesas e vales.*R\$\s*120,00.*Material usado.*R\$\s*100,00.*Taxas do cartão.*R\$\s*30,00.*Sobrou.*R\$\s*1\.200,00/);
        await expect(page.getByRole('heading', { name: 'No ritmo atual, outubro deve fechar 58% acima da média dos últimos 2 meses' })).toBeVisible();
        await page.getByRole('button', { name: 'Ver como tabela' }).click();
        const table = page.getByRole('table', { name: /Últimos 3 meses/ });
        await expect(table.getByRole('row', { name: /outubro de 2026/ })).toContainText('R$ 1.200,00');
        await page.getByRole('button', { name: 'Mês anterior' }).click();
        await expect(page.getByText('Sobrou 23% menos que em agosto (R$ 1.300)')).toBeVisible();
        await page.getByRole('button', { name: 'Dra. Ana', exact: true }).click();
        await expect(page.locator('section:has(#para-onde)')).toContainText(/Sobrou antes do material.*R\$\s*1\.120,00/);
    });

    test('Início junta o que resolver e abre a lista de quem chamar de volta', async ({ page, isMobile }) => {
        await useFakeApi(page);
        await signIn(page, 'ana', '/hoje');
        const todo = page.getByRole('region', { name: /Para resolver/ });
        await expect(todo).toContainText('4 itens');
        if (isMobile)
            await todo.getByRole('button', { name: /^Para resolver/ }).click();
        await todo.getByRole('button', { name: '1 paciente para chamar de volta' }).click();
        const sheet = page.getByRole('dialog', { name: 'Pacientes para chamar de volta' });
        await expect(sheet.getByRole('link', { name: 'WhatsApp de Camila Duarte' })).toHaveAttribute('href', /wa\.me/);
        await sheet.getByRole('button', { name: 'Fechar' }).click();
        await todo.getByRole('link', { name: /consulta passada sem baixa/ }).click();
        await expect(page).toHaveURL(/#\/agenda\?ver=dia&data=2026-10-28/);
    });

    test('estoque avisa reposição, impede saída maior que o saldo e registra entrada', async ({ page }) => {
        const db = await useFakeApi(page);
        await signIn(page, 'ana', '/estoque');
        await expect(page.getByText('1 material precisa de reposição')).toBeVisible();
        await page.getByRole('link', { name: /Máscara descartável/ }).click();
        await page.getByRole('button', { name: 'Registrar saída' }).click();
        const panel = page.getByRole('dialog');
        await panel.getByLabel(/Quantidade/).fill('5');
        await panel.getByRole('button', { name: 'Registrar saída' }).click();
        await expect(panel.getByText('Há somente 2 em estoque.')).toBeVisible();
        await panel.getByRole('group', { name: 'Tipo de movimentação' }).getByRole('button', { name: 'Entrada' }).click();
        await panel.getByLabel(/Quantidade/).fill('10');
        await panel.getByLabel('Motivo (opcional)').fill('Compra do fornecedor');
        await panel.getByRole('button', { name: 'Registrar entrada' }).click();
        await expect(page.getByText('Entrada registrada').first()).toBeVisible();
        await expect(page.getByText('Entrada de 10 caixa')).toBeVisible();
        expect(db.products.find(item => item.id === 2).currentStock).toBe(12);
    });

    test('mapa do dia traz as consultas, salva, e só fecha depois de conferido', async ({ page }) => {
        const db = await useFakeApi(page);
        await signIn(page, 'ana', '/mapa/novo?data=2026-10-28');
        await expect(page.getByText(/Trouxemos 3 consultas da sua agenda/)).toBeVisible();
        await expect(page.getByLabel('Paciente', { exact: true }).first()).toHaveValue('Maria Oliveira');
        await page.getByRole('button', { name: 'Adicionar despesa' }).click();
        await page.getByLabel('Descrição').last().fill('Material de limpeza');
        await page.getByLabel('Valor').last().fill('20');
        await page.getByRole('button', { name: 'Salvar mapa' }).click();
        await expect(page.getByText('Mapa do dia salvo').first()).toBeVisible();
        const saved = db.dailyMaps.at(-1);
        expect(saved.visits.map(visit => visit.patientName)).toEqual(['Maria Oliveira', 'Ana Clara Mendes', 'Gabriel Souza']);
        expect(saved.expenses).toEqual([{ description: 'Material de limpeza', value: 20 }]);
        await expect(page.getByRole('button', { name: 'Fechar mapa' })).toBeDisabled();
        await page.getByRole('link', { name: 'Editar' }).click();
        await page.getByRole('button', { name: 'Marcar todos como conferidos' }).click();
        await page.getByRole('button', { name: 'Salvar mapa' }).click();
        await page.getByRole('button', { name: 'Fechar mapa' }).click();
        await page.getByRole('dialog').getByRole('button', { name: 'Fechar mapa' }).click();
        await expect(page.getByText('Mapa fechado e conferido').first()).toBeVisible();
        expect(db.dailyMaps.at(-1).status).toBe('FECHADO');
        await expect(page.getByRole('link', { name: 'Editar' })).toHaveCount(0);
    });
});
