// npm run coverage: roda os unitários e os E2E com cobertura ligada, junta tudo e falha abaixo do mínimo de linhas.
import { spawnSync } from 'node:child_process';
import { readdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { CoverageReport } from 'monocart-coverage-reports';
import { coverageOptions, minimumLines } from './options.js';

const unitDir = resolve('coverage/.v8-unit');
rmSync('coverage', { recursive: true, force: true });

function run(args, env) {
    const result = spawnSync(process.execPath, args, { stdio: 'inherit', env: { ...process.env, ...env } });
    if (result.status !== 0) {
        console.error(`\nFalhou: node ${args.join(' ')}`);
        process.exit(result.status ?? 1);
    }
}

const unitFiles = readdirSync('test/unit').filter(name => name.endsWith('.test.js')).map(name => `test/unit/${name}`);
run(['--test', ...unitFiles], { NODE_V8_COVERAGE: unitDir });
run([resolve('node_modules/@playwright/test/cli.js'), 'test', ...process.argv.slice(2)], { COVERAGE: '1' });

const report = new CoverageReport(coverageOptions);
await report.addFromDir(unitDir);
const results = await report.generate();
const lines = results.summary.lines.pct;
console.log(`\nLinhas cobertas: ${lines}% (mínimo ${minimumLines}%). Relatório: coverage/index.html`);
if (!(lines >= minimumLines)) {
    console.error('Cobertura abaixo do mínimo.');
    process.exit(1);
}
