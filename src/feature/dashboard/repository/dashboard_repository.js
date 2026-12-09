// Painel mensal da clínica autenticada. `dentistId` filtra um dentista.
export function createDashboardRepository({ api, lookups }) {
    return {
        overview: ({ year, month, dentistId }) => api.dashboard.overview({ year, month, dentistId: dentistId || undefined }),
        recall: (offset, limit) => api.dashboard.recall({ offset, limit }),
        dentists: () => lookups.dentists(),
        backupStatus: () => api.dashboard.backupStatus(),
        // Agenda do mês para o mapa de calor (a API aceita até 31 dias por consulta).
        appointments: ({ from, to, dentistId }) => api.appointment.list({ from, to, dentistId: dentistId || undefined }),
    };
}
