import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { Alert, StatusPill, StepTrack } from '../../src/component/ui/display.jsx';

test('alerta de erro é anunciado e status compacto mantém o rótulo para leitura assistiva', () => {
    const markup = renderToStaticMarkup(createElement(MemoryRouter, null,
        createElement(Alert, { tone: 'danger', title: 'Falha ao confirmar' }, 'Tente de novo.'),
        createElement(StatusPill, { status: 'FALTOU', compact: true }),
    ));
    assert.match(markup, /role="alert".*Falha ao confirmar.*Tente de novo/);
    assert.match(markup, /class="sr-only">Faltou<\/span>/);
});

test('etapas anunciam a etapa atual e a próxima ação', () => {
    const steps = [{ value: 'open', label: 'Aberto' }, { value: 'checked', label: 'Conferido' }, { value: 'closed', label: 'Fechado' }];
    const markup = renderToStaticMarkup(createElement(StepTrack, { steps, current: 'checked' }));
    assert.match(markup, /aria-current="step"[^>]*>.*?Conferido<\/li>/);
    assert.match(markup, /data-state="next"[^>]*>.*?Fechado.*?próximo passo/);
});
