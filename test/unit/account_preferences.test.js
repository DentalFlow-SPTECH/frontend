import { test } from 'node:test';
import { equal } from 'node:assert/strict';
import { changeTextScale, defaultPreferences, limitTextScale, samePreferences } from '../../src/feature/account/model/account_preferences.js';

test('a ampliação do texto respeita os limites e avança em passos de 25%', () => {
    equal(changeTextScale(100, -1), 100);
    equal(changeTextScale(100, 1), 125);
    equal(changeTextScale(150, -1), 125);
    equal(changeTextScale(150, 1), 150);
});

test('valores antigos acima de 150% passam a 150%', () => {
    equal(limitTextScale(200), 150);
    equal(limitTextScale(175), 150);
    equal(limitTextScale(50), 100);
    equal(changeTextScale(200, -1), 150);
});

test('alterar apenas o tema ou o VLibras já distingue a preferência do padrão', () => {
    equal(samePreferences(defaultPreferences, { ...defaultPreferences }), true);
    equal(samePreferences(defaultPreferences, { ...defaultPreferences, textScale: 125 }), false);
    equal(samePreferences(defaultPreferences, { ...defaultPreferences, theme: 'DARK' }), false);
    equal(samePreferences(defaultPreferences, { ...defaultPreferences, vlibrasEnabled: true }), false);
});
