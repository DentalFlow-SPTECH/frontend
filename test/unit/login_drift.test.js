import test from 'node:test';
import assert from 'node:assert/strict';
import { bodyTransform, createBodies, driftItems, stepBodies } from '../../src/feature/auth/model/drift.js';

const fixed = () => 0.5;

test('fundo do login começa com um corpo por objeto, nas posições previstas', () => {
    const bodies = createBodies(1000, 800, fixed);
    assert.equal(bodies.length, driftItems.length);
    assert.equal(bodies[0].x, 0.10 * 1000 - 280 / 2);
    assert.equal(bodies[0].y, 0.20 * 800 - 280 / 2);
});

test('objetos andam devagar e mudam de direção aos poucos', () => {
    let bodies = createBodies(1000, 800, fixed);
    const start = bodies.map(body => ({ ...body }));
    for (let frame = 1; frame <= 60; frame++)
        bodies = stepBodies(bodies, 1 / 60, frame / 60, 1000, 800);
    bodies.forEach((body, index) => {
        const moved = Math.hypot(body.x - start[index].x, body.y - start[index].y);
        assert.ok(moved > 0 && moved < 15, `objeto ${index} andou ${moved}px em 1 s`);
        assert.ok(Math.abs(body.angle - start[index].angle) < 0.2);
    });
});

test('um quadro longo (aba em segundo plano) não faz o objeto pular', () => {
    const [body] = createBodies(1000, 800, fixed);
    const [after] = stepBodies([body], 30, 30, 1000, 800);
    assert.ok(Math.hypot(after.x - body.x, after.y - body.y) < 1);
});

test('quem sai por um lado volta pelo lado oposto', () => {
    const [body] = createBodies(1000, 800, fixed);
    const [after] = stepBodies([{ ...body, x: 1041, angle: 0 }], 0.01, 0, 1000, 800);
    assert.ok(after.x < 0);
    assert.match(bodyTransform(after), /^translate\(-?\d+\.\dpx, -?\d+\.\dpx\) rotate\(-?\d+\.\ddeg\)$/);
});
