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
            me: () => http.get('/auth/me', { globalScope: true }),
            changePassword: body => http.put('/auth/password', body, { globalScope: true }),
            preferences: () => http.get('/auth/preferences', { globalScope: true }),
            updatePreferences: body => http.put('/auth/preferences', body, { globalScope: true }),
        },
        clinic: {
            ...resource(http, '/clinic'),
            members: (id, params) => http.get(`/clinic/${id}/members`, { params }),
            grant: (id, userId, dentistId) => http.put(`/clinic/${id}/members/${userId}`, { dentistId }),
            revoke: (id, userId) => http.delete(`/clinic/${id}/members/${userId}`),
        },
        user: {
            ...resource(http, '/user'),
            setActive: (id, active) => http.patch(`/user/${id}/status`, null, { params: { active } }),
            permissions: id => http.get(`/user/${id}/permissions`),
            updatePermissions: (id, permissions) => http.put(`/user/${id}/permissions`, { permissions }),
        },
        dentist: {
            ...resource(http, '/dentist'),
            forClinic: id => http.get('/dentist', { params: { clinicId: id }, clinicScopeOverride: id }),
            schedule: (id, params) => http.get(`/dentist/${id}/schedule`, { params }),
            saveHours: (id, hours) => http.put(`/dentist/${id}/work-hours`, hours),
            block: (id, block) => http.post(`/dentist/${id}/blocks`, block),
            unblock: (id, blockId) => http.delete(`/dentist/${id}/blocks/${blockId}`),
            performance: (id, params) => http.get(`/dentist/${id}/performance`, { params }),
        },
        procedure: resource(http, '/procedure'),
        patient: {
            ...resource(http, '/patient'),
            history: id => http.get('/patient/' + id + '/history'),
            setActive: (id, active) => http.patch('/patient/' + id + '/status', null, { params: { active } }),
        },
        appointment: { ...resource(http, '/appointment'), setStatus: (id, status) => http.patch(`/appointment/${id}/status`, null, { params: { status } }) },
        dashboard: {
            overview: params => http.get('/dashboard/overview', { params }), recall: params => http.get('/dashboard/recall', { params }),
            clinics: params => http.get('/dashboard/clinics', { params, globalScope: true }),
            backupStatus: () => http.get('/dashboard/backup-status'),
        },
        insuranceClaim: {
            ...resource(http, '/insurance-claims'),
            eligible: params => http.get('/insurance-claims/eligible', { params }),
            summary: params => http.get('/insurance-claims/summary', { params }),
            clinics: params => http.get('/insurance-claims/clinics', { params, globalScope: true }),
            event: (id, body) => http.post(`/insurance-claims/${id}/events`, body),
        },
        product: {
            ...resource(http, '/inventory/products'),
            movements: id => http.get(`/inventory/products/${id}/movements`),
            move: (id, body) => http.post(`/inventory/products/${id}/movements`, body),
        },
        equipment: resource(http, '/inventory/equipment'),
        dailyMap: { ...resource(http, '/daily-map'), close: id => http.patch(`/daily-map/${id}/close`) },
        system: {
            overview: hours => http.get('/system/overview', { params: { hours } }),
            backups: () => http.get('/system/backups'),
            download: name => http.get(`/system/backups/${encodeURIComponent(name)}/download`, { responseType: 'blob' }),
            restore: (name, confirmation) => http.post(`/system/backups/${encodeURIComponent(name)}/restore`, { confirmation }),
            audit: params => http.get('/system/audit', { params }),
            people: search => http.get('/system/people', { params: { search } }),
            sessions: offset => http.get('/system/sessions', { params: { offset } }),
            closeSessions: userId => http.delete(`/system/sessions/${userId}`),
            saveSchedule: body => http.put('/system/backups/schedule', body),
            rehearse: () => http.post('/system/backups/rehearsal'),
            supportQueue: status => http.get('/system/support', { params: { status } }),
            supportTicket: id => http.get(`/system/support/${id}`),
            supportReply: (id, text) => http.post(`/system/support/${id}/messages`, { text }),
            supportResolve: id => http.post(`/system/support/${id}/resolve`),
        },
        // "Preciso de ajuda": pedidos da própria pessoa na clínica selecionada.
        support: {
            mine: () => http.get('/support/tickets'),
            open: body => http.post('/support/tickets', body),
            get: id => http.get(`/support/tickets/${id}`),
            reply: (id, text) => http.post(`/support/tickets/${id}/messages`, { text }),
        },
    };
}
