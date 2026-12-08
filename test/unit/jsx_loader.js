import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { transformWithOxc } from 'vite';

const sourceRoot = new URL('../../src/', import.meta.url).href;

export const compileJsx = (source, filename) => transformWithOxc(source, filename, { jsx: { runtime: 'automatic' }, sourcemap: true });

export async function load(url, context, nextLoad) {
    if (!url.startsWith(sourceRoot))
        return nextLoad(url, context);
    const pathname = new URL(url).pathname;
    if (pathname.endsWith('.module.css')) {
        return { format: 'module', source: 'export default new Proxy({}, { get: (_, name) => name });', shortCircuit: true };
    }
    if (pathname.endsWith('.png')) {
        return { format: 'module', source: `export default ${JSON.stringify(pathname)};`, shortCircuit: true };
    }
    if (!pathname.endsWith('.jsx'))
        return nextLoad(url, context);

    const filename = fileURLToPath(url);
    const source = await readFile(filename, 'utf8');
    const compiled = await compileJsx(source, filename);
    const map = Buffer.from(JSON.stringify(compiled.map)).toString('base64');
    return { format: 'module', source: `${compiled.code}\n//# sourceMappingURL=data:application/json;base64,${map}`, shortCircuit: true };
}
