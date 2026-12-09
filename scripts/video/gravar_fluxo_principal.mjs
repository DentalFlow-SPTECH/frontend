// Grava o vídeo de apresentação do fluxo principal a partir do teste E2E e entrega em MP4.
// Uso: npm run video:fluxo [-- saída.mp4]
// 1. Roda test/e2e/fluxo_principal.spec.js com VIDEO_DEMO=1 (o Playwright grava em WebM).
// 2. Corta o início em branco (até a legenda aparecer) e converte para MP4 H.264 com o gravador do próprio
//    Edge, porque o ffmpeg que vem com o Playwright só gera WebM e o PowerPoint prefere MP4.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const output = resolve(process.argv[2] ?? 'test-results/fluxo_principal.mp4');
const work = mkdtempSync(join(tmpdir(), 'dentalflow-video-'));
const run = spawnSync('npx', ['playwright', 'test', 'test/e2e/fluxo_principal.spec.js', '--project=desktop', '--reporter=line', `--output=${work}`],
    { stdio: 'inherit', shell: true, env: { ...process.env, VIDEO_DEMO: '1' } });
if (run.status !== 0)
    process.exit(run.status ?? 1);

const find = dir => readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? find(path) : name.endsWith('.webm') ? [path] : [];
});
const [webm] = find(work);
const browser = await chromium.launch({ channel: 'msedge', args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
// Página e vídeo na mesma origem: um vídeo aberto como arquivo local bloquearia a leitura dos quadros pelo canvas.
await page.route('http://conversor.localhost/**', route => route.request().url().endsWith('.webm')
    ? route.fulfill({ body: readFileSync(webm), contentType: 'video/webm' })
    : route.fulfill({ body: '<body style="margin:0"><video id="v" src="/video.webm" muted playsinline></video></body>', contentType: 'text/html' }));
await page.goto('http://conversor.localhost/');
const base64 = await page.evaluate(async () => {
    const video = document.getElementById('v');
    await new Promise(done => video.readyState >= 2 ? done() : video.oncanplay = done);
    const canvas = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 });
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const type = 'video/mp4;codecs=avc1.640028';
    const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 6_000_000 });
    const chunks = [];
    recorder.ondataavailable = event => chunks.push(event.data);
    const stopped = new Promise(done => recorder.onstop = done);
    // A gravação começa no primeiro quadro em que a barra escura da legenda aparece no rodapé.
    const captionVisible = () => {
        const pixels = context.getImageData(390, 640, 500, 50).data;
        let dark = 0;
        for (let index = 0; index < pixels.length; index += 4)
            dark += pixels[index] < 60 && pixels[index + 1] < 60 && pixels[index + 2] < 60 ? 1 : 0;
        return dark / (pixels.length / 4) > .5;
    };
    const draw = () => {
        context.drawImage(video, 0, 0, 1280, 720);
        if (recorder.state === 'inactive' && captionVisible())
            recorder.start(1000);
        if (!video.ended)
            video.requestVideoFrameCallback(draw);
    };
    video.requestVideoFrameCallback(draw);
    await video.play();
    await new Promise(done => video.onended = done);
    await new Promise(done => setTimeout(done, 300));
    recorder.stop();
    await stopped;
    const bytes = new Uint8Array(await new Blob(chunks, { type }).arrayBuffer());
    let binary = '';
    for (let index = 0; index < bytes.length; index += 0x8000)
        binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
    return btoa(binary);
});
await browser.close();
writeFileSync(output, Buffer.from(base64, 'base64'));
console.log('Vídeo salvo em ' + output);
