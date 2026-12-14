/** Select the newer exact SDK in a disposable test checkout. */
import { readFile, writeFile, rm } from 'node:fs/promises';

const version = process.argv[2];
if (!['0.2.2-rc.3', '0.2.2-rc.5', '0.3.0-rc.1', '0.3.0-rc.2'].includes(version)) throw new Error('Unknown alternate test baseline');
const isV03 = version.startsWith('0.3.');

const pkg = JSON.parse(await readFile('package.json', 'utf8'));
for (const dependencies of [pkg.devDependencies, pkg.overrides]) {
  for (const name of Object.keys(dependencies)) {
    if (name.startsWith('@deepseek-ai/dsh-')) dependencies[name] = version;
    if (name.startsWith('@deepseek-ai/cordis-plugin-')) dependencies[name] = isV03 ? '1.2.0' : '1.1.0';
  }
}
pkg.devDependencies['@deepseek-ai/cordis'] = isV03 ? '4.2.0' : '4.1.0';
pkg.devDependencies['@deepseek-ai/schemastery'] = isV03 ? '3.20.0' : '3.19.0';
if (isV03) {
  delete pkg.overrides['@deepseek-ai/dsh-invariants'];
  delete pkg.overrides['@deepseek-ai/dsh-code-runtime'];
  for (const name of ['app-boot', 'tool-registry-native', 'session-data-persisted', 'session-store', 'session-projection-cache']) {
    pkg.devDependencies[`@deepseek-ai/dsh-${name}`] = version;
  }
} else {
  pkg.devDependencies['@deepseek-ai/dsh-tool-executor-native'] = version;
}
await writeFile('package.json', JSON.stringify(pkg, null, 2) + '\n');
await rm('package-lock.json', { force: true });
