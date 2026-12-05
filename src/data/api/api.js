// Rotas da API (guia de integração de 28/10/2026). Cada chamada devolve somente `data` da resposta.
function resource(http, path) {
    return {
        list: params => http.get(path, { params }),
        get: id => http.get(`${path}/${id}`),
        create: body => http.post(path, body),
        update: (id, body) => http.put(`${path}/${id}`, body),
    };
}

export function createApi(http) {
    return {
        auth: {
            // Rotas de sessão não levam o token de acesso: usam o cookie HttpOnly de renovação.
            login: ({ login, password }) => http.post('/auth/login', { login, password }, { skipAuth: true, signingIn: true }),
            refresh: () => http.renewSession(),
            logout: () => http.post('/auth/logout', null, { skipAuth: true }),
            me: () => http.get('/auth/me'),
        },
        clinic: { get: id => http.get(`/clinic/${id}`), update: (id, body) => http.put(`/clinic/${id}`, body) },
        user: { create: body => http.post('/user', body) },
        dentist: resource(http, '/dentist'),
        procedure: resource(http, '/procedure'),
        patient: resource(http, '/patient'),
        appointment: { ...resource(http, '/appointment'), setStatus: (id, status) => http.patch(`/appointment/${id}/status`, null, { params: { status } }) },
        dashboard: { month: params => http.get('/dashboard', { params }) },
        product: {
            ...resource(http, '/inventory/products'),
            movements: id => http.get(`/inventory/products/${id}/movements`),
            move: (id, body) => http.post(`/inventory/products/${id}/movements`, body),
        },
        equipment: resource(http, '/inventory/equipment'),
        dailyMap: { ...resource(http, '/daily-map'), close: id => http.patch(`/daily-map/${id}/close`) },
    };
}
