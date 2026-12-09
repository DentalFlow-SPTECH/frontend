import { expect, test } from './fixtures.js';

// Só faz sentido no build servido pelo nginx (CI e executável); no servidor de desenvolvimento não há service worker.
test.use({ serviceWorkers: 'allow' });
test.skip(!process.env.TEST_BASE_URL, 'PWA verificado apenas no build (TEST_BASE_URL)');

test('o sistema pode ser instalado como aplicativo e não guarda dados da API', async ({ page, request }) => {
    const manifest = await request.get('manifest.webmanifest');
    expect(manifest.ok()).toBe(true);
    expect(manifest.headers()['content-type']).toContain('application/manifest+json');
    expect((await manifest.json()).display).toBe('standalone');

    await page.goto('./');
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', /manifest\.webmanifest$/);
    const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
    expect(scope).toMatch(/\/$/);
    await page.reload();
    await page.getByRole('heading', { name: 'Entrar' }).waitFor();
    const cached = await page.evaluate(async () => {
        const urls = [];
        for (const key of await caches.keys())
            for (const item of await (await caches.open(key)).keys())
                urls.push(new URL(item.url).pathname);
        return urls;
    });
    expect(cached.length).toBeGreaterThan(0);
    expect(cached.filter(path => path.includes('dentalflow-api') || path.includes('/libras/'))).toEqual([]);
});
