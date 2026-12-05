import { expect, test as base } from '@playwright/test';
import { CoverageReport } from 'monocart-coverage-reports';
import { coverageOptions } from '../coverage/options.js';

// Com COVERAGE=1 (npm run coverage) cada teste grava a cobertura de JavaScript da página; sem isso, nada muda.
export const test = base.extend({
    autoCoverage: [async ({ page, browserName }, use) => {
        const enabled = process.env.COVERAGE === '1' && browserName === 'chromium';
        if (enabled)
            await page.coverage.startJSCoverage({ resetOnNavigation: false });
        await use();
        if (enabled) {
            const coverage = await page.coverage.stopJSCoverage().catch(() => null);
            // Teste pulado no meio (test.skip) não deixa cobertura para somar.
            if (Array.isArray(coverage) && coverage.length)
                await new CoverageReport(coverageOptions).add(coverage);
        }
    }, { auto: true }],
});

export { expect };
