/** Select the newer exact SDK in a disposable test checkout. */
import { readFile, writeFile, rm } from 'node:fs/promises';

const version = process.argv[2];
if (!['0.2.1-rc.2', '0.2.2-rc.1', '0.2.2-rc.3', '0.2.2-rc.5', '0.3.0-rc.1', '0.3.0-rc.2'].includes(version)) throw new Error('Unknown alternate test baseline');
const [line] = version.split('-');
const { cordis, schemastery, plugins } = {
  '0.2.1': { cordis: '4.0.5', schemastery: '3.18.5', plugins: { group: '1.0.5', include: '1.0.10', loader: '1.0.6' } },
  '0.2.2': { cordis: '4.1.0', schemastery: '3.19.0', plugins: { group: '1.1.0', include: '1.1.0', loader: '1.1.0' } },
  '0.3.0': { cordis: '4.2.0', schemastery: '3.20.0', plugins: { group: '1.2.0', include: '1.2.0', loader: '1.2.0' } },
}[line];
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
for (const dependencies of [pkg.devDependencies, pkg.overrides]) {
  for (const name of Object.keys(dependencies)) {
    if (name.startsWith('@deepseek-ai/dsh-')) dependencies[name] = version;
  }
  for (const [name, pin] of Object.entries(plugins)) {
    dependencies['@deepseek-ai/cordis-plugin-' + name] = pin;
  }
}
pkg.devDependencies['@deepseek-ai/cordis'] = cordis;
pkg.devDependencies['@deepseek-ai/schemastery'] = schemastery;
if (line === '0.3.0') {
  delete pkg.overrides['@deepseek-ai/dsh-invariants'];
  delete pkg.overrides['@deepseek-ai/dsh-code-runtime'];
  for (const name of ['app-boot', 'tool-registry-native', 'session-data-persisted', 'session-store', 'session-projection-cache']) {
    pkg.devDependencies[`@deepseek-ai/dsh-${name}`] = version;
  }
} else if (line === '0.2.2') {
  // 0.2.1 still executes native tools inside dsh-tools.
  pkg.devDependencies['@deepseek-ai/dsh-tool-executor-native'] = version;
}
await writeFile('package.json', JSON.stringify(pkg, null, 2) + '\n');
await rm('package-lock.json', { force: true });
