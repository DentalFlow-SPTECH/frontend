import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, createHttpClient, toApiError } from '../../src/data/api/http_client.js';
import { createApi } from '../../src/data/api/api.js';
import { createSession } from '../../src/data/session.js';
import { createAuthRepository } from '../../src/feature/auth/repository/auth_repository.js';

// Adapter falso do axios: registra a requisição e responde como a API.
function fakeAdapter(handler) {
    const calls = [];
    const adapter = async config => {
        calls.push(config);
        const { status, data } = handler(config);
        const response = { data, status, statusText: '', headers: {}, config, request: {} };
        if (status >= 400) {
            const error = new Error(`Request failed with status code ${status}`);
            error.response = response;
            error.config = config;
            throw error;
        }
        return response;
    };
    return { adapter, calls };
}

function fakeJwt(ttl = 900) {
    const part = value => Buffer.from(JSON.stringify(value)).toString('base64url');
    return `${part({ alg: 'HS256' })}.${part({ iat: 1, exp: 1 + ttl })}.x`;
}
const wrap = data => ({ status: 200, data: { status: 200, message: 'ok', data, timestamp: '' } });

test('envia o token Bearer em todas as chamadas e devolve somente `data`', async () => {
    const session = createSession();
    const token = fakeJwt();
    session.start({ accessToken: token, user: { id: 1, clinicId: 1 } });
    const { adapter, calls } = fakeAdapter(() => wrap([{ id: 3 }]));
    const api = createApi(createHttpClient({ session, adapter, baseURL: '/api' }));
    const dentists = await api.dentist.list({ clinicId: 1 });
    assert.deepEqual(dentists, [{ id: 3 }]);
    assert.equal(calls[0].headers.Authorization, `Bearer ${token}`);
    assert.equal(calls[0].auth, undefined);
    assert.equal(calls[0].headers['X-Requested-With'], 'XMLHttpRequest');
    assert.deepEqual(calls[0].params, { clinicId: 1 });
});

test('PATCH de situação usa query string e não tem corpo', async () => {
    const { adapter, calls } = fakeAdapter(() => ({ status: 200, data: { data: { id: 9, status: 'CONFIRMADO' } } }));
    const api = createApi(createHttpClient({ adapter, baseURL: '/api' }));
    await api.appointment.setStatus(9, 'CONFIRMADO');
    assert.equal(calls[0].method, 'patch');
    assert.equal(calls[0].url, '/appointment/9/status');
    assert.deepEqual(calls[0].params, { status: 'CONFIRMADO' });
    assert.equal(calls[0].headers.Authorization, undefined);
});

test('entrar manda login e senha no corpo, sem token, e 401 no login não encerra nada', async () => {
    let expired = 0;
    const session = createSession();
    const { adapter, calls } = fakeAdapter(config => (JSON.parse(config.data).password === 'senha123'
        ? wrap({ accessToken: fakeJwt(), tokenType: 'Bearer', user: { id: 1, name: 'Dra. Ana' } })
        : { status: 401, data: { code: 'AUTH003', status: 401, message: 'Usuário ou senha inválidos.' } }));
    const api = createApi(createHttpClient({ session, onUnauthorized: () => { expired += 1; }, adapter, baseURL: '/api' }));
    const auth = createAuthRepository({ api, session, lookups: { invalidate() {} } });
    await assert.rejects(auth.signIn('ana', 'errada'), error => error.status === 401 && error.code === 'AUTH003');
    assert.equal(expired, 0);
    const user = await auth.signIn(' ANA ', 'senha123');
    assert.equal(user.name, 'Dra. Ana');
    assert.equal(calls[1].url, '/auth/login');
    assert.deepEqual(JSON.parse(calls[1].data), { login: 'ana', password: 'senha123' });
    assert.equal(calls[1].headers.Authorization, undefined);
    assert.ok(session.accessToken());
});

test('429 no login traz a mensagem de bloqueio da API', async () => {
    const { adapter } = fakeAdapter(() => ({ status: 429, data: { code: 'AUTH004', status: 429, message: 'Muitas tentativas de entrada. Aguarde alguns minutos e tente de novo.' } }));
    const api = createApi(createHttpClient({ session: createSession(), adapter, baseURL: '/api' }));
    await assert.rejects(api.auth.login({ login: 'ana', password: 'x' }), error => error.status === 429 && /Muitas tentativas/.test(error.message));
});

test('token vencido é renovado uma única vez para chamadas simultâneas', async () => {
    let time = 0;
    const session = createSession({ now: () => time });
    session.start({ accessToken: fakeJwt(60), user: { id: 1 } });
    time += 60_000;
    const fresh = fakeJwt();
    const { adapter, calls } = fakeAdapter(config => (config.url === '/auth/refresh'
        ? wrap({ accessToken: fresh, user: { id: 1, name: 'Renovada' } })
        : wrap({ ok: true })));
    const api = createApi(createHttpClient({ session, adapter, baseURL: '/api' }));
    await Promise.all([api.patient.list(), api.dentist.list(), api.procedure.list()]);
    const refreshes = calls.filter(call => call.url === '/auth/refresh');
    assert.equal(refreshes.length, 1);
    assert.equal(refreshes[0].headers.Authorization, undefined);
    assert.equal(refreshes[0].headers['X-Requested-With'], 'XMLHttpRequest');
    assert.ok(calls.filter(call => call.url !== '/auth/refresh').every(call => call.headers.Authorization === `Bearer ${fresh}`));
    assert.equal(session.user().name, 'Renovada');
});

test('401 no meio do uso renova e repete a chamada; se a renovação falhar, encerra a sessão uma vez', async () => {
    const session = createSession();
    session.start({ accessToken: fakeJwt(), user: { id: 1 } });
    const fresh = fakeJwt(901);
    let refuseRefresh = false;
    let expired = 0;
    const { adapter, calls } = fakeAdapter(config => {
        if (config.url === '/auth/refresh')
            return refuseRefresh ? { status: 401, data: { code: 'AUTH005', status: 401, message: 'Sua sessão terminou.' } } : wrap({ accessToken: fresh, user: { id: 1 } });
        return config.headers.Authorization === `Bearer ${fresh}` ? wrap([{ id: 1 }]) : { status: 401, data: '' };
    });
    const api = createApi(createHttpClient({ session, onUnauthorized: () => { expired += 1; session.end('Sua sessão terminou.'); }, adapter, baseURL: '/api' }));
    assert.deepEqual(await api.patient.list(), [{ id: 1 }]);
    assert.deepEqual(calls.map(call => call.url), ['/patient', '/auth/refresh', '/patient']);
    assert.equal(expired, 0);

    session.start({ accessToken: fakeJwt(), user: { id: 1 } });
    refuseRefresh = true;
    await assert.rejects(api.patient.list(), error => error.status === 401);
    assert.equal(expired, 1);
    assert.equal(session.user(), null);
});

test('a repetição recusada de novo encerra a sessão sem renovar em laço', async () => {
    const session = createSession();
    session.start({ accessToken: fakeJwt(), user: { id: 1 } });
    let expired = 0;
    const { adapter, calls } = fakeAdapter(config => (config.url === '/auth/refresh' ? wrap({ accessToken: fakeJwt(), user: { id: 1 } }) : { status: 401, data: '' }));
    const api = createApi(createHttpClient({ session, onUnauthorized: () => { expired += 1; }, adapter, baseURL: '/api' }));
    await assert.rejects(api.dentist.list(), error => error.status === 401);
    assert.equal(calls.filter(call => call.url === '/auth/refresh').length, 1);
    assert.equal(expired, 1);
});

test('sessão reaberta pede token novo antes da primeira chamada; sem rede não encerra', async () => {
    const storage = new Map();
    const memory = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
    createSession({ storage: memory }).start({ accessToken: fakeJwt(), user: { id: 1, name: 'Dra. Ana' } });
    const session = createSession({ storage: memory });
    let offline = true;
    let expired = 0;
    const adapter = async config => {
        if (offline) {
            const error = new Error('Network Error');
            error.config = config;
            throw error;
        }
        return { data: { data: config.url === '/auth/refresh' ? { accessToken: fakeJwt(), user: { id: 1, name: 'Dra. Ana' } } : [] }, status: 200, headers: {}, config };
    };
    const api = createApi(createHttpClient({ session, onUnauthorized: () => { expired += 1; }, adapter, baseURL: '/api' }));
    const auth = createAuthRepository({ api, session, lookups: { invalidate() {} } });
    await auth.revalidate();
    assert.equal(session.user().name, 'Dra. Ana');
    await assert.rejects(api.patient.list(), error => error.code === 'NETWORK');
    assert.equal(expired, 0);
    offline = false;
    await auth.revalidate();
    assert.equal(session.getSnapshot().restored, false);
    assert.ok(session.accessToken());
    await auth.revalidate();
});

test('renovação recusada no F5 volta para Entrar; sair e inatividade revogam o cookie', async () => {
    const storage = new Map();
    const memory = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
    createSession({ storage: memory }).start({ accessToken: fakeJwt(), user: { id: 1 } });
    let time = Date.now();
    const session = createSession({ storage: memory, now: () => time });
    let invalidated = 0;
    const { adapter, calls } = fakeAdapter(config => (config.url === '/auth/refresh'
        ? { status: 401, data: { code: 'AUTH005', status: 401, message: 'x' } }
        : config.url === '/auth/login' ? wrap({ accessToken: fakeJwt(), user: { id: 1 } }) : { status: 204, data: '' }));
    const api = createApi(createHttpClient({ session, adapter, baseURL: '/api' }));
    const auth = createAuthRepository({ api, session, lookups: { invalidate() { invalidated += 1; } } });
    await auth.revalidate();
    assert.equal(session.user(), null);
    assert.match(session.getSnapshot().notice, /sessão terminou/);

    await auth.signIn('ana', 'senha123');
    assert.equal(auth.activity(), true);
    auth.checkIdle();
    assert.ok(session.user());
    time += 31 * 60 * 1000;
    assert.equal(auth.activity(), false);
    assert.equal(session.user(), null);
    await auth.signIn('ana', 'senha123');
    time += 31 * 60 * 1000;
    auth.checkIdle();
    assert.equal(session.user(), null);
    await auth.signIn('ana', 'senha123');
    auth.signOut();
    assert.equal(session.getSnapshot().reason, 'signed_out');
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(calls.filter(call => call.url === '/auth/logout').length, 3);
    assert.ok(invalidated >= 5);
});

test('erros seguem o formato ApiError com mensagens próprias para 401/403/5xx', () => {
    const business = toApiError({ response: { status: 422, data: { code: 'BSN001', status: 422, message: 'Já existe um paciente cadastrado com este CPF na mesma clínica.' } } });
    assert.ok(business instanceof ApiError);
    assert.equal(business.code, 'BSN001');
    assert.match(business.message, /CPF/);
    assert.equal(toApiError({ response: { status: 403, data: { code: 'AUTH002', message: 'Acesso n�o permitido' } } }).message, 'Seu perfil não tem acesso a esta área.');
    assert.equal(toApiError({ response: { status: 500, data: { code: 'DTBS001', message: 'SQL error' } } }).message, 'Algo deu errado do nosso lado. Tente de novo em instantes.');
    assert.equal(toApiError(new Error('Network Error')).code, 'NETWORK');
});
