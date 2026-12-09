import { readFileSync } from 'node:fs';
import { expect, test } from './fixtures.js';
import { chooseOption, signIn, useFakeApi } from './fake_api.js';

// Fluxo principal de ponta a ponta: a recepção cadastra a paciente e agenda; a dentista atende e conclui.
// Com VIDEO_DEMO=1 o teste grava um vídeo de cerca de 35 s para apresentação: digita campo a campo, destaca
// cada botão antes do clique, mostra legendas com a etapa e a persona e fecha com a logo sobre o verde da marca.
// Sem a variável, roda no ritmo normal da suíte e nada disso aparece.
const demo = process.env.VIDEO_DEMO === '1';
const size = { width: 1280, height: 720 };
test.use({ viewport: size, video: demo ? { mode: 'on', size } : 'off', launchOptions: demo ? { slowMo: 45 } : {} });

const whiteMark = 'data:image/png;base64,' + readFileSync(new URL('../../scripts/brand/out/export/simbolo_branco.png', import.meta.url)).toString('base64');

// Legenda e destaque sobre a página. A legenda fica no sessionStorage só do teste, para voltar depois de recarregar.
function installOverlay(page) {
    return page.addInitScript(() => {
        const draw = () => {
            const saved = JSON.parse(sessionStorage.getItem('legenda-teste') || 'null');
            let box = document.getElementById('legenda-teste');
            if (!box) {
                box = document.createElement('div');
                box.id = 'legenda-teste';
                box.setAttribute('aria-hidden', 'true');
                box.innerHTML = '<div class="tag">Teste automatizado · Playwright</div><div class="bar"><span class="who"></span><span class="what"></span><span class="step"></span></div>';
                const style = document.createElement('style');
                style.textContent = `
                    #legenda-teste { position: fixed; inset: auto 0 22px 0; z-index: 2147483646; display: grid; justify-items: center; gap: 8px; pointer-events: none; font-family: Figtree, system-ui, sans-serif; }
                    #legenda-teste[hidden] { display: none; }
                    #legenda-teste[data-top] { inset: 14px 0 auto 0; }
                    #legenda-teste .tag { padding: 4px 12px; border-radius: 999px; background: #0D6E66; color: #fff; font: 700 14px/1.4 inherit; letter-spacing: .02em; }
                    #legenda-teste .bar { display: flex; align-items: center; gap: 16px; max-width: 1120px; padding: 14px 22px; border-radius: 16px; background: rgba(15, 23, 27, .9); color: #fff; box-shadow: 0 10px 30px rgba(0,0,0,.3); }
                    #legenda-teste .who { padding: 6px 12px; border-radius: 10px; background: #FFEFC4; color: #4A3300; font: 800 17px/1.2 inherit; white-space: nowrap; }
                    #legenda-teste .what { font: 700 24px/1.25 inherit; }
                    #legenda-teste .step { color: #9FD8D2; font: 700 17px/1 inherit; white-space: nowrap; }
                    #legenda-teste[data-done] .who { background: #CDEFD9; color: #0F4D2B; }
                    #destaque-teste { position: fixed; z-index: 2147483645; pointer-events: none; border: 4px solid #F5B700; border-radius: 14px; box-shadow: 0 0 0 6px rgba(245, 183, 0, .28); }`;
                document.head.append(style);
                document.body.append(box);
            }
            box.hidden = !saved;
            if (saved) {
                box.querySelector('.who').textContent = saved.who;
                box.querySelector('.what').textContent = saved.what;
                box.querySelector('.step').textContent = saved.step ?? '';
                box.toggleAttribute('data-done', Boolean(saved.done));
            }
        };
        window.__legenda = value => { sessionStorage.setItem('legenda-teste', JSON.stringify(value)); draw(); };
        // Anel amarelo em volta do elemento que vai ser usado, para quem assiste saber onde olhar.
        window.__destaque = element => {
            document.getElementById('destaque-teste')?.remove();
            const caption = document.getElementById('legenda-teste');
            if (!element) {
                caption?.removeAttribute('data-top');
                return;
            }
            const ring = Object.assign(document.createElement('div'), { id: 'destaque-teste' });
            document.body.append(ring);
            // Acompanha o elemento a cada quadro, para o anel não ficar para trás quando a tela se mexe.
            const follow = () => {
                if (!ring.isConnected)
                    return;
                const rect = element.getBoundingClientRect();
                Object.assign(ring.style, { left: rect.left - 6 + 'px', top: rect.top - 6 + 'px', width: rect.width + 12 + 'px', height: rect.height + 12 + 'px' });
                // Se o elemento está no rodapé, a legenda sobe enquanto ele está destacado.
                caption?.toggleAttribute('data-top', rect.bottom > innerHeight - 160);
                requestAnimationFrame(follow);
            };
            follow();
        };
        if (document.readyState === 'loading')
            document.addEventListener('DOMContentLoaded', draw);
        else
            draw();
    });
}

const caption = (page, value) => page.evaluate(next => window.__legenda?.(next), value);
// Pausas, destaques e digitação lenta só no vídeo; na suíte nada disso existe.
const pause = (page, ms) => demo ? page.waitForTimeout(ms) : Promise.resolve();

async function point(locator, ms = 450) {
    if (!demo)
        return;
    await locator.scrollIntoViewIfNeeded();
    await locator.evaluate(element => window.__destaque?.(element));
    await locator.page().waitForTimeout(ms);
}

async function click(locator, ms) {
    await point(locator, ms);
    await locator.click();
    if (demo)
        await locator.page().evaluate(() => window.__destaque?.(null)).catch(() => {});
}

async function type(locator, text) {
    if (!demo)
        return locator.fill(text);
    await point(locator, 250);
    await locator.click();
    await locator.pressSequentially(text, { delay: 45 });
    await locator.page().evaluate(() => window.__destaque?.(null));
}

// Fecha os avisos depois de lidos: com o relógio do teste congelado eles não somem sozinhos.
async function readToasts(page, ms = 1200) {
    if (!demo)
        return;
    await page.waitForTimeout(ms);
    for (const close of await page.locator('[data-toast]').getByRole('button', { name: 'Fechar aviso' }).all())
        await close.click().catch(() => {});
}

// Encerramento do vídeo: logo da marca sobre o verde do sistema.
async function closingCard(page) {
    await page.evaluate(mark => {
        const card = document.createElement('div');
        card.setAttribute('aria-hidden', 'true');
        card.innerHTML = `<img src="${mark}" alt="" style="height:150px"><div style="font:800 64px/1 Figtree, system-ui, sans-serif;letter-spacing:-.02em">Dental <span style="color:#AEEADB">Flow</span></div>`;
        Object.assign(card.style, { position: 'fixed', inset: 0, zIndex: 2147483647, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '28px',
            background: '#0D6E66', color: '#fff', opacity: 0, transition: 'opacity .5s ease' });
        document.body.append(card);
        requestAnimationFrame(() => requestAnimationFrame(() => { card.style.opacity = 1; }));
    }, whiteMark);
}

test('fluxo principal: recepção cadastra e agenda, dentista atende e conclui', async ({ page, isMobile }) => {
    test.skip(isMobile, 'o vídeo da apresentação é gravado na tela do computador');
    test.setTimeout(demo ? 120_000 : 45_000);
    const db = await useFakeApi(page);
    await installOverlay(page);

    // 1. Recepção entra e cadastra a paciente nova.
    await page.goto('./#/entrar');
    await caption(page, { who: 'Recepção · Carla', what: 'Entra e cadastra a nova paciente', step: '1 de 3' });
    await pause(page, 700);
    await signIn(page, 'carla', '/pacientes/novo');
    await pause(page, 600);
    await type(page.getByLabel('Nome completo'), 'Maria Eduarda Lopes');
    await type(page.getByLabel('CPF'), '99988877766');
    await type(page.getByLabel('Celular / WhatsApp (opcional)'), '11987654321');
    await type(page.getByLabel('CEP', { exact: true }), '01001000');
    await expect(page.getByLabel('Rua', { exact: true })).toHaveValue('Praça da Sé');
    await point(page.getByLabel('Rua', { exact: true }), 900);
    await type(page.getByLabel('Número'), '120');
    await click(page.getByRole('button', { name: 'Salvar paciente' }));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Maria Eduarda Lopes');
    const patient = db.patients.at(-1);
    expect(patient).toMatchObject({ name: 'Maria Eduarda Lopes', cpf: '999.888.777-66', zipCode: '01001-000', clinicId: 1 });
    await readToasts(page, 800);

    // 2. Recepção agenda a consulta e confirma com a paciente.
    await caption(page, { who: 'Recepção · Carla', what: 'Agenda a consulta e confirma com a paciente', step: '2 de 3' });
    await click(page.getByRole('link', { name: 'Agendar consulta' }), 900);
    await click(page.getByRole('group', { name: 'Dentista' }).getByRole('button', { name: /Dra. Ana/ }));
    await point(page.getByLabel('Procedimento'), 400);
    await chooseOption(page, 'Procedimento', 'limp', /^Limpeza/);
    await pause(page, 400);
    await click(page.getByRole('button', { name: '11:00', exact: true }));
    await click(page.getByRole('button', { name: /^Agendar( consulta)?$/ }));
    const detail = page.getByRole('dialog');
    await expect(detail.getByRole('heading', { name: 'Maria Eduarda Lopes' })).toBeVisible();
    const appointment = db.appointments.at(-1);
    expect(appointment).toMatchObject({ patientId: patient.id, dentistId: 3, procedureId: 2, scheduledAt: '2026-10-28T11:00:00', status: 'AGENDADO' });
    await readToasts(page, 800);
    await click(detail.getByRole('button', { name: 'Confirmar', exact: true }), 800);
    await expect.poll(() => appointment.status).toBe('CONFIRMADO');
    await readToasts(page, 800);

    // 3. A dentista entra, atende e conclui.
    // Fecha a consulta antes de abrir o menu: com a janela aberta, o clique no menu só fecharia a janela.
    await click(detail.getByRole('button', { name: 'Fechar', exact: true }), 300);
    await expect(detail).toBeHidden();
    await click(page.getByRole('button', { name: /menu da conta/ }), 350);
    const signOut = page.getByRole('menuitem', { name: 'Sair' });
    await expect(signOut).toBeVisible();
    await click(signOut, 350);
    await expect(page).toHaveURL(/#\/entrar$/);
    await page.getByLabel('Usuário').waitFor();
    await caption(page, { who: 'Dentista · Dra. Ana', what: 'Atende a paciente e conclui o atendimento', step: '3 de 3' });
    await pause(page, 700);
    await signIn(page, 'ana', '/hoje');
    const row = page.getByRole('list').getByRole('button', { name: /11:00.*Maria Eduarda Lopes/ });
    await click(row, 900);
    const panel = page.getByRole('complementary', { name: 'Consulta selecionada' });
    await expect(panel.getByRole('heading', { name: 'Maria Eduarda Lopes' })).toBeVisible();
    await click(panel.getByRole('button', { name: 'Iniciar atendimento' }), 1100);
    await expect.poll(() => appointment.status).toBe('EM_ATENDIMENTO');
    await readToasts(page, 800);
    await click(panel.getByRole('button', { name: 'Concluir atendimento' }), 1000);
    await expect.poll(() => appointment.status).toBe('CONCLUIDO');
    await expect(panel.getByText('Situação:')).toContainText('Concluído');
    await readToasts(page, 800);

    await caption(page, { who: 'Teste aprovado', what: 'Paciente cadastrada, consulta agendada, confirmada e concluída', step: '✓', done: true });
    await pause(page, 1700);
    if (demo) {
        await closingCard(page);
        await page.waitForTimeout(2400);
    }
});
