import { useEffect, useId, useRef } from 'react';
import { bodyTransform, createBodies, driftItems, stepBodies } from '../model/drift.js';
import styles from './login.module.css';

const stillQuery = '(prefers-reduced-motion: reduce), (forced-colors: active), (max-width: 899px)';

// Fundo decorativo da tela Entrar. Fica parado para quem pede menos movimento e some no celular
// e no alto contraste (CSS). requestAnimationFrame já pausa sozinho com a aba em segundo plano.
export function LoginBackdrop() {
    const sceneRef = useRef(null);
    const gradientId = useId().replace(/:/g, '');

    useEffect(() => {
        const scene = sceneRef.current;
        if (!scene)
            return undefined;
        const nodes = [...scene.children];
        let size = { width: scene.clientWidth, height: scene.clientHeight };
        let bodies = createBodies(size.width, size.height);
        const paint = () => bodies.forEach((body, index) => { nodes[index].style.transform = bodyTransform(body); });
        paint();
        const still = window.matchMedia(stillQuery);
        let frame = 0;
        let last = 0;
        let elapsed = 0;
        const tick = now => {
            const seconds = last ? (now - last) / 1000 : 0;
            last = now;
            elapsed += seconds;
            bodies = stepBodies(bodies, seconds, elapsed, size.width, size.height);
            paint();
            frame = requestAnimationFrame(tick);
        };
        const start = () => {
            cancelAnimationFrame(frame);
            last = 0;
            if (!still.matches)
                frame = requestAnimationFrame(tick);
        };
        const resize = () => { size = { width: scene.clientWidth, height: scene.clientHeight }; };
        start();
        still.addEventListener('change', start);
        window.addEventListener('resize', resize);
        return () => {
            cancelAnimationFrame(frame);
            still.removeEventListener('change', start);
            window.removeEventListener('resize', resize);
        };
    }, []);

    return <div ref={sceneRef} className={styles.backdrop} aria-hidden="true">
        {driftItems.map((item, index) => item.kind === 'tooth'
            ? <svg key={index} className={`${styles.drifter} ${styles[item.depth]}`} viewBox="0 0 100 110" focusable="false" style={{ width: item.size, height: item.size * 1.1 }}>
                <defs>
                    <radialGradient id={gradientId} cx="35%" cy="28%" r="80%">
                        <stop offset="0" stopColor="var(--drift-tooth-light)"/>
                        <stop offset=".5" stopColor="var(--drift-tooth-mid)"/>
                        <stop offset="1" stopColor="var(--drift-tooth-dark)"/>
                    </radialGradient>
                </defs>
                <path fill={`url(#${gradientId})`} d="M50 16c-8-9-24-12-34-4C4 22 8 44 15 60c4 10 5 22 7 34 2 10 12 12 15 2l5-18c2-7 14-7 16 0l5 18c3 10 13 8 15-2 2-12 3-24 7-34 7-16 11-38-1-48-10-8-26-5-34 4z"/>
            </svg>
            : <span key={index} className={`${styles.drifter} ${styles[item.kind]} ${styles[item.depth]}`} style={{ width: item.size, height: item.size }}/>)}
    </div>;
}
