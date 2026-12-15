import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, writeFile, mkdir, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const exec = promisify(execFile);
const npmCommand = process.platform === 'win32' ? process.execPath : 'npm';
const npmPrefix = process.platform === 'win32'
  ? [process.env.npm_execpath ?? join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js')]
  : [];
const execNpm = (args, options) => exec(npmCommand, [...npmPrefix, ...args], options);
const sourceRoot = fileURLToPath(new URL('../', import.meta.url));

test('clean npm consumer installs the packed artifact without peer bypass or source links', { timeout: 120000 }, async t => {
  const root = await mkdtemp(join(tmpdir(), 'session-tools-installed-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const env = { ...process.env, npm_config_cache: process.env.npm_config_cache ?? join(sourceRoot, 'node_modules/.cache/npm') };
  const pkg = JSON.parse(await readFile(join(sourceRoot, 'package.json'), 'utf8'));
  const { stdout } = await execNpm(['pack', '--json', '--ignore-scripts', '--pack-destination', root], { cwd: sourceRoot, env });
  const [packed] = JSON.parse(stdout);
  await writeFile(join(root, 'package.json'), JSON.stringify({ name: 'installed-plugin-regression', private: true, type: 'module',
    // Pin the consumer's host SDK. These are host dependencies, not bundled
    // plugin code; npm must resolve the plugin's published peer contract.
    dependencies: { ...pkg.devDependencies, [pkg.name]: `file:${join(root, packed.filename)}` }, overrides: pkg.overrides,
  }));
  await execNpm(['install', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: root, env, maxBuffer: 4 * 1024 * 1024 });
  await execNpm(['ls', '--all'], { cwd: root, env, maxBuffer: 4 * 1024 * 1024 });
  const installed = JSON.parse(await readFile(join(root, 'node_modules/@ryuu-64/dsh-session-tools/package.json'), 'utf8'));
  assert.deepEqual(installed.peerDependencies, pkg.peerDependencies);
  assert.equal(installed.engines.dsh, pkg.engines.dsh);
  const baseline = pkg.devDependencies['@deepseek-ai/dsh-agent'];
  assert.ok(installed.engines.dsh.split(' || ').includes(baseline));
  for (const [name, range] of Object.entries(installed.peerDependencies)) {
    if (name.startsWith('@deepseek-ai/dsh-')) assert.ok(range.split(' || ').includes(baseline), name);
  }
  if (baseline.startsWith('0.3.')) {
    const { evaluatePluginCompatibility, getDshRuntimeVersion } = await import('@deepseek-ai/dsh-app-boot');
    assert.equal(getDshRuntimeVersion(), baseline);
    // The host checks engines.dsh first. Exercise the fallback peer path separately.
    const peersOnly = { ...installed, engines: {} };
    for (const version of ['0.2.0-rc.2', '0.2.1-rc.2', '0.2.2-rc.1', '0.2.2-rc.3', '0.2.2-rc.5', '0.3.0-rc.1', '0.3.0-rc.2']) {
      assert.equal(evaluatePluginCompatibility(installed, {}, version), undefined, `engines: ${version}`);
      assert.equal(evaluatePluginCompatibility(peersOnly, {}, version), undefined, `peers: ${version}`);
    }
    for (const version of ['0.2.1-rc.1', '0.2.2-rc.2', '0.3.0-rc.3']) {
      assert.ok(evaluatePluginCompatibility(installed, {}, version), `unexpected engine match: ${version}`);
      assert.ok(evaluatePluginCompatibility(peersOnly, {}, version), `unexpected peer match: ${version}`);
    }
  }
  assert.ok(installed.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-workspace'));
  assert.ok(!installed.dsh.client.inject.includes('@deepseek-ai/dsh-client-runtime'));
  await mkdir(join(root, 'test/helpers'), { recursive: true });
  for (const file of ['real-host.mjs', 'installed-probe.mjs', 'client-rc2.mjs', 'tool-executor.mjs']) await copyFile(join(sourceRoot, 'test/helpers', file), join(root, 'test/helpers', file));
  const childEnv = { ...env };
  delete childEnv.NODE_TEST_CONTEXT;
  const probe = await exec(process.execPath, ['--test', '--test-reporter=tap', 'test/helpers/installed-probe.mjs'], { cwd: root, env: childEnv });
  assert.match(probe.stdout, /pass 1/);
});
