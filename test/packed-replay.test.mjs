import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createUserMessage } from '@deepseek-ai/dsh-llm';
import { realHost } from './helpers/real-host.mjs';
import { resultNode, sessionCard, toolResult } from './helpers/session-card.mjs';

const exec = promisify(execFile);
const npmCommand = process.platform === 'win32' ? process.execPath : 'npm';
const npmPrefix = process.platform === 'win32'
  ? [process.env.npm_execpath ?? join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js')]
  : [];
const execNpm = (args, options) => exec(npmCommand, [...npmPrefix, ...args], options);
const sourceRoot = fileURLToPath(new URL('../', import.meta.url));

// Read only the receipt visible to the model. The durable metadata is checked separately.
function receipt({ messages }, callId) {
  const message = messages.find(m => m.role === 'tool' && m.toolCallId === callId);
  const match = /Receipt: sessionId=([^,]+), messageId=([^,\s]+)/.exec(message?.content[0].text);
  assert.ok(match, `missing receipt for ${callId}`);
  return { sessionId: match[1], messageId: match[2] };
}

test('npm tarball routes both receipts through native tools and replays the creation card', { timeout: 20000 }, async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'session-tools-packed-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const { stdout } = await execNpm(['pack', '--json', '--ignore-scripts', '--pack-destination', root], {
    cwd: sourceRoot, env: { ...process.env, npm_config_cache: join(root, 'npm-cache') },
  });
  const [packed] = JSON.parse(stdout);
  assert.ok(packed.files.some(file => file.path === 'lib/client.js'));
  assert.ok(packed.files.some(file => file.path === 'cordis.patch.yml'));
  assert.ok(!packed.files.some(file => file.path.startsWith('test/')));
  await exec('tar', ['-xzf', join(root, packed.filename), '-C', root]);
  // Host-provided peers remain outside the artifact, exactly as for a plugin
  // install. No source lib is available through this extracted package path.
  await symlink(join(sourceRoot, 'node_modules'), join(root, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
  const pkg = JSON.parse(await readFile(join(root, 'package/package.json'), 'utf8'));
  const entryUrl = pathToFileURL(join(root, 'package', pkg.exports['.'])).href;
  const exported = await import(entryUrl);
  assert.equal('default' in exported, false);
  assert.deepEqual([...exported.inject], ['tools', 'agents', 'sessionTitle', 'workspaceRegistry', 'agentDefaultModel', 'storageDomain']);
  const h = await realHost(t, { pluginPath: entryUrl });
  assert.equal(h.loader.unwrapExports(exported).apply, exported.apply);
  h.ctx.on('approval/request', () => 'allowed-once');
  const title = 'Discuss session-11111111-1111-1111-1111-111111111111';
  h.model.tool('session_create', { prompt: 'synthetic packed child', title, wait: true }, 'create');
  h.model.text('packed child answer');
  h.model.tool('session_send', options => ({
    sessionId: receipt(options, 'create').sessionId, message: 'packed follow-up', wait: true,
  }), 'send');
  h.model.text('packed follow-up answer');
  // Both turns have finished. Looking up only the latest reply would fail the first wait.
  h.model.tool('session_wait', options => receipt(options, 'create'), 'wait-create');
  h.model.tool('session_wait', options => receipt(options, 'send'), 'wait-send');
  h.model.text('packed caller answer');
  const caller = await h.createAgent('packed-caller');
  caller.agent.followup(createUserMessage({ source: { kind: 'user' }, content: [{ type: 'text', text: 'packed test' }] }));
  await caller.agent.whenIdle();
  const childId = (await h.ctx.sessionPersistence.list()).find(row => row.header.id !== 'packed-caller').header.id;
  await caller.dispose();
  const reader = await h.ctx.sessionPersistence.open('packed-caller', 'read');
  let events;
  try { events = (await reader.read()).events; } finally { await reader.close(); }
  const results = events.filter(event => event.type === 'tool/result');
  assert.deepEqual(results.map(event => event.data.message.source.callId), ['create', 'send', 'wait-create', 'wait-send']);
  const [resultEvent, sent, firstWait, secondWait] = results;
  assert.equal(resultEvent.data.meta.title, title);
  assert.notEqual(resultEvent.data.meta.messageId, sent.data.meta.messageId);
  for (const [original, waited, reply] of [
    [resultEvent, firstWait, 'packed child answer'],
    [sent, secondWait, 'packed follow-up answer'],
  ]) {
    assert.ok(original.data.meta.messageId);
    assert.equal(waited.data.meta.messageId, original.data.meta.messageId);
    assert.equal(waited.data.meta.turn, original.data.meta.turn);
    for (const event of [original, waited]) {
      const { meta } = event.data;
      assert.equal(meta.sessionId, childId);
      assert.equal(meta.messageStatus, 'turnCompleted');
      assert.equal(meta.waitStatus, 'completed');
      assert.equal(meta.turnEndKind, 'completed');
      const result = toolResult(event);
      assert.notEqual(result.isError, true);
      assert.match(result.content[0].text, new RegExp(childId));
      assert.deepEqual(result.content.slice(1).map(block => block.text), [reply]);
    }
  }
  const card = await sessionCard(t, { path: join(root, 'package', pkg.exports['./client']) });
  const { html, button } = card.render(resultNode(resultEvent));
  assert.match(html, /已创建会话/);
  assert.match(html, new RegExp(childId));
  assert.doesNotMatch(html, /disabled=""/);
  button.props.onClick();
  button.props.onClick();
  assert.deepEqual(card.opened, [childId, childId]);
  const legacy = card.render({ ...resultNode(resultEvent), meta: undefined });
  assert.equal(legacy.button, undefined);
  assert.match(legacy.html, /Created session:/);
  assert.deepEqual(card.opened, [childId, childId], 'legacy text alone must not navigate');
});
