import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures.js';
// O nome importado não começa com "use": aqui não há componente React, só a API simulada de cada aba.
import { signIn, useFakeApi as installFakeApi } from './fake_api.js';
import { systemHandler, systemState } from './fake_system.js';

const admin = { id: 9, clinicId: null, dentistId: null, login: 'suporte', name: 'Suporte', password: 'senha123', accessLevel: 'ADMIN', active: true, permissions: [] };

// Cada pessoa em sua própria aba, com o mesmo estado de pedidos no servidor simulado.
async function openAs(page, state, login) {
    const db = await installFakeApi(page);
    db.users.push(admin);
    const system = systemHandler(db, state);
    const sent = [];
    db.extra = request => {
        if (request.path === '/support/tickets' && request.method === 'POST')
            sent.push(request.body);
        if (request.path.startsWith('/system/overview'))
            return { status: 200, body: { data: { version: 'teste', checkedAt: '2026-10-28T10:00', databaseUp: true, databaseBytes: 1, backupFreeBytes: 1,
                total: null, routes: [], trend: [], errors: [] } } };
        return system(request);
    };
    await signIn(page, login, login === 'suporte' ? '/administracao' : '/hoje');
    return sent;
}

async function axe(page) {
    const violations = (await new AxeBuilder({ page }).analyze()).violations;
    expect(violations.map(item => `${item.id}: ${item.nodes.length}`)).toEqual([]);
}

test('a clínica pede ajuda sem dados de pacientes, a equipe responde e a clínica vê a resposta no Início', async ({ page }) => {
    const state = systemState();
    const sent = await openAs(page, state, 'ana');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await page.getByRole('button', { name: /menu da conta/ }).first().click();
    await page.getByRole('menuitem', { name: 'Preciso de ajuda' }).click();
    const panel = page.getByRole('dialog', { name: 'Preciso de ajuda' });
    await expect(panel.getByText('Não escreva nome, CPF ou dados de saúde de pacientes.')).toBeVisible();
    await expect(panel.getByText('Você ainda não abriu pedidos.')).toBeVisible();
    await axe(page);

    const text = panel.getByLabel('O que aconteceu?');
    await text.fill('A paciente 123.456.789-09 não aparece na agenda.');
    await panel.getByRole('button', { name: 'Enviar pedido' }).click();
    await expect(panel.getByText('Tire o CPF do texto. O pedido não pode ter dados de pacientes.')).toBeVisible();
    expect(sent).toEqual([]);

    await text.fill('Não consigo fechar o mapa do dia. Apareceu um erro.');
    await panel.getByRole('button', { name: 'Enviar pedido' }).click();
    await expect(page.getByText('Pedido enviado', { exact: true }).first()).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'Não consigo fechar o mapa do dia' })).toBeVisible();
    await expect(panel.getByText('Aberto', { exact: true })).toBeVisible();
    expect(sent).toHaveLength(1);
    expect(sent[0].screen).toBe('Início');
    expect(sent[0].browser).toMatch(/^(Edge|Chrome) \d+/);
    expect(JSON.stringify(sent[0])).not.toMatch(/userAgent|Mozilla/);
    await panel.getByRole('button', { name: 'Fechar' }).click();

    // A equipe responde pela Administração.
    const team = await page.context().newPage();
    await openAs(team, state, 'suporte');
    const tab = team.getByRole('group', { name: 'Administração do sistema' }).getByRole('button', { name: /^Suporte/ });
    await expect(tab).toContainText('1 pedido esperando resposta');
    await tab.click();
    await expect(team.getByText('Aberto por')).toContainText('Dra. Ana Lima');
    await expect(team.getByText('Edge', { exact: false }).or(team.getByText('Chrome', { exact: false })).first()).toBeVisible();
    await team.getByRole('button', { name: 'Enviar resposta' }).click();
    await expect(team.getByText('Escreva a resposta para a clínica.')).toBeVisible();
    await team.getByLabel('Responder para a clínica').fill('Olá, Dra. Ana. Abra a linha 4, escolha a forma de pagamento e feche de novo.');
    await team.getByRole('button', { name: 'Enviar resposta' }).click();
    await expect(team.getByText('Resposta enviada para a clínica').first()).toBeVisible();
    await team.getByRole('button', { name: /Aguardando a clínica/ }).click();
    await expect(team.getByRole('button', { name: /Não consigo fechar o mapa do dia/ })).toBeVisible();
    await team.close();

    // A clínica volta ao Início e encontra o aviso.
    const clinic = await page.context().newPage();
    await openAs(clinic, state, 'ana');
    await expect(clinic.getByText('A equipe Dental Flow respondeu seu pedido de ajuda')).toBeVisible();
    await clinic.getByRole('button', { name: 'Ver resposta' }).click();
    const help = clinic.getByRole('dialog', { name: 'Preciso de ajuda' });
    await help.getByRole('button', { name: /Não consigo fechar o mapa do dia/ }).click();
    await expect(help.getByText('Equipe Dental Flow', { exact: true })).toBeVisible();
    await expect(help.getByText('Esperando sua resposta')).toBeVisible();
    await help.getByLabel('Responder').fill('Deu certo, obrigada.');
    await help.getByRole('button', { name: 'Enviar resposta' }).click();
    await expect(help.getByText('Em andamento')).toBeVisible();
    await axe(clinic);
    await help.getByRole('button', { name: 'Meus pedidos' }).click();
    await expect(help.getByRole('button', { name: /Não consigo fechar o mapa do dia/ })).toBeVisible();
});

test('a equipe técnica ajusta a agenda das cópias e pede um ensaio de restauração', async ({ page }) => {
    const state = systemState();
    await openAs(page, state, 'suporte');
    await page.getByRole('button', { name: 'Cópias de segurança', exact: true }).click();
    await expect(page.getByText('Hoje, 03:00')).toBeVisible();
    await expect(page.getByText('levou 4 s', { exact: false })).toBeVisible();
    await expect(page.getByText('24 tabelas e 310 registros conferidos', { exact: false }).first()).toBeVisible();
    await expect(page.getByText('Não configurada')).toBeVisible();
    await page.getByLabel('Guardar cópias diárias').fill('2');
    await page.getByRole('button', { name: 'Salvar' }).click();
    await expect(page.getByText('Guarde de 3 a 30 cópias diárias.')).toBeVisible();
    await page.getByLabel('Guardar cópias diárias').fill('10');
    await page.getByLabel('Horário da cópia diária').fill('02:30');
    await page.getByLabel('Dia do ensaio').selectOption('3');
    await page.getByRole('button', { name: 'Salvar' }).click();
    await expect(page.getByText('Agenda das cópias salva').first()).toBeVisible();
    expect(state.schedule).toEqual({ dailyTime: '02:30', rehearsalDay: 3, rehearsalTime: '04:00', keepDaily: 10, keepWeekly: 4 });
    await page.getByRole('button', { name: 'Ensaiar agora' }).click();
    await expect(page.getByText('Ensaio de restauração pedido').first()).toBeVisible();
    await expect(page.getByText('Em andamento', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ensaiar agora' })).toBeDisabled();
    await axe(page);
});
