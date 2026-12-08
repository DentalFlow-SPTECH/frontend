export const minimumTextScale = 100;
export const maximumTextScale = 200;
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
    return Math.min(maximumTextScale, Math.max(minimumTextScale, current + direction * textScaleStep));
}

export function samePreferences(left, right) {
    return left.textScale === right.textScale && left.theme === right.theme && left.vlibrasEnabled === right.vlibrasEnabled;
}
