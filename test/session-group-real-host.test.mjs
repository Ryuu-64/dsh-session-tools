import assert from 'node:assert/strict';
import { test } from 'node:test';
import { foldReceipts, messageReceipt } from '../lib/message-receipts.js';
import { readCreationReceipts } from '../lib/session-creation-receipts.js';
import { gate, receiptHost, textChunks, user } from './helpers/message-receipts-host.mjs';
import { executeTool } from './helpers/tool-executor.mjs';

const args = {
  title: 'Release checks',
  tasks: [{ title: 'Installation', prompt: 'Check the installer' }, { title: 'Version', prompt: 'Check the release version' }],
};

test('group launches normal child sessions with exact receipts that replay after a host restart', { timeout: 15000 }, async t => {
  const approvals = [];
  let host = await receiptHost(t, { onApproval: request => { approvals.push(request); return 'allowed-once'; } });
  const parent = await host.create('group-parent');
  const workspace = await host.ctx.workspaceRegistry.create(host.root, 'Release workspace');
  await workspace.attachSession(parent.agent.id);

  const first = gate(), second = gate(), parentReady = Promise.withResolvers();
  t.after(() => { first.release(); second.release(); });
  host.model.tool('session_create_group', args, 'create-group');
  let entered = 0;
  const bothEntered = Promise.withResolvers();
  for (const [hold, answer] of [[first, 'Installer verified'], [second, 'Version verified']]) {
    host.model.scripts.push(async function* (options) {
      if (++entered === 2) bothEntered.resolve();
      await hold.wait(options.signal);
      yield* textChunks(answer);
    });
  }
  host.model.scripts.push(async function* () { parentReady.resolve(); yield* textChunks('Group started'); });
  parent.agent.followup(user('Run two checks in parallel'));

  await parentReady.promise;
  await bothEntered.promise;
  await parent.agent.whenIdle();
  assert.equal(approvals.length, 1);
  assert.match(approvals[0].reason, /start all 2 child sessions/);
  const result = parent.agent.session.snapshotEvents().find(event =>
    event.type === 'tool/result' && event.data.message.source.callId === 'create-group');
  const { parentSessionId, children } = result.data.meta;
  assert.equal(parentSessionId, 'group-parent');
  assert.deepEqual(children.map(child => child.title), ['Installation', 'Version']);
  for (const child of children) {
    const active = host.ctx.agents.get(child.sessionId);
    assert.equal(active.session.header.parentSession, 'group-parent');
    assert.ok(workspace.sessionIds.includes(child.sessionId));
    assert.equal(active.status, 'running');
    assert.equal(active.session.snapshotEvents().filter(e => e.type === 'user/message' && e.data.id === child.messageId).length, 1);
    const task = active.session.snapshotEvents().find(e => e.type === 'user/message' && e.data.id === child.messageId);
    assert.equal(task.data.source.sourceSessionId, 'group-parent');
    assert.equal(task.data.source.tool, 'session_create_group');
  }
  const targets = children.map(({ sessionId, messageId }) => ({ sessionId, messageId }));
  second.release();
  await host.ctx.agents.get(children[1].sessionId).whenIdle();
  const wait = await host.ctx.tools.get('session_wait').execute({ targets, timeoutMs: 1000 }, {});
  assert.equal(wait.results[0].output, 'Version verified');
  assert.deepEqual(wait.pending, [targets[0]]);
  first.release();
  await host.ctx.agents.get(children[0].sessionId).whenIdle();

  await host.ctx.sessionPersistence.flush();
  host = await host.restart();
  const receipts = await readCreationReceipts({ sessionId: parentSessionId, targetIds: targets.map(row => row.sessionId) },
    new AbortController().signal, host.read, async id => {
      const log = await host.read(id);
      const index = foldReceipts(log.events, log.inheritedEventCount);
      return { get: messageId => messageReceipt(index, messageId, log.events) };
    });
  assert.deepEqual(receipts.rows.map(row => [row.prompt, row.reply]), [
    ['Check the installer', 'Installer verified'], ['Check the release version', 'Version verified'],
  ]);
  for (const target of targets) assert.equal(host.ctx.agents.get(target.sessionId), undefined);
});

test('single and grouped sessions share parent membership by default with an explicit ungrouped override', async t => {
  const host = await receiptHost(t);
  const parent = await host.holdCaller();
  const workspace = await host.ctx.workspaceRegistry.create(host.root, 'Review');
  await workspace.attachSession(parent.caller.agent.id);
  for (const [name, input] of [['session_create', args.tasks[0]], ['session_create_group', args]]) {
    const tool = host.ctx.tools.get(name);
    await assert.rejects(tool.execute({ ...input, ungrouped: true, workspacePath: host.root }, parent.exec), /mutually exclusive/);
    for (const ungrouped of [undefined, true]) {
      for (const _ of input.tasks ?? [input]) host.model.text('done');
      const result = await tool.execute(ungrouped ? { ...input, ungrouped } : input, parent.exec);
      for (const { sessionId } of result.children ?? [result]) {
        assert.equal(workspace.sessionIds.includes(sessionId), !ungrouped);
        const child = host.ctx.agents.get(sessionId);
        assert.equal(child.session.header.parentSession, parent.caller.agent.id);
        await child.whenIdle();
      }
    }
  }
  parent.release();
  await parent.caller.agent.whenIdle();
});

test('rejecting the group approval launches no children', { timeout: 15000 }, async t => {
  const host = await receiptHost(t, { onApproval: () => 'rejected' });
  const parent = await host.holdCaller();
  const result = await executeTool(host.ctx, { ...parent.exec, name: 'session_create_group', arguments: args });
  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /declined/);
  assert.equal(host.ctx.agents.list().length, 1);
  parent.release();
  await parent.caller.agent.whenIdle();
});

test('a launch error stays on its own row and neither stops nor repeats successful siblings', { timeout: 15000 }, async t => {
  const host = await receiptHost(t);
  const parent = await host.holdCaller();
  host.model.text('Installer verified');
  host.model.text('Notes verified');
  const group = { tasks: [args.tasks[0], { title: '\u0000', prompt: 'A title the host rejects' },
    { title: 'Notes', prompt: 'Check the release notes' }] };
  const result = await executeTool(host.ctx, { ...parent.exec, name: 'session_create_group', arguments: group });
  assert.equal(result.isError, false);
  const [first, failed, last] = result.meta.children;
  assert.ok(first.messageId);
  assert.ok(last.messageId);
  assert.match(failed.error, /title/i);
  assert.equal(failed.sessionId, undefined);
  for (const target of [first, last]) {
    const child = host.ctx.agents.get(target.sessionId);
    await child.whenIdle();
    assert.equal(child.session.snapshotEvents().filter(e => e.type === 'user/message' && e.data.id === target.messageId).length, 1);
  }
  parent.release();
  await parent.caller.agent.whenIdle();
});
