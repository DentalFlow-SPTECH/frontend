import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Carrega public/sw.js num contexto isolado, com um `self` mínimo, e devolve o que ele registrou.
function loadWorker() {
    const handlers = {};
    const self = {
        location: new URL('https://clinica.example/app/sw.js'),
        registration: { scope: 'https://clinica.example/app/' },
        addEventListener: (type, handler) => { handlers[type] = handler; },
    };
    vm.runInNewContext(readFileSync('public/sw.js', 'utf8'), { self, URL, caches: {}, fetch: () => Promise.reject(new Error('sem rede')) });
    return { self, handlers };
}

const request = (url, extra = {}) => ({ url, method: 'GET', mode: 'cors', destination: '', ...extra });

test('service worker só atende a tela e o código com hash do próprio site', () => {
    const { self } = loadWorker();
    assert.equal(self.strategyFor(request('https://clinica.example/app/#/agenda', { mode: 'navigate', destination: 'document' })), 'interface');
    assert.equal(self.strategyFor(request('https://clinica.example/app/assets/index-abc123.js')), 'asset');
});

test('service worker nunca guarda API, VLibras, outros domínios nem envios', () => {
    const { self } = loadWorker();
    assert.equal(self.strategyFor(request('https://clinica.example/dentalflow-api/v1/patient')), null);
    assert.equal(self.strategyFor(request('https://clinica.example/app/dentalflow-api/v1/auth/me')), null);
    assert.equal(self.strategyFor(request('https://clinica.example/app/libras/index.html', { mode: 'navigate', destination: 'iframe' })), null);
    assert.equal(self.strategyFor(request('https://viacep.com.br/ws/01001000/json/')), null);
    assert.equal(self.strategyFor(request('https://clinica.example/app/assets/x.js', { method: 'POST' })), null);
    assert.equal(self.strategyFor(request('https://clinica.example/app/favicon-32.png')), null);
});

test('pedido da API passa direto, sem resposta do service worker', () => {
    const { handlers } = loadWorker();
    let answered = false;
    handlers.fetch({ request: request('https://clinica.example/dentalflow-api/v1/patient'), respondWith: () => { answered = true; } });
    assert.equal(answered, false);
});

test('manifesto permite instalar como aplicativo, com ícones e escopo relativos', () => {
    const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'));
    assert.equal(manifest.display, 'standalone');
    assert.equal(manifest.start_url, './');
    assert.ok(manifest.icons.some(icon => icon.sizes === '192x192'));
    assert.ok(manifest.icons.some(icon => icon.sizes === '512x512' && icon.purpose === 'maskable'));
});
