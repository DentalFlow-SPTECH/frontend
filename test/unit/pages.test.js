import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { defaultPreferences } from '../../src/feature/account/model/account_preferences.js';
import { emptyDailyMapForm, emptyExpense, emptyVisit, emptyVoucher } from '../../src/feature/daily_map/model/daily_map_model.js';
import { enrich, indexById } from '../../src/feature/agenda/model/agenda_model.js';

const dentist = { id: 5, clinicId: 1, dentistId: 3, name: 'Dra. Ana Lima', accessLevel: 'DENTISTA', active: true };
const reception = { id: 8, clinicId: 1, name: 'Carla Souza', login: 'carla', accessLevel: 'RECEPCIONISTA', active: true };
const dentists = [{ id: 3, name: dentist.name, specialty: 'Ortodontia', cro: 'CRO 1234', phone: '11999990003' }];
const procedures = [{ id: 7, name: 'Limpeza', price: 200, durationMinutes: 60 }];
const patient = { id: 4, name: 'Ana Clara Teste', cpf: '12345678909', phone: '11988880004', birthDate: '1990-10-01', neighborhood: 'Centro', active: true };
const date = '2026-10-29';
const appointment = { id: 6, patientId: 4, dentistId: 3, procedureId: 7, scheduledAt: `${date}T10:00:00`, status: 'AGENDADO', notes: 'Levar exames' };
const item = enrich(appointment, { dentists: indexById(dentists), procedures: indexById(procedures), patients: indexById([patient]) });
const clinic = { name: 'Clínica de teste', phone: '1133330000', address: 'Rua das Flores, 10' };
const product = { id: 1, name: 'Luva', unit: 'CAIXA', unitCost: 20, currentStock: 1, minimumStock: 2, lowStock: true, active: true };
const equipment = { id: 2, name: 'Autoclave', acquisitionValue: 800, costPerUse: 8, usefulLifeUses: 100, completedUses: 30, active: true };

let user;
let queries;
let prefs;
let wide;
const unitModule = (path, namedExports) => mock.module(new URL(`../../src/${path}`, import.meta.url), { namedExports });
unitModule('app/app_provider.jsx', { useAuth: () => ({ user }), useRepository: () => ({}) });
unitModule('component/use_query.js', { useQuery: key => ({ reload() {}, ...queries[key] }) });
unitModule('component/use_media_query.js', { useMediaQuery: () => wide, useNow: () => new Date(`${date}T09:00:00`) });
unitModule('feature/account/view_model/account_preferences_provider.jsx', { useAccountPreferences: () => prefs });

const [patients, clinicViews, access, matrix, stock, map, dashboard, agenda, booking, today, account, login, password] = await Promise.all([
    import('../../src/feature/patient/view/patient_view.jsx'),
    import('../../src/feature/clinic/view/clinic_view.jsx'),
    import('../../src/feature/clinic/view/user_list_view.jsx'),
    import('../../src/feature/clinic/view/user_permissions_view.jsx'),
    import('../../src/feature/inventory/view/inventory_view.jsx'),
    import('../../src/feature/daily_map/view/daily_map_view.jsx'),
    import('../../src/feature/dashboard/view/dashboard_view.jsx'),
    import('../../src/feature/agenda/view/agenda_view.jsx'),
    import('../../src/feature/agenda/view/appointment_form_view.jsx'),
    import('../../src/feature/agenda/view/today_view.jsx'),
    import('../../src/feature/account/view/account_settings.jsx'),
    import('../../src/feature/auth/view/login_view.jsx'),
    import('../../src/feature/auth/view/password_view.jsx'),
]);

function render(Page, url, { route = '*', account = dentist, data = {}, flags = {}, desktop = true } = {}) {
    user = account;
    wide = desktop;
    prefs = { preferences: defaultPreferences, ...flags };
    queries = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, { data: value }]));
    Object.assign(queries, flags.queries);
    const router = createMemoryRouter([{ path: route, element: createElement(Page) }], { initialEntries: [url] });
    try {
        return renderToStaticMarkup(createElement(RouterProvider, { router }));
    }
    finally {
        router.dispose();
    }
}

test('Paciente em consulta somente leitura mantém histórico e contato sem controles de alteração', () => {
    const data = { 'patient:4': patient, 'patient-history:4': {
        visits: [{ ...appointment, procedure: 'Limpeza', dentist: dentist.name }],
        payments: [{ id: 3, procedure: 'Limpeza', paymentCode: 'PIX', date, value: 180 }],
    } };
    const route = '/pacientes/:id';
    const readOnly = render(patients.PatientDetailPage, '/pacientes/4', { route, data, account: { ...reception, permissions: ['PATIENT_READ'] } });
    assert.match(readOnly, /Histórico de consultas.*Limpeza/);
    assert.match(readOnly, /href="tel:\+5511988880004"/);
    assert.doesNotMatch(readOnly, /\/pacientes\/4\/editar|Agendar consulta|Inativar paciente|Pagamentos|\/agenda\?/);

    const full = render(patients.PatientDetailPage, '/pacientes/4', { route, data });
    assert.match(full, /\/pacientes\/4\/editar/);
    assert.match(full, /Pagamentos.*Pix.*180,00/);
    assert.match(full, /\/agenda\?ver=dia.*consulta=6/);
});

test('busca de pacientes mostra a contagem, separa inativos e oferece um estado vazio', () => {
    const data = { patients: [patient, { ...patient, id: 5, name: 'Ana Antiga', active: false, phone: null }] };
    const found = render(patients.PatientListPage, '/pacientes?busca=ana', { data });
    assert.match(found, /2 pacientes encontrados/);
    assert.match(found, /Ana Antiga.*Paciente inativo/);
    assert.match(found, /Filtrar CPF|Filtrar Paciente/);
    const missing = render(patients.PatientListPage, '/pacientes?busca=inexistente', { data });
    assert.match(missing, /Ninguém encontrado.*Limpar a busca/);
    assert.doesNotMatch(missing, /href="\/pacientes\/4"/);
});

test('ficha de cadastro vincula o rótulo ao campo e oferece os dados de contato e endereço', () => {
    const markup = render(patients.PatientFormPage, '/pacientes/novo', { data: { 'patient-form:new': null } });
    assert.match(markup, /label[^>]*for="([^"]+)"[^>]*>Nome completo.*?id="\1"/);
    assert.match(markup, /Celular \/ WhatsApp.*E-mail.*CEP.*Salvar paciente/);
});

test('catálogos continuam consultáveis com Clínica de leitura e ocultam ações de edição', () => {
    const account = { ...reception, permissions: ['CLINIC_READ'] };
    const hub = render(clinicViews.ClinicPage, '/clinica', { account, data: { 'clinic-hub': { clinic, dentists, procedures } } });
    assert.match(hub, /Clínica de teste.*\/clinica\/dentistas.*\/clinica\/procedimentos/);
    assert.doesNotMatch(hub, /Editar dados|Acessos da clínica/);
    const list = render(clinicViews.ProcedureListPage, '/clinica/procedimentos', { account, data: { 'catalog:procedures': procedures } });
    assert.match(list, /Filtrar Preço.*Limpeza.*200,00/);
    assert.doesNotMatch(list, /Novo procedimento|\/7\/editar/);
});

test('cadastros diferenciam os dados que podem ser editados das credenciais de entrada', () => {
    const creation = render(clinicViews.UserFormPage, '/clinica/usuarios/novo', { data: { 'user-form:new': null } });
    const edit = render(clinicViews.UserFormPage, '/clinica/usuarios/5/editar', {
        route: '/clinica/usuarios/:id/editar', data: { 'user-form:5': { ...dentist, login: 'ana' }, 'user-form-dentists': dentists },
    });
    assert.match(creation, /Senha inicial.*autocomplete="new-password"/i);
    assert.match(edit, /Editar acesso.*Usuário para entrar.*readOnly/);
    assert.doesNotMatch(edit, /Senha inicial/);
    assert.match(render(clinicViews.ClinicFormPage, '/clinica/editar', { data: { 'clinic-form': clinic } }), /CNPJ.*CEP.*Cidade.*UF/);
    assert.match(render(clinicViews.DentistFormPage, '/clinica/dentistas/novo', { data: { 'dentist-form:new': null } }), /CRO.*Especialidade/);
    assert.match(render(clinicViews.ProcedureFormPage, '/clinica/procedimentos/novo', { data: { 'procedure-form:new': null } }), /Preço.*Duração em minutos.*30 minutos/);
});

test('a lista de usuários oferece senha para a própria conta e permissões para as demais', () => {
    const markup = render(access.UserListPage, '/clinica/usuarios', { data: { 'clinic-users': [dentist, reception] } });
    assert.match(markup, /Trocar minha senha/);
    assert.match(markup, /aria-label="Permissões de Carla Souza"/);
    assert.doesNotMatch(markup, /aria-label="Permissões de Dra\. Ana Lima"/);
    const options = [{ id: 'INVENTORY_READ', available: true, requires: [] }];
    const form = { ...reception, permissions: ['INVENTORY_READ'], defaults: [], options };
    const permissionPage = render(matrix.UserPermissionsPage, '/clinica/usuarios/8/permissoes', {
        route: '/clinica/usuarios/:id/permissoes', data: { 'user-permissions:8': form },
    });
    assert.match(permissionPage, /aria-label="Ver · Estoque"[^>]*checked/);
    assert.match(permissionPage, /aria-label="Ver · Mapa do dia"[^>]*disabled|disabled[^>]*aria-label="Ver · Mapa do dia"/);
});

test('Estoque distingue a leitura, a criação sem saldo e a movimentação de materiais', () => {
    const entry = { id: 10, type: 'ENTRADA', quantity: 3, reason: 'Compra de luvas', unitCostAtTime: 20, occurredAt: `${date}T09:00:00` };
    const data = { 'product:1': { product, movements: [entry] } };
    const route = '/estoque/materiais/:id';
    const readOnly = render(stock.ProductDetailPage, '/estoque/materiais/1', { route, data, account: { ...reception, permissions: ['INVENTORY_READ'] } });
    assert.match(readOnly, /Compra de luvas/);
    assert.doesNotMatch(readOnly, /Registrar entrada|\/1\/editar/);
    assert.match(render(stock.ProductDetailPage, '/estoque/materiais/1', { route, data }), /Registrar entrada.*Registrar saída.*Ajustar contagem/);

    const create = render(stock.ProductFormPage, '/estoque/materiais/novo', {
        data: { 'product-form:new': null }, account: { ...reception, permissions: ['INVENTORY_READ', 'INVENTORY_CREATE'] },
    });
    assert.match(create, /Estoque mínimo.*Cadastrar material/);
    assert.doesNotMatch(create, /Quantidade em estoque agora/);
    assert.match(render(stock.EquipmentFormPage, '/estoque/equipamentos/novo', { data: { 'equipment-form:new': null } }), /Vida útil.*Cadastrar equipamento/);
    assert.match(render(stock.InventoryPage, '/estoque', { data: { 'inventory:materiais:true': [product] } }), /precisa de reposição.*Luva.*Abaixo do mínimo/);
    assert.match(render(stock.InventoryPage, '/estoque?aba=equipamentos', { data: { 'inventory:equipamentos:true': [equipment] } }), /Custo por uso.*Autoclave.*8,00/);
});

test('Mapa do dia lista totais do mês e orienta a conferência de uma linha antes do fechamento', () => {
    const record = { id: 1, date, status: 'ABERTO', patientCount: 1, generalGross: 300, finalBalance: 280, totalExpenses: 20,
        visits: [{ lineNumber: 1, patientName: patient.name, value: 300, paymentCode: 'PIX', type: 'CLINICO' }],
        vouchers: [], expenses: [{ description: 'Material', value: 20 }], notes: 'Conferir os recibos' };
    const list = render(map.DailyMapListPage, '/mapa?mes=2026-10', { data: { 'maps:2026-10-01': [record] } });
    assert.match(list, /Filtrar Situação.*\/mapa\/1.*280,00.*Aberto/);
    const detail = render(map.DailyMapDetailPage, '/mapa/1', { route: '/mapa/:id', data: { 'map:1': record } });
    assert.match(detail, /disabled=""[^>]*>.*?Fechar mapa/);
    assert.match(detail, /precisa ser conferido.*A conferir.*Material.*Conferir os recibos/);
});

test('formulário do Mapa identifica as linhas removíveis e atualiza o saldo estimado', () => {
    const form = { ...emptyDailyMapForm(date), visits: [{ ...emptyVisit(), patientName: patient.name, value: '300' }],
        vouchers: [{ ...emptyVoucher(), value: '15', responsibleName: 'Equipe' }], expenses: [{ ...emptyExpense(), value: '25', description: 'Material' }] };
    const markup = render(map.DailyMapFormPage, `/mapa/novo?data=${date}`, {
        data: { [`map-form:${date}`]: { form, procedures, suggested: 1 } },
    });
    assert.match(markup, /Trouxemos 1 consulta/);
    for (const label of ['Remover atendimento 1', 'Remover vale 1', 'Remover despesa 1'])
        assert.ok(markup.includes(`aria-label="${label}"`));
    assert.match(markup, /Saldo estimado.*260,00.*Salvar mapa/);
});

test('Painel mostra somente pendências que a conta tem permissão de resolver', () => {
    const overview = {
        month: 10, year: 2026, today: date, status: 'IN_PROGRESS',
        current: { workedDays: 2, gross: 300, realResult: 240, materialCost: 40 },
        forecast: { projectedGross: 750, averagePerDay: 150 },
        previous: { month: 9, year: 2026, gross: 600, realResult: 450 },
        lost: { value: 200, noShows: 1, cancellations: 0 }, patients: { attended: 2, newPatients: 1 },
        trend: [{ year: 2026, month: 9, gross: 600, realResult: 450 }, { year: 2026, month: 10, gross: 300, realResult: 240 }],
        pending: { openMaps: { count: 0, dates: [] }, appointmentsWithoutOutcome: { count: 0 },
            lowStock: { count: 1, names: ['Luva'] }, uncheckedVouchers: { count: 0 } },
        dentists: [{ dentistId: 3, name: dentist.name, share: 100, averageTicket: 150, visits: 2, gross: 300, noShows: 1 }],
        procedures: [{ procedureId: 7, name: 'Limpeza', count: 2, gross: 300, share: 100 }],
        payments: [{ code: 'PIX', count: 2, value: 300, share: 100 }], cardFees: 0,
        recall: { total: 1, patients: [{ patientId: 4, name: patient.name, lastVisit: '2026-01-12' }] },
    };
    const data = { 'overview:2026-10:': overview, 'overview-dentists': dentists };
    const readOnly = render(dashboard.DashboardPage, '/painel?mes=2026-10', { account: { ...reception, permissions: ['DASHBOARD_READ', 'PATIENT_READ'] }, data });
    assert.match(readOnly, /Outubro deve fechar em.*750.*Resultado real.*240,00.*Já desconta.*40,00/);
    assert.match(readOnly, /Ver como tabela.*Limpeza.*Taxas de cartão.*Sem telefone/);
    assert.doesNotMatch(readOnly, /Abrir estoque/);
    assert.match(render(dashboard.DashboardPage, '/painel?mes=2026-10', { data }), /Luva.*Abrir estoque/);
});

test('Agenda apresenta a mesma consulta em dia e em mês e protege a criação', () => {
    const data = { [`days:${date}`]: { byDate: { [date]: [item] }, dentists }, 'month:2026-10': { [date]: 1 } };
    const markup = render(agenda.AgendaPage, `/agenda?ver=dia&data=${date}`, { data });
    assert.match(markup, /Agendar consulta.*Ana Clara Teste/);
    const month = render(agenda.AgendaPage, `/agenda?ver=mes&data=${date}`, { data });
    assert.match(month, /outubro de 2026/i);
    assert.match(month, /1 consulta/);
    const readOnly = render(agenda.AgendaPage, `/agenda?ver=dia&data=${date}`, { data, account: { ...reception, permissions: ['AGENDA_READ'] } });
    assert.match(readOnly, /Ana Clara Teste/);
    assert.doesNotMatch(readOnly, /href="\/agenda\/nova/);
});

test('agendamento com dentista pré-selecionado orienta a escolha de horários livres', () => {
    const data = { 'appointment-form:new': { dentists, procedures, patients: [patient] }, [`appointment-day:${date}`]: { byDate: { [date]: [item] } } };
    const markup = render(booking.AppointmentFormPage, `/agenda/nova?data=${date}&dentista=3&paciente=4`, { data });
    assert.match(markup, /Ana Clara Teste.*Dra\. Ana.*Horários livres/);
    assert.match(markup, /09:30|09:00/);
    assert.doesNotMatch(markup, />10:00<\/button>/);
    const home = render(today.TodayPage, '/hoje', { data: { [`today:${date}:true`]: { dentists, byDate: { [date]: [item] } } } });
    assert.match(home, /Bom dia, Dra\. Ana.*Ana Clara Teste/);
});

test('conta anuncia preferências e oferece troca de senha enquanto login usa autocomplete adequado', () => {
    const settings = render(account.AccountSettingsPage, '/minha-conta', {
        flags: { preferences: { textScale: 200, theme: 'DARK', vlibrasEnabled: true }, feedback: { message: 'Preferências salvas.' } },
    });
    assert.match(settings, /200%.*<input(?=[^>]*value="DARK")(?=[^>]*checked)[^>]*>.*role="switch" aria-checked="true"/);
    assert.match(settings, /role="status">Preferências salvas\..*Trocar senha/);
    const signIn = render(login.LoginPage, '/entrar', { account: null });
    assert.match(signIn, /autoComplete="username"|autocomplete="username"/);
    assert.match(signIn, /autocomplete="current-password"|autoComplete="current-password"/);
    assert.match(render(password.PasswordPage, '/minha-conta/senha'), /Senha atual.*Nova senha.*Confirmar nova senha/);
});
