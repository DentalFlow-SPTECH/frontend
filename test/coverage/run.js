// Mede a suíte unitária ou a cobertura combinada com E2E, conforme o comando, e verifica o piso de linhas.
import { spawnSync } from 'node:child_process';
import { readdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { CoverageReport } from 'monocart-coverage-reports';
import { coverageOptions, minimumLines } from './options.js';

const unitOnly = process.argv[2] === '--unit-only';
const outputDir = unitOnly ? 'coverage/unitarios' : 'coverage';
const unitDir = resolve(outputDir, '.v8-unit');
rmSync(outputDir, { recursive: true, force: true });

function run(args, env) {
    const result = spawnSync(process.execPath, args, { stdio: 'inherit', env: { ...process.env, ...env } });
    if (result.status !== 0) {
        console.error(`\nFalhou: node ${args.join(' ')}`);
        process.exit(result.status ?? 1);
    }
}

const unitFiles = readdirSync('test/unit').filter(name => name.endsWith('.test.js')).map(name => `test/unit/${name}`);
run(['--import', './test/unit/register_jsx.js', '--experimental-test-module-mocks', '--test', ...unitFiles], { NODE_V8_COVERAGE: unitDir });
if (!unitOnly)
    run([resolve('node_modules/@playwright/test/cli.js'), 'test', ...process.argv.slice(2)], { COVERAGE: '1' });

const report = new CoverageReport(unitOnly ? { ...coverageOptions, name: 'Dental Flow — cobertura unitária do frontend', outputDir } : coverageOptions);
await report.addFromDir(unitDir);
const results = await report.generate();
const lines = results.summary.lines.pct;
const minimum = unitOnly ? 50 : minimumLines;
console.log(`\nLinhas cobertas: ${lines}% (mínimo ${minimum}%). Relatório: ${outputDir}/index.html`);
if (!(lines >= minimum)) {
    console.error('Cobertura abaixo do mínimo.');
    process.exit(1);
}
