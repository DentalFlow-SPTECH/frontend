// Cobertura do frontend inteiro (testes unitários + E2E juntos), medida pelo V8 e convertida com os source maps.
// Arquivos de src/ que nenhum teste toca entram com 0%, para o número não ficar inflado.
// Requisito do curso: 50%. O piso fica em 80% (medido: 86,5% em 05/12/2026) para uma regressão não passar despercebida.
export const minimumLines = 80;

export const coverageOptions = {
    name: 'Dental Flow — cobertura do frontend (unitários + E2E)',
    outputDir: './coverage',
    reports: [['console-summary'], ['html'], ['lcovonly'], ['json-summary']],
    // Só o código do projeto: fora dependências do Vite, o cliente de HMR e arquivos de teste.
    entryFilter: entry => /\/src\//.test(entry.url) && !/node_modules|@vite|@react-refresh/.test(entry.url),
    sourceFilter: sourcePath => /\.(js|jsx)$/.test(sourcePath) && !sourcePath.includes('node_modules'),
    // O Vite grava nos source maps só o nome do arquivo ("routes.jsx"); a pasta vem da URL do módulo.
    sourcePath: (sourcePath, info) => {
        const full = !sourcePath.includes('/') && info?.distFile ? `${info.distFile.replace(/[^/]*$/, '')}${sourcePath}` : sourcePath;
        return full.replace(/\\/g, '/').replace(/^.*?(src\/)/, '$1');
    },
    all: { dir: ['./src'], filter: { '**/*.js': true, '**/*.jsx': true } },
    cleanCache: false,
};
