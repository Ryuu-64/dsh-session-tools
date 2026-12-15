import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { chooseLaunch } from '../lib/task-launch.js';
import { communicationPermissions } from '../lib/communication-permissions.js';
import { gate, receiptHost, textChunks, user } from './helpers/message-receipts-host.mjs';

const tasks = ['First', 'Second'].map((title, index) => ({ index, title, prompt: 'Check ' + title }));
const questions = choices => ({
  async ask({ questions, agent, signal }) {
    assert.ok(agent);
    assert.ok(signal);
    return { answers: questions.map(({ id, options }, i) => ({ id, selected: [options[choices[i]]?.label] })) };
  },
});

test('suggested tasks preserve original indices, destination choices, and opt-in continuation', async () => {
  const choose = choices => chooseLaunch({
    get: () => choices && questions(choices), workspaceRegistry: { list: () => [{ title: 'Work', path: '/work' }] },
  }, { agent: {}, signal: new AbortController().signal }, tasks, { cwd: '/home' });
  assert.deepEqual(await choose([0, 0, 0]), { tasks, destination: undefined, wakeParent: false });
  assert.deepEqual(await choose([1, 0, 1]), { runHere: true });
  assert.deepEqual(await choose([3, 2, 1]), { tasks: [tasks[1]], destination: { workspacePath: '/work' }, wakeParent: true });
  assert.deepEqual((await choose([2, 1, 0])).destination, { ungrouped: true });
  await assert.rejects(choose([9, 0, 0]), /Nothing started/);
  await assert.rejects(choose(null), /Nothing started/);
});

const args = { askBeforeStart: true, tasks: tasks.map(({ title, prompt }) => ({ title, prompt })) };
test('choosing here creates no children and never asks for write permission', async t => {
  let approvals = 0;
  const h = await receiptHost(t, { onApproval: () => { approvals++; return 'rejected'; } });
  h.ctx.provide('userQuestions', questions([1, 0, 0]));
  const parent = await h.holdCaller();
  const result = await h.ctx.tools.get('session_create_group').execute(args, parent.exec);
  assert.equal(result.runHere, true);
  assert.deepEqual(result.children, []);
  assert.equal(h.ctx.agents.list().length, 1);
  assert.equal(approvals, 0);
  parent.release();
  await parent.caller.agent.whenIdle();
});

for (const choice of ['once', 'archived', 'disabled', 'new turn', 'receive off', 'child send off']) {
  test(`optional parent continuation: ${choice}`, { timeout: 12000 }, async t => {
    const h = await receiptHost(t);
    h.ctx.provide('userQuestions', questions([0, 0, choice === 'disabled' ? 0 : 1]));
    const caller = await h.holdCaller();
    const parent = caller.caller.agent;
    h.model.text('Private answer 1');
    const hold = gate();
    t.after(() => hold.release());
    h.model.scripts.push(async function* (options) { await hold.wait(options.signal); yield* textChunks('Private answer 2'); });
    const result = await h.ctx.tools.get('session_create_group').execute(args, caller.exec);
    assert.equal(result.children.length, 2);
    assert.equal(!!result.wakeParent, choice !== 'disabled');
    h.model.text('Summary');
    caller.release();
    await parent.whenIdle();
    if (choice === 'archived') await h.ctx.workspaceRegistry.archiveSession(parent.id);
    if (choice === 'new turn') {
      parent.followup(user('Another task'));
      await parent.whenIdle();
    }
    if (choice === 'receive off' || choice === 'child send off') {
      const permissions = communicationPermissions(h.ctx, () => ({ send: true, receive: true }));
      const target = choice === 'receive off' ? parent.id : result.children[0].sessionId;
      const resultOfChange = await permissions.set(target, { send: choice !== 'child send off', receive: choice !== 'receive off' }, 0);
      assert.equal(resultOfChange.status, 'saved');
    }
    hold.release();
    for (const child of result.children) await h.ctx.agents.get(child.sessionId).whenIdle();
    const messages = () => parent.session.snapshotEvents().filter(e => e.type === 'user/message' && e.data.source.form === 'completion');
    for (let i = 0; choice === 'once' && !messages().length && i < 50; i++) await delay(20);
    await delay(60);
    await parent.whenIdle();
    assert.equal(messages().length, choice === 'once' ? 1 : 0);
    if (choice === 'once') {
      const text = messages()[0].data.content[0].text;
      for (const child of result.children) assert.ok(text.includes(child.messageId));
      assert.doesNotMatch(text, /Private answer/);
    }
  });
}
