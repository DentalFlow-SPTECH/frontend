export const minimumTextScale = 100;
// Acima de 150% o layout de computador não comporta os textos; para mais, o zoom do navegador.
export const maximumTextScale = 150;
const textScaleStep = 25;

export const themes = [
    { value: 'LIGHT', label: 'Claro' },
    { value: 'DARK', label: 'Escuro' },
    { value: 'CONTRAST', label: 'Alto contraste' },
];

export const defaultPreferences = Object.freeze({
    textScale: minimumTextScale, theme: themes[0].value, vlibrasEnabled: false,
});

export function changeTextScale(current, direction) {
    return limitTextScale(current + direction * textScaleStep);
}

export function limitTextScale(value) {
    return Math.min(maximumTextScale, Math.max(minimumTextScale, value));
}

export function samePreferences(left, right) {
    return left.textScale === right.textScale && left.theme === right.theme && left.vlibrasEnabled === right.vlibrasEnabled;
}
