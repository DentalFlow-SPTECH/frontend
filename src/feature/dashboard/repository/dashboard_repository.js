// Painel mensal da clínica autenticada. `dentistId` filtra um dentista.
export function createDashboardRepository({ api, lookups }) {
    return {
        overview: ({ year, month, dentistId }) => api.dashboard.overview({ year, month, dentistId: dentistId || undefined }),
        recall: (offset, limit) => api.dashboard.recall({ offset, limit }),
        dentists: () => lookups.dentists(),
        backupStatus: () => api.dashboard.backupStatus(),
    };
}
