import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession, idleLimit, sessionKey } from '../../src/data/session.js';

function memoryStorage() {
    const data = new Map();
    return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)), removeItem: key => data.delete(key), data };
}

// JWT de teste: só o payload importa para o cliente (a assinatura é conferida pela API).
function fakeJwt({ iat = 1_000, ttl = 900, sub = 'ana' } = {}) {
    const part = value => Buffer.from(JSON.stringify(value)).toString('base64url');
    return `${part({ alg: 'HS256' })}.${part({ sub, iat, exp: iat + ttl })}.assinatura`;
}

test('guarda o token só em memória e no armazenamento apenas um marcador sem segredo', () => {
    const storage = memoryStorage();
    let time = 1_000_000;
    const session = createSession({ storage, now: () => time });
    const token = fakeJwt();
    session.start({ accessToken: token, expiresAt: '2026-12-05T12:15:00Z', user: { id: 1, name: 'Dra. Ana' } });
    const saved = storage.data.get(sessionKey);
    assert.ok(!saved.includes(token));
    assert.deepEqual(Object.keys(JSON.parse(saved)).sort(), ['lastActivity', 'user']);
    assert.equal(session.accessToken(), token);

    time += 60_000;
    const reopened = createSession({ storage, now: () => time });
    assert.equal(reopened.user().name, 'Dra. Ana');
    assert.equal(reopened.getSnapshot().restored, true);
    assert.equal(reopened.accessToken(), null);
    assert.equal(reopened.canRenew(), true);
});

test('a validade do token é contada no relógio local, com folga antes de vencer', () => {
    let time = 0;
    const session = createSession({ now: () => time });
    session.start({ accessToken: fakeJwt({ iat: 5_000_000, ttl: 900 }), user: { id: 1 } });
    time += 900_000 - 31_000;
    assert.ok(session.accessToken());
    time += 2_000;
    assert.equal(session.accessToken(), null);
    assert.ok(session.accessToken(0));
    session.renewed({ accessToken: 'nao-e-jwt', user: { id: 1, name: 'Novo nome' } });
    assert.equal(session.user().name, 'Novo nome');
    assert.equal(session.accessToken(), 'nao-e-jwt');
});

test('30 minutos sem uso encerram a sessão; sair apaga o armazenamento', () => {
    const storage = memoryStorage();
    let time = 0;
    const session = createSession({ storage, now: () => time });
    session.start({ accessToken: fakeJwt(), user: { id: 2 } });
    time += 10_000;
    session.touch();
    time += 20_000;
    session.touch();
    assert.equal(JSON.parse(storage.data.get(sessionKey)).lastActivity, 30_000);
    time += idleLimit + 1;
    assert.ok(session.idleFor() > idleLimit);
    const reopened = createSession({ storage, now: () => time });
    assert.equal(reopened.user(), null);
    assert.match(reopened.getSnapshot().notice, /inatividade/);
    assert.equal(storage.data.has(sessionKey), false);

    const active = createSession({ storage, now: () => time });
    active.start({ accessToken: fakeJwt(), user: { id: 2 } });
    active.end('', 'signed_out');
    assert.equal(storage.data.has(sessionKey), false);
    assert.equal(active.accessToken(), null);
    assert.equal(active.idleFor(), 0);
    active.touch();
    active.renewed({ accessToken: fakeJwt(), user: { id: 2 } });
    assert.equal(active.user(), null);
});

test('marcador antigo com login e senha é apagado sem aviso', () => {
    const storage = memoryStorage();
    storage.setItem(sessionKey, JSON.stringify({ token: 'YW5hOnNlbmhhMTIz', user: { id: 1 }, lastActivity: 0 }));
    const session = createSession({ storage, now: () => 1 });
    assert.equal(session.user(), null);
    assert.equal(session.getSnapshot().notice, '');
    assert.equal(storage.data.has(sessionKey), false);
});

test('sem armazenamento disponível a sessão continua só em memória', () => {
    const broken = { getItem() { throw new Error('bloqueado'); }, setItem() { throw new Error('bloqueado'); }, removeItem() { throw new Error('bloqueado'); } };
    const session = createSession({ storage: broken });
    session.start({ accessToken: fakeJwt(), user: { id: 1 } });
    assert.equal(session.user().id, 1);
    let calls = 0;
    const stop = session.subscribe(() => { calls += 1; });
    session.expireForInactivity();
    stop();
    assert.equal(calls, 1);
    assert.match(session.getSnapshot().notice, /inatividade/);
});
