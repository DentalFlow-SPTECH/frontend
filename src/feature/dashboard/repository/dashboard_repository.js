// Painel mensal (somente DENTISTA). A clínica vem da autenticação; `dentistId` filtra um dentista.
export function createDashboardRepository({ api, lookups }) {
    return {
        overview: ({ year, month, dentistId }) => api.dashboard.overview({ year, month, dentistId: dentistId || undefined }),
        recall: (offset, limit) => api.dashboard.recall({ offset, limit }),
        dentists: () => lookups.dentists(),
    };
}
