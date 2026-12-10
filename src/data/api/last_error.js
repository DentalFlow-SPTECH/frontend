// Último erro da API nesta aba, só em memória. Vai anexado ao pedido de ajuda ("422 · PATCH /daily-map/31/close").
// Guarda código, método e rota sem parâmetros: buscas e filtros podem levar nomes de pacientes.
let last = null;

export function rememberError(config, status) {
    if (!config?.url)
        return;
    const path = String(config.url).split('?')[0].replace(/^https?:\/\/[^/]+/, '').replace(/^\/dentalflow-api\/v1/, '');
    last = `${status || 'sem conexão'} · ${String(config.method ?? 'get').toUpperCase()} ${path}`;
}

export function lastError() {
    return last;
}

export function forgetLastError() {
    last = null;
}
