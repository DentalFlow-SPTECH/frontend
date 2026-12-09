// Service worker do Dental Flow: permite instalar o sistema como aplicativo e abrir a tela sem internet.
// Guarda somente o código da interface (index.html e /assets com hash). Nunca guarda respostas da API,
// dados de pacientes, a página do VLibras nem nada de outro domínio.
const CACHE = 'dentalflow-interface-v1';
const SHELL = new URL('./', self.registration?.scope ?? self.location.href).pathname;
const MAX_ASSETS = 80;

self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.add(SHELL)).catch(() => undefined).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
    event.waitUntil(caches.keys()
        .then(keys => Promise.all(keys.filter(key => key.startsWith('dentalflow-') && key !== CACHE).map(key => caches.delete(key))))
        .then(() => self.clients.claim()));
});

// Exposta para os testes: decide o que o service worker atende. `null` = o navegador segue sozinho.
function strategyFor(request) {
    if (request.method !== 'GET')
        return null;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin || url.pathname.includes('/dentalflow-api/') || url.pathname.includes('/libras/'))
        return null;
    if (request.mode === 'navigate' && request.destination === 'document')
        return 'interface';
    if (url.pathname.includes('/assets/'))
        return 'asset';
    return null;
}
self.strategyFor = strategyFor;

async function trim(cache) {
    const keys = (await cache.keys()).filter(request => new URL(request.url).pathname.includes('/assets/'));
    await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_ASSETS)).map(request => cache.delete(request)));
}

// Tela: sempre da rede (versão nova chega logo); sem internet, a última tela guardada.
async function interfaceFirstFromNetwork(request) {
    const cache = await caches.open(CACHE);
    try {
        const response = await fetch(request);
        if (response.ok)
            await cache.put(SHELL, response.clone());
        return response;
    }
    catch (error) {
        const saved = await cache.match(SHELL);
        if (saved)
            return saved;
        throw error;
    }
}

// Código com hash no nome nunca muda: o guardado vale enquanto existir.
async function assetFromCache(request) {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request);
    if (saved)
        return saved;
    const response = await fetch(request);
    if (response.ok) {
        await cache.put(request, response.clone());
        await trim(cache);
    }
    return response;
}

self.addEventListener('fetch', event => {
    const strategy = strategyFor(event.request);
    if (strategy === 'interface')
        event.respondWith(interfaceFirstFromNetwork(event.request));
    else if (strategy === 'asset')
        event.respondWith(assetFromCache(event.request));
});
