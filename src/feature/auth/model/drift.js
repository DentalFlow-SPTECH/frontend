// Movimento "à deriva" do fundo da tela Entrar: cada objeto anda devagar, quase em linha reta,
// e a direção muda aos poucos por um ruído suave. Nada repete um trajeto. Funções puras (sem DOM).

const TAU = Math.PI * 2;
const MARGIN = 40;

// Posição inicial (fração da tela) e profundidade: longe anda mais devagar e fica desfocado na View.
export const driftItems = Object.freeze([
    { kind: 'sage', size: 280, depth: 'mid', at: [0.10, 0.20] },
    { kind: 'sand', size: 140, depth: 'mid', at: [0.24, 0.82] },
    { kind: 'mist', size: 210, depth: 'near', at: [0.84, 0.18] },
    { kind: 'sage', size: 90, depth: 'far', at: [0.72, 0.80] },
    { kind: 'sand', size: 60, depth: 'far', at: [0.40, 0.10] },
    { kind: 'mist', size: 120, depth: 'far', at: [0.93, 0.55] },
    { kind: 'ring', size: 200, depth: 'mid', at: [0.07, 0.62] },
    { kind: 'tooth', size: 110, depth: 'mid', at: [0.30, 0.48] },
]);

const depthSpeed = { far: 0.5, mid: 0.8, near: 1.1 };

export function createBodies(width, height, random = Math.random) {
    const between = (min, max) => min + random() * (max - min);
    return driftItems.map(item => {
        const factor = depthSpeed[item.depth];
        return {
            size: item.size,
            x: item.at[0] * width - item.size / 2,
            y: item.at[1] * height - item.size / 2,
            angle: between(0, TAU),
            speed: between(7, 12) * factor,
            rotation: between(0, 360),
            spin: between(-3, 3) * factor,
            f1: between(0.03, 0.07), f2: between(0.011, 0.025),
            p1: between(0, 9), p2: between(0, 9),
        };
    });
}

// Avança `seconds` a partir do instante `time`. Quem sai por um lado volta pelo oposto.
export function stepBodies(bodies, seconds, time, width, height) {
    const dt = Math.min(0.05, Math.max(0, seconds));
    return bodies.map(body => {
        const turn = (Math.sin(time * body.f1 * TAU + body.p1) + 0.6 * Math.sin(time * body.f2 * TAU + body.p2)) * 0.08 * dt;
        const angle = body.angle + turn;
        let x = body.x + Math.cos(angle) * body.speed * dt;
        let y = body.y + Math.sin(angle) * body.speed * dt;
        if (x > width + MARGIN) x = -body.size - MARGIN;
        else if (x < -body.size - MARGIN) x = width + MARGIN;
        if (y > height + MARGIN) y = -body.size - MARGIN;
        else if (y < -body.size - MARGIN) y = height + MARGIN;
        return { ...body, angle, x, y, rotation: body.rotation + body.spin * dt };
    });
}

export function bodyTransform(body) {
    return `translate(${body.x.toFixed(1)}px, ${body.y.toFixed(1)}px) rotate(${body.rotation.toFixed(1)}deg)`;
}
