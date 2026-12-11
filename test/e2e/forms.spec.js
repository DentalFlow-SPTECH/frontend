import { expect, test } from './fixtures.js';
import { chooseOption, signIn, useFakeApi } from './fake_api.js';

test.describe('formulários integrados', () => {
    test('agendar consulta: busca o paciente, escolhe horário livre e abre na agenda', async ({ page }) => {
        const db = await useFakeApi(page);
        await signIn(page, 'carla', '/agenda/nova?data=2026-10-29');
        await page.getByLabel('Buscar paciente').fill('cam');
        await page.getByRole('button', { name: /Camila Duarte/ }).click();
        await page.getByRole('group', { name: 'Dentista' }).getByRole('button', { name: /Dra. Ana/ }).click();
        await chooseOption(page, 'Procedimento', 'limp', /^Limpeza/);
        await expect(page.getByRole('button', { name: '09:00', exact: true })).toHaveCount(0);
        await page.getByRole('button', { name: '10:00', exact: true }).click();
        await page.getByRole('button', { name: /^Agendar( consulta)?$/ }).click();
        await expect(page.getByText(/Consulta agendada/).first()).toBeVisible();
        await expect(page).toHaveURL(/ver=dia&data=2026-10-29&consulta=\d+/);
        const created = db.appointments.at(-1);
        expect(created).toMatchObject({ clinicId: 1, patientId: 3, dentistId: 3, procedureId: 2, scheduledAt: '2026-10-29T10:00:00', status: 'AGENDADO', userId: 8 });
        await expect(page.getByRole('dialog').getByRole('heading', { name: 'Camila Duarte' })).toBeVisible();
    });

    test('horário ocupado bloqueia o envio e oferece horários livres', async ({ page }) => {
        await useFakeApi(page);
        await signIn(page, 'ana', '/agenda/nova?data=2026-10-28&dentista=3&paciente=2');
        await chooseOption(page, 'Procedimento', 'avalia', /^Avaliação/);
        await page.getByLabel('Horário', { exact: true }).fill('10:10');
        await expect(page.getByText('Horário ocupado', { exact: true }).filter({ visible: true })).toBeVisible();
        await expect(page.getByRole('button', { name: /^Agendar( consulta)?$/ })).toBeDisabled();
        await page.getByRole('button', { name: '11:00', exact: true }).click();
        await expect(page.getByRole('button', { name: /^Agendar( consulta)?$/ })).toBeEnabled();
    });

    test('recusa uma data anterior ou um horário passado informado no formulário', async ({ page }) => {
        const db = await useFakeApi(page);
        const appointments = db.appointments.length;
        await signIn(page, 'carla', '/agenda/nova?data=2026-10-28&dentista=3&paciente=2');
        await chooseOption(page, 'Procedimento', 'avalia', /^Avaliação/);
        await page.getByLabel('Horário', { exact: true }).fill('07:30');
        const submit = page.getByRole('button', { name: /^Agendar( consulta)?$/ });
        await submit.click();
        await expect(page.getByText('Esse horário já passou. Escolha outro horário para a consulta.')).toBeVisible();
        await page.getByLabel('Data', { exact: true }).fill('2026-10-27');
        await expect(page.getByRole('region', { name: /Horários livres:/ })).toHaveCount(0);
        await submit.click();
        await expect(page.getByText('Escolha uma data a partir de hoje.')).toBeVisible();
        expect(db.appointments).toHaveLength(appointments);
    });

    test('mantém data, horário e dentista ao voltar do cadastro de paciente', async ({ page, isMobile }) => {
        const db = await useFakeApi(page);
        const date = '2026-10-29';
        const time = '10:00';
        if (isMobile) {
            db.extra = ({ path }) => path === '/dentist/3/schedule' ? {
                status: 200, body: { data: { workHours: [{ weekday: 4, start: '10:00', end: '12:00' }], blocks: [] } },
            } : undefined;
            await signIn(page, 'carla', '/clinica/dentistas/3');
            await page.getByRole('button', { name: 'Agendar às 10:00 · livre até 12:00' }).click();
        }
        else {
            await signIn(page, 'carla', `/agenda?ver=dia&data=${date}&dentista=3`);
            const column = page.getByRole('region', { name: /Agenda:/ }).locator(`[data-date="${date}"]`);
            // A grade começa às 07:00 e usa 80 px por hora no desktop.
            await column.click({ position: { x: 30, y: 244 } });
        }
        const newPatient = page.getByRole('link', { name: 'Cadastrar novo paciente' });
        const dateInput = page.getByLabel('Data', { exact: true });
        const timeInput = page.getByLabel('Horário', { exact: true });
        const dentist = page.getByRole('group', { name: 'Dentista' }).getByRole('button', { name: /Dra. Ana/ });
        await expect(timeInput).toHaveValue(time);
        await newPatient.click();
        await expect(page.getByRole('heading', { name: 'Novo paciente', exact: true })).toBeVisible();
        await page.getByRole('link', { name: 'Cancelar' }).click();
        await expect(dateInput).toHaveValue(date);
        await expect(timeInput).toHaveValue(time);
        await expect(dentist).toHaveAttribute('aria-pressed', 'true');

        await newPatient.click();
        const name = 'Marina Alves da Silva';
        await page.getByLabel('Nome completo').fill(name);
        await page.getByLabel('CPF').fill('99988877766');
        await page.getByLabel('CEP', { exact: true }).fill('01001000');
        await expect(page.getByLabel('Rua', { exact: true })).toHaveValue('Praça da Sé');
        await page.getByLabel('Número').fill('10');
        await page.getByRole('button', { name: 'Salvar paciente' }).click();
        await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
        await expect(dateInput).toHaveValue(date);
        await expect(timeInput).toHaveValue(time);
        await expect(dentist).toHaveAttribute('aria-pressed', 'true');
        await chooseOption(page, 'Procedimento', 'avalia', /^Avaliação/);
        await page.getByRole('button', { name: /^Agendar( consulta)?$/ }).click();
        await expect(page.getByText(/Consulta agendada/).first()).toBeVisible();
        expect(db.appointments.at(-1)).toMatchObject({
            patientId: db.patients.at(-1).id, dentistId: 3, scheduledAt: `${date}T${time}:00`,
        });
    });

    test('novo paciente valida campos e mostra o CPF duplicado no próprio campo', async ({ page }) => {
        const db = await useFakeApi(page);
        await signIn(page, 'carla', '/pacientes/novo');
        await page.getByRole('button', { name: 'Salvar paciente' }).click();
        await expect(page.getByText('Informe o nome completo.')).toBeVisible();
        await expect(page.getByText('O CPF tem 11 números.')).toBeVisible();
        await page.getByLabel('Nome completo').fill('Maria Eduarda Lopes');
        await page.getByLabel('CPF').fill('10011122200');
        await expect(page.getByLabel('CPF')).toHaveValue('100.111.222-00');
        await page.getByLabel('Celular / WhatsApp (opcional)').fill('11987654321');
        await page.getByLabel('CEP', { exact: true }).fill('01234567');
        await expect(page.getByText('CEP não encontrado.', { exact: false })).toBeVisible();
        await page.getByLabel('Bairro').fill('Centro');
        await page.getByLabel('Rua', { exact: true }).fill('Rua A');
        await page.getByLabel('Número').fill('10');
        await page.getByRole('button', { name: 'Salvar paciente' }).click();
        await expect(page.getByLabel('CPF')).toHaveAttribute('aria-invalid', 'true');
        await expect(page.getByText('Já existe um paciente cadastrado com este CPF na mesma clínica.')).toBeVisible();
        await page.getByLabel('CPF').fill('99988877766');
        await page.getByRole('button', { name: 'Salvar paciente' }).click();
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Maria Eduarda Lopes');
        expect(db.patients.at(-1)).toMatchObject({ cpf: '999.888.777-66', phone: '11987654321', zipCode: '01234-567', address: 'Rua A, 10', clinicId: 1 });
    });

    test('pacientes: busca por nome sem acento e por telefone', async ({ page }) => {
        await useFakeApi(page);
        await signIn(page, 'carla', '/pacientes');
        await page.getByLabel('Buscar paciente').fill('sonia');
        await expect(page.getByRole('link', { name: /^Sônia Martins/ })).toBeVisible();
        await expect(page.getByText('1 paciente encontrado')).toBeVisible();
        await page.getByLabel('Buscar paciente').fill('88880004');
        await expect(page.getByRole('link', { name: /^Gabriel Souza/ })).toBeVisible();
    });

    test('ficha preserva o histórico ao inativar e reativar paciente', async ({ page }) => {
        await useFakeApi(page);
        await signIn(page, 'carla', '/pacientes/8');
        const history = page.getByRole('heading', { name: 'Histórico de consultas' });
        await expect(history).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Pagamentos' })).toHaveCount(0);
        await page.getByRole('button', { name: 'Inativar paciente' }).click();
        await page.getByRole('dialog').getByRole('button', { name: 'Inativar paciente' }).click();
        await expect(page.getByRole('link', { name: 'Agendar consulta' })).toHaveCount(0);
        await expect(history).toBeVisible();
        await page.getByRole('button', { name: 'Reativar paciente' }).click();
        await page.getByRole('dialog').getByRole('button', { name: 'Reativar paciente' }).click();
        await expect(page.getByRole('link', { name: 'Agendar consulta' })).toBeVisible();
    });

    test('dentista cadastra procedimento e cria acesso da recepção', async ({ page }) => {
        const db = await useFakeApi(page);
        await signIn(page, 'ana', '/clinica/procedimentos/novo');
        await page.getByLabel('Nome').fill('Clareamento');
        await page.getByLabel('Preço (opcional)').fill('1.200,50');
        await page.getByLabel('Duração em minutos (opcional)').fill('60');
        await page.getByRole('button', { name: 'Cadastrar procedimento' }).click();
        await expect(page.getByRole('link', { name: /Clareamento/ })).toBeVisible();
        expect(db.procedures.at(-1)).toMatchObject({ name: 'Clareamento', price: 1200.5, durationMinutes: 60, clinicId: 1 });
        await page.goto('./#/clinica/usuarios/novo');
        await page.getByLabel('Nome da pessoa').fill('Paula Reis');
        await page.getByLabel('Usuário para entrar').fill('Paula');
        await page.getByLabel('Senha inicial').fill('123');
        await page.getByRole('button', { name: 'Criar acesso' }).click();
        await expect(page.getByText('A senha precisa ter pelo menos 8 caracteres.')).toBeVisible();
        await page.getByLabel('Senha inicial').fill('senha456');
        await page.getByRole('button', { name: 'Criar acesso' }).click();
        await expect(page.getByText(/Acesso de Paula criado/).first()).toBeVisible();
        expect(db.createdUsers.at(-1)).toMatchObject({ login: 'paula', accessLevel: 'RECEPCIONISTA', dentistId: null, clinicId: 1, active: true });
        await expect(page.getByRole('heading', { name: 'Acessos da clínica' })).toBeVisible();
        await page.getByRole('link', { name: 'Editar Paula Reis' }).click();
        await page.getByLabel('Nome da pessoa').fill('Paula Salles');
        await page.getByRole('button', { name: 'Salvar alterações' }).click();
        await page.getByRole('button', { name: 'Desativar Paula Salles' }).click();
        await page.getByRole('dialog').getByRole('button', { name: 'Desativar acesso' }).click();
        await expect(page.getByRole('button', { name: 'Reativar Paula Salles' })).toBeVisible();
    });
});
