// API falsa para os testes de interface: segue o contrato do guia de integração (respostas, erros, perfis),
// sem precisar de backend. Os testes contra a API real ficam em real_api.spec.js (E2E_REAL_API=1).
export const today = '2026-10-28';
export const now = new Date(2026, 9, 28, 9, 40);

const users = [
    { id: 7, clinicId: 1, dentistId: 3, name: 'Dra. Ana Lima', login: 'ana', password: 'senha123', accessLevel: 'DENTISTA' },
    { id: 8, clinicId: 1, dentistId: null, name: 'Carla Souza', login: 'carla', password: 'senha123', accessLevel: 'RECEPCIONISTA' },
];

function seed() {
    const dentists = [
        { id: 3, clinicId: 1, name: 'Dra. Ana Lima', cro: 'CRO-SP-12345', specialty: 'Ortodontia', phone: '11999990001' },
        { id: 4, clinicId: 1, name: 'Dr. Bruno Reis', cro: 'CRO-SP-23456', specialty: 'Clínico geral', phone: '11999990002' },
        { id: 5, clinicId: 1, name: 'Dra. Júlia Costa', cro: 'CRO-SP-34567', specialty: 'Endodontia', phone: null },
    ];
    const procedures = [
        { id: 1, clinicId: 1, name: 'Avaliação', price: 120, durationMinutes: 30 },
        { id: 2, clinicId: 1, name: 'Limpeza', price: 180, durationMinutes: 60 },
        { id: 3, clinicId: 1, name: 'Restauração', price: 250, durationMinutes: 45 },
        { id: 4, clinicId: 1, name: 'Manutenção do aparelho', price: 150, durationMinutes: 30 },
        { id: 5, clinicId: 1, name: 'Tratamento de canal', price: 900, durationMinutes: 90 },
    ];
    const names = ['Ana Clara Mendes', 'Beatriz Rocha', 'Camila Duarte', 'Fernanda Alves', 'Gabriel Souza', 'João Pedro Santos', 'Lucas Ferreira', 'Maria Oliveira', 'Roberto Nunes', 'Sônia Martins'];
    const patients = names.map((name, index) => ({
        id: index + 1, clinicId: 1, name, cpf: `${String(index + 100).padStart(3, '0')}.111.222-${String(index).padStart(2, '0')}`, address: `Rua das Acácias, ${100 + index}`,
        neighborhood: index % 2 ? 'Centro' : 'Moema', zipCode: '01234-567', phone: `11988880${String(index).padStart(3, '0')}`, email: null, birthDate: `19${80 + index}-05-20`,
    }));
    const appointment = (id, time, patientId, dentistId, procedureId, status, date = today, notes = null) => ({ id, clinicId: 1, patientId, dentistId, procedureId, userId: 7, scheduledAt: `${date}T${time}:00`, status, notes });
    const appointments = [
        appointment(101, '08:00', 8, 3, 2, 'CONCLUIDO'), appointment(102, '08:30', 6, 4, 1, 'CONCLUIDO'), appointment(103, '09:00', 4, 3, 4, 'FALTOU'),
        appointment(104, '09:15', 7, 4, 3, 'EM_ATENDIMENTO'), appointment(105, '09:30', 2, 5, 5, 'EM_ATENDIMENTO'),
        appointment(106, '10:00', 1, 3, 4, 'CONFIRMADO', today, 'Prefere atendimento pela manhã.'), appointment(107, '10:15', 9, 4, 2, 'AGENDADO'),
        appointment(108, '10:30', 5, 3, 1, 'AGENDADO'), appointment(109, '14:00', 10, 4, 3, 'CANCELADO'), appointment(110, '14:30', 3, 5, 5, 'CONFIRMADO'),
        appointment(111, '09:00', 8, 3, 4, 'CONFIRMADO', '2026-10-29'), appointment(112, '11:00', 2, 5, 1, 'AGENDADO', '2026-10-30'),
    ];
    return {
        clinic: { id: 1, name: 'Clínica Sorriso Centro', cnpj: '12.345.678/0001-99', address: 'Rua das Flores, 100', phone: '1133334444' },
        dentists, procedures, patients, appointments,
        products: [
            { id: 1, clinicId: 1, name: 'Luva de procedimento', unit: 'CAIXA', unitCost: 25.9, currentStock: 12, minimumStock: 4, lowStock: false, active: true },
            { id: 2, clinicId: 1, name: 'Máscara descartável', unit: 'CAIXA', unitCost: 18.5, currentStock: 2, minimumStock: 3, lowStock: true, active: true },
        ],
        movements: { 1: [{ id: 1, productId: 1, userId: 7, type: 'AJUSTE', quantity: 12, unitCostAtTime: 25.9, reason: 'Estoque inicial', occurredAt: '2026-10-20T10:00:00' }], 2: [] },
        equipment: [{ id: 1, clinicId: 1, name: 'Autoclave 21 L', description: 'Esterilização', acquisitionValue: 8500, usefulLifeUses: 6000, completedUses: 2310, costPerUse: 1.4167, active: true }],
        dailyMaps: [],
        users: users.map(user => ({ ...user, active: true })),
        createdUsers: [],
        preferences: new Map(),
        tokens: new Map(),
        refreshUser: null,
        nextId: 500,
    };
}

const monthOf = date => ({ year: date.getFullYear(), month: date.getMonth() + 1 });
function dashboard(query) {
    const year = Number(query.get('year'));
    const month = Number(query.get('month'));
    const dentistId = Number(query.get('dentistId')) || null;
    const totals = {
        8: { gross: 1750, finalBalance: 1450, materialCost: 150, realResult: 1300, workedDays: 3 },
        9: { gross: 1300, finalBalance: 1120, materialCost: 120, realResult: 1000, workedDays: 3 },
        10: { gross: 1450, finalBalance: 1300, materialCost: 100, realResult: 1200, workedDays: 3 },
    };
    const period = offset => monthOf(new Date(year, month - 1 + offset, 1));
    const at = ({ year, month }) => (year === 2026 ? totals[month] : undefined) ?? { gross: null, realResult: null, workedDays: 0 };
    const stats = at(period(0));
    const current = { ...stats, gross: stats.gross ?? 0, materialCost: dentistId ? null : stats.materialCost ?? 0, realResult: dentistId ? null : stats.realResult };
    const status = year === 2026 && month === 10 ? 'IN_PROGRESS' : year < 2026 || year === 2026 && month < 10 ? 'CLOSED' : 'FUTURE';
    return {
        year, month, dentistId, today, status, current,
        previous: { ...period(-1), ...at(period(-1)), lost: { noShows: 4, cancellations: 4, value: 500 }, patients: { attended: 10 } },
        previousYear: { ...period(-12), gross: null, realResult: null },
        forecast: status === 'IN_PROGRESS' ? { averagePerDay: 483.33, remainingWorkDays: 2, projectedGross: 2416.66 } : null,
        lost: { noShows: 5, cancellations: 2, value: 455 },
        patients: { attended: 9, newPatients: 3, recurring: 6 },
        trend: Array.from({ length: 12 }, (_, index) => {
            const entry = period(index - 11);
            const stats = at(entry);
            return { ...entry, gross: stats.gross, realResult: dentistId ? null : stats.realResult };
        }),
        dentists: [{ dentistId: 3, name: 'Dra. Ana Lima', gross: 1450, visits: 9, averageTicket: 161.11, noShows: 5, share: 100 }],
        procedures: [{ procedureId: 2, name: 'Limpeza', gross: 600, count: 4, share: 41.4 }],
        payments: [{ code: 'CARTAO', value: 1000, count: 6, share: 69 }, { code: 'PIX', value: 450, count: 3, share: 31 }],
        cardFees: 30,
        pending: {
            openMaps: { count: 2, dates: ['2026-10-26'] },
            appointmentsWithoutOutcome: { count: 1, oldestDate: '2026-10-28' },
            lowStock: { count: 1, names: ['Máscara descartável'] },
            uncheckedVouchers: { count: 0, total: 0, oldestDate: null },
        },
        recall: { total: 1, patients: [{ patientId: 3, name: 'Camila Duarte', phone: '11988880003', lastVisit: '2026-03-12', procedure: 'Limpeza' }] },
        lastMonthWithData: { year: 2026, month: 10 },
    };
}

const publicUser = user => ({ id: user.id, clinicId: user.clinicId, dentistId: user.dentistId, name: user.name, login: user.login, accessLevel: user.accessLevel,
    ...(user.permissions && { permissions: user.permissions }), ...(user.clinics && { clinics: user.clinics, clinicOwner: user.clinics[0]?.owner }) });

// JWT falso com iat/exp de verdade (o cliente lê a duração do payload); a assinatura não é conferida.
function issueSession(db, user) {
    const part = value => Buffer.from(JSON.stringify(value)).toString('base64url');
    const iat = Math.floor(now.getTime() / 1000);
    const accessToken = `${part({ alg: 'HS256' })}.${part({ sub: user.login, iat, exp: iat + 900, n: db.nextId++ })}.teste`;
    db.tokens.set(accessToken, user);
    return { accessToken, tokenType: 'Bearer', expiresAt: new Date(now.getTime() + 900_000).toISOString(), user: publicUser(user) };
}

const ok = (data, status = 200) => ({ status, body: { status, message: 'ok', data, timestamp: `${today}T09:40:00` } });
const fail = (status, code, message) => ({ status, body: { code, status, message, cause: null } });
const dentistOnly = path => /^\/(user|dashboard|daily-map|inventory)/.test(path);
const dentistWrite = (method, path) => (method === 'POST' && /^\/(clinic|dentist|procedure)$/.test(path)) || (method === 'PUT' && /^\/(clinic|dentist|procedure)\//.test(path));

function totalsOf(map) {
    const sum = (list, field) => list.reduce((total, item) => total + Number(item[field] ?? 0), 0);
    const gross = sum(map.visits, 'value');
    const discounts = Number(map.cardDiscount) + Number(map.predatedCheckDiscount) + Number(map.cashCheckDiscount) + Number(map.otherDiscount) + sum(map.vouchers, 'value');
    const expenses = sum(map.expenses, 'value');
    return { generalGross: gross, clinicalTotal: gross, prosthesisTotal: 0, clinicalGross: gross, pediatricSurgeryGross: 0, totalDiscounts: discounts, totalExpenses: expenses, netTotal: gross - discounts, finalBalance: gross - discounts - expenses, patientCount: map.visits.length, voucherDiscount: sum(map.vouchers, 'value') };
}

function handle(db, method, path, query, body, user) {
    if (path === '/auth/me')
        return ok(publicUser(user));
    const stockRead = method === 'GET' && path.startsWith('/inventory/') && user.permissions?.includes('INVENTORY_READ');
    if (user.accessLevel !== 'DENTISTA' && !stockRead && (dentistOnly(path) || dentistWrite(method, path)))
        return fail(403, 'AUTH002', 'Acesso não permitido para este perfil.');
    let match;
    if (path === '/clinic/1')
        return method === 'PUT' ? ok(Object.assign(db.clinic, body)) : ok(db.clinic);
    for (const [collection, route] of [['dentists', 'dentist'], ['procedures', 'procedure'], ['patients', 'patient']]) {
        if (path === `/${route}` && method === 'GET') {
            const name = (query.get('name') ?? '').toLowerCase();
            return ok(db[collection].filter(item => !name || item.name.toLowerCase().includes(name)));
        }
        if (path === `/${route}` && method === 'POST') {
            if (route === 'patient' && db.patients.some(item => item.cpf === body.cpf))
                return fail(422, 'BSN001', 'Já existe um paciente cadastrado com este CPF na mesma clínica.');
            if (route === 'dentist' && db.dentists.some(item => item.cro === body.cro))
                return fail(422, 'BSN001', 'Já existe um dentista com este CRO.');
            const created = { id: db.nextId++, ...body };
            db[collection].push(created);
            return ok(created, 201);
        }
        if ((match = new RegExp(`^/${route}/(\\d+)$`).exec(path))) {
            const found = db[collection].find(item => item.id === Number(match[1]));
            if (!found)
                return fail(404, 'NFD001', 'Registro não encontrado.');
            if (method === 'PUT')
                Object.assign(found, body);
            return ok(found);
        }
    }
    if ((match = /^\/patient\/(\d+)\/(history|status)$/.exec(path))) {
        const patient = db.patients.find(item => item.id === Number(match[1]));
        if (!patient)
            return fail(404, 'NFD001', 'Paciente não encontrado.');
        if (match[2] === 'status') {
            patient.active = query.get('active') === 'true';
            return ok(patient);
        }
        const visits = db.appointments.filter(item => item.patientId === patient.id).map(item => ({
            id: item.id, scheduledAt: item.scheduledAt, status: item.status,
            procedure: db.procedures.find(proc => proc.id === item.procedureId)?.name,
            dentist: db.dentists.find(dentist => dentist.id === item.dentistId)?.name,
        }));
        return ok({ visits, payments: [] });
    }
    if (path === '/appointment' && method === 'GET') {
        const start = query.get('date') || query.get('from');
        const end = query.get('date') || query.get('to');
        const selected = db.appointments.filter(item => {
            const date = item.scheduledAt.slice(0, 10);
            return date >= start && date <= end && (!query.get('dentistId') || item.dentistId === Number(query.get('dentistId')));
        });
        return ok(selected.sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)));
    }
    if (path === '/appointment' && method === 'POST') {
        const created = { id: db.nextId++, ...body, status: body.status || 'AGENDADO' };
        db.appointments.push(created);
        return ok(created, 201);
    }
    if ((match = /^\/appointment\/(\d+)(\/status)?$/.exec(path))) {
        const found = db.appointments.find(item => item.id === Number(match[1]));
        if (!found)
            return fail(404, 'NFD001', 'Agendamento não encontrado.');
        if (match[2]) {
            if (['CANCELADO', 'FALTOU'].includes(found.status))
                return fail(422, 'BSN001', 'Não é possível reabrir um agendamento cancelado ou faltoso.');
            found.status = query.get('status');
        }
        else if (method === 'PUT')
            Object.assign(found, body);
        return ok(found);
    }
    if (path === '/user' && method === 'GET')
        return ok(db.users.map(item => ({ ...publicUser(item), active: item.active })));
    if (path === '/user' && method === 'POST') {
        if (db.users.some(item => item.login === body.login))
            return fail(422, 'BSN001', 'Já existe um usuário com este login.');
        const item = { id: db.nextId++, ...body };
        db.createdUsers.push(item);
        db.users.push(item);
        return ok({ message: 'User id:' + item.id + ' registered successfully' }, 201);
    }
    if ((match = /^\/user\/(\d+)(\/status)?$/.exec(path))) {
        const target = db.users.find(item => item.id === Number(match[1]));
        if (!target)
            return fail(404, 'NFD001', 'Usuário não encontrado.');
        if (match[2])
            target.active = query.get('active') === 'true';
        else if (method === 'PUT')
            Object.assign(target, body);
        return ok({ ...publicUser(target), active: target.active });
    }
    if (path === '/auth/password' && method === 'PUT') {
        if (user.password !== body.currentPassword)
            return fail(422, 'BSN001', 'A senha atual não confere.');
        user.password = body.newPassword;
        return ok(issueSession(db, user));
    }
    if (path === '/auth/preferences' && method === 'GET')
        return ok(db.preferences.get(user.id) ?? { textScale: 100, theme: 'LIGHT', vlibrasEnabled: false });
    if (path === '/auth/preferences' && method === 'PUT') {
        db.preferences.set(user.id, body);
        return ok(body);
    }
    if (path === '/dashboard/overview')
        return ok(dashboard(query));
    // "Preciso de ajuda": sem pedidos por padrão. Os cenários de suporte trocam isto por db.extra.
    if (path === '/support/tickets' && method === 'GET')
        return ok({ items: [], unread: 0 });
    if (path === '/dashboard/recall')
        return ok({ total: 1, patients: [{ patientId: 3, name: 'Camila Duarte', phone: '11988880003', lastVisit: '2026-03-12', procedure: 'Limpeza' }] });
    if (path === '/inventory/products' && method === 'GET')
        return ok(db.products.filter(item => query.get('active') !== 'true' || item.active));
    if (path === '/inventory/products' && method === 'POST') {
        const created = { id: db.nextId++, clinicId: 1, ...body, currentStock: body.initialStock ?? 0, lowStock: (body.initialStock ?? 0) < body.minimumStock };
        db.products.push(created);
        db.movements[created.id] = [];
        return ok(created, 201);
    }
    if ((match = /^\/inventory\/products\/(\d+)(\/movements)?$/.exec(path))) {
        const product = db.products.find(item => item.id === Number(match[1]));
        if (!product)
            return fail(404, 'NFD001', 'Produto não encontrado.');
        if (match[2] && method === 'GET')
            return ok(db.movements[product.id] ?? []);
        if (match[2] && method === 'POST') {
            const next = body.type === 'ENTRADA' ? product.currentStock + body.quantity : body.type === 'SAIDA' ? product.currentStock - body.quantity : body.quantity;
            if (next < 0)
                return fail(422, 'BSN001', 'Estoque insuficiente para esta saída.');
            product.currentStock = next;
            product.lowStock = next < product.minimumStock;
            const movement = { id: db.nextId++, productId: product.id, userId: 7, ...body, unitCostAtTime: product.unitCost, occurredAt: `${today}T09:40:00` };
            (db.movements[product.id] ??= []).unshift(movement);
            return ok(movement, 201);
        }
        if (method === 'PUT')
            Object.assign(product, { ...body, initialStock: undefined });
        return ok(product);
    }
    if (path === '/inventory/equipment' && method === 'GET')
        return ok(db.equipment);
    if ((match = /^\/inventory\/equipment\/(\d+)$/.exec(path))) {
        const found = db.equipment.find(item => item.id === Number(match[1]));
        if (method === 'PUT')
            Object.assign(found, body, { costPerUse: body.acquisitionValue / body.usefulLifeUses });
        return ok(found);
    }
    if (path === '/inventory/equipment' && method === 'POST') {
        const created = { id: db.nextId++, clinicId: 1, ...body, costPerUse: body.acquisitionValue / body.usefulLifeUses };
        db.equipment.push(created);
        return ok(created, 201);
    }
    if (path === '/daily-map' && method === 'GET') {
        if (query.get('date')) {
            const found = db.dailyMaps.find(map => map.date === query.get('date'));
            return found ? ok(found) : fail(404, 'NFD001', 'Mapa diário não encontrado.');
        }
        return ok(db.dailyMaps.filter(map => map.date >= query.get('start') && map.date <= query.get('end')));
    }
    if (path === '/daily-map' && method === 'POST') {
        const created = { id: db.nextId++, clinicId: 1, dentistId: user.dentistId, attendantUserId: user.id, checkingUserId: null, status: 'ABERTO', closedAt: null, conferenceDate: null, ...body };
        Object.assign(created, totalsOf(created));
        db.dailyMaps.push(created);
        return ok(created, 201);
    }
    if ((match = /^\/daily-map\/(\d+)(\/close)?$/.exec(path))) {
        const found = db.dailyMaps.find(map => map.id === Number(match[1]));
        if (!found)
            return fail(404, 'NFD001', 'Mapa diário não encontrado.');
        if (match[2]) {
            if (![...found.visits, ...found.vouchers].every(item => item.checked))
                return fail(422, 'DMN001', 'Todos os atendimentos e vales devem estar conferidos antes do fechamento.');
            Object.assign(found, { status: 'FECHADO', closedAt: `${today}T18:00:00`, checkingUserId: user.id });
        }
        else if (method === 'PUT') {
            Object.assign(found, body);
            Object.assign(found, totalsOf(found));
        }
        return ok(found);
    }
    return fail(404, 'NFD001', `Rota não simulada: ${method} ${path}`);
}

// ViaCEP simulado: os testes não acessam a internet. Outros CEPs respondem como inexistentes.
const viaCep = { '01001000': { cep: '01001-000', logradouro: 'Praça da Sé', complemento: 'lado ímpar', bairro: 'Sé', localidade: 'São Paulo', uf: 'SP' } };

export async function useFakeApi(page, { clock = true } = {}) {
    const db = seed();
    if (clock)
        await page.clock.setFixedTime(now);
    await page.route('https://viacep.com.br/ws/**', async route => {
        const cep = /\/ws\/(\d{8})\/json/.exec(route.request().url())?.[1];
        await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(viaCep[cep] ?? { erro: true }) });
    });
    await page.route('**/dentalflow-api/v1/**', async route => {
        const request = route.request();
        const url = new URL(request.url());
        const path = url.pathname.replace(/^.*\/dentalflow-api\/v1/, '');
        const body = request.postData() ? JSON.parse(request.postData()) : null;
        const reply = result => route.fulfill({ status: result.status, contentType: 'application/json', body: result.body === undefined ? '' : JSON.stringify(result.body) });
        // Sessão como na API real: token de acesso no cabeçalho Bearer e renovação pelo "cookie" (aqui, estado do teste).
        if (path === '/auth/login') {
            const found = db.users.find(item => item.active && item.login === body?.login && item.password === body?.password);
            if (!found)
                return reply(fail(401, 'AUTH003', 'Usuário ou senha inválidos.'));
            db.refreshUser = found;
            return reply(ok(issueSession(db, found)));
        }
        if (path === '/auth/refresh')
            return reply(db.refreshUser ? ok(issueSession(db, db.refreshUser)) : fail(401, 'AUTH005', 'Sua sessão terminou. Entre novamente.'));
        if (path === '/auth/logout') {
            db.refreshUser = null;
            return reply({ status: 204 });
        }
        const [scheme, token] = (request.headers().authorization ?? '').split(' ');
        const user = scheme === 'Bearer' ? db.tokens.get(token) : null;
        if (!user)
            return route.fulfill({ status: 401, body: '' });
        const result = db.extra?.({ method: request.method(), path, body, user, headers: request.headers(), query: url.searchParams })
            ?? handle(db, request.method(), path, url.searchParams, body, user);
        await route.fulfill({ status: result.status, contentType: 'application/json', body: JSON.stringify(result.body) });
    });
    return db;
}

// Escolhe uma opção num campo de busca (Combobox): digita parte do nome e clica na sugestão.
export async function chooseOption(page, label, text, option = text) {
    await page.getByRole('combobox', { name: label }).fill(text);
    await page.getByRole('option', { name: option }).first().click();
}

export async function signIn(page, login = 'ana', route = '/hoje') {
    await page.goto(`./#/entrar?volta=${encodeURIComponent(route)}`);
    await page.getByLabel('Usuário').fill(login);
    await page.getByLabel('Senha', { exact: true }).fill('senha123');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await page.getByRole('heading', { level: 1 }).first().waitFor();
}
