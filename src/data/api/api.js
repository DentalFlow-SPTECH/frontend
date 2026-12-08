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
            changePassword: body => http.put('/auth/password', body),
            preferences: () => http.get('/auth/preferences'),
            updatePreferences: body => http.put('/auth/preferences', body),
        },
        clinic: { get: id => http.get(`/clinic/${id}`), update: (id, body) => http.put(`/clinic/${id}`, body) },
        user: {
            ...resource(http, '/user'),
            setActive: (id, active) => http.patch(`/user/${id}/status`, null, { params: { active } }),
            permissions: id => http.get(`/user/${id}/permissions`),
            updatePermissions: (id, permissions) => http.put(`/user/${id}/permissions`, { permissions }),
        },
        dentist: resource(http, '/dentist'),
        procedure: resource(http, '/procedure'),
        patient: {
            ...resource(http, '/patient'),
            history: id => http.get('/patient/' + id + '/history'),
            setActive: (id, active) => http.patch('/patient/' + id + '/status', null, { params: { active } }),
        },
        appointment: { ...resource(http, '/appointment'), setStatus: (id, status) => http.patch(`/appointment/${id}/status`, null, { params: { status } }) },
        dashboard: { overview: params => http.get('/dashboard/overview', { params }), recall: params => http.get('/dashboard/recall', { params }) },
        insuranceClaim: {
            ...resource(http, '/insurance-claims'),
            eligible: params => http.get('/insurance-claims/eligible', { params }),
            summary: params => http.get('/insurance-claims/summary', { params }),
            event: (id, body) => http.post(`/insurance-claims/${id}/events`, body),
        },
        product: {
            ...resource(http, '/inventory/products'),
            movements: id => http.get(`/inventory/products/${id}/movements`),
            move: (id, body) => http.post(`/inventory/products/${id}/movements`, body),
        },
        equipment: resource(http, '/inventory/equipment'),
        dailyMap: { ...resource(http, '/daily-map'), close: id => http.patch(`/daily-map/${id}/close`) },
    };
}
