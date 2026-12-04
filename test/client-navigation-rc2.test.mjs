import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clientRc2 } from './helpers/client-rc2.mjs';
const a = 'session-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const b = 'session-bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const tick = () => new Promise(resolve => setImmediate(resolve));

test('send and wait cards open the target from the status and omit receipt text and replies', async t => {
  const h = await clientRc2(t, { ids: [a, b] });
  await h.mountWorkspace();
  const row = key => h.ctx.slots.entriesOfSlot('tool.call.toolview').find(entry => entry.options.key === key);
  const render = (key, block) => {
    const entry = row(key);
    return entry.component({ block, slot: { injected: entry.inject() } }).props.children;
  };
  const receipt = (sessionId, messageStatus, extra = {}) => ({
    kind: 'tool-result', isError: false, meta: { sessionId, messageId: 'receipt-a', messageStatus, ...extra },
    content: [
      { type: 'text', text: `已发送消息\nReceipt: sessionId=${sessionId}, messageId=receipt-a` },
      { type: 'text', text: '这是文字结果。' },
    ],
  });
  assert.equal(render('session_send', { kind: 'tool-call' }), '正在向会话发送消息');
  const sendError = render('session_send', {
    kind: 'tool-result', isError: true, content: [{ type: 'text', text: '目标会话已关闭接收。' }],
  });
  assert.deepEqual(sendError.map(child => child.props.children), ['发送消息时出错', '目标会话已关闭接收。']);

  for (const [key, id, state] of [['session_send', a, 'delivered'], ['session_wait', b, 'turnCompleted']]) {
    const content = render(key, receipt(id, state)).filter(Boolean);
    assert.equal(content.length, 1);
    const [button] = content;
    assert.equal(button.type, 'button');
    assert.equal(button.props.children, '已向会话发送消息');
    button.props.onClick();
    await tick();
    assert.equal(h.ctx.sessions.retainInfo(id).getSnapshot().retainedBy.mainView, 1);
  }
  assert.equal(h.ctx.sessions.retainInfo(a).getSnapshot().referenceCount, 0);
  assert.equal(render('session_send', receipt(a, 'queued'))[0].props.children, '已排队');
  assert.equal(render('session_wait', receipt(a, 'failed'))[0].props.children, '目标会话处理失败');
  assert.equal(render('session_wait', receipt(undefined, 'turnCompleted'))[0].type, 'strong');
  assert.match(render('session_wait', receipt(b, 'delivered', { waitStatus: 'timedOut' }))[1].props.children, /等待超时/);
  h.setLanguage('en');
  assert.equal(render('session_wait', receipt(b, 'turnCompleted'))[0].props.children, 'Sent message to session');
});

test('the retired communication lookup has no dedicated tool card', async t => {
  const h = await clientRc2(t, { ids: [a] });
  assert.ok(!h.ctx.slots.entriesOfSlot('tool.call.toolview').some(entry => entry.options.key === 'session_communication_status'));
});

test('published client bundles own delayed navigation, repeat selection, replacement and unload', async t => {
  const pending = Promise.withResolvers();
  const h = await clientRc2(t, { ids: [a, b], delayed: new Map([[a, pending]]) });
  assert.equal(h.entry(), undefined, 'wait for UIWorkspace service; do not call removed sessions.open');
  const workspace = await h.mountWorkspace();
  assert.ok(h.entry());
  h.click(a);
  const binding = h.ctx.sessions.binding(a);
  assert.equal(binding.session.getSnapshot().openState, 'loading');
  assert.equal(h.ctx.sessions.retainInfo(a).getSnapshot().retainedBy.mainView, 1);
  h.click(a);
  assert.equal(h.ctx.sessions.retainInfo(a).getSnapshot().retainedBy.mainView, 1, 'repeated clicks replace rather than leak a main reference');
  h.click(b);
  await tick();
  assert.equal(h.ctx.sessions.binding(b).session.getSnapshot().openState, 'open');
  assert.equal(h.panel.getSnapshot().selectedPanel, null);
  assert.equal(h.ctx.sessions.retainInfo(a).getSnapshot().referenceCount, 0);
  assert.equal(h.ctx.sessions.retainInfo(b).getSnapshot().retainedBy.mainView, 1);
  pending.resolve(); await tick();
  assert.equal(h.ctx.sessions.retainInfo(a).getSnapshot().referenceCount, 0, 'late history cannot steal selection');
  await h.plugin.dispose();
  assert.equal(h.entry(), undefined);
  assert.equal(h.ctx.sessions.retainInfo(b).getSnapshot().retainedBy.mainView, 1, 'plugin owns no UI reference');
  await workspace.dispose(); await tick();
  assert.equal(h.ctx.sessions.retainInfo(b).getSnapshot().referenceCount, 0);
  assert.deepEqual(h.cancelled, [], 'reading/navigation never cancels an Agent turn');
});

test('two client roots keep independent selections and dispose all streams', async t => {
  const left = await clientRc2(t, { ids: [a, b] });
  const right = await clientRc2(t, { ids: [a, b] });
  await left.mountWorkspace(); await right.mountWorkspace();
  left.click(a); right.click(b); await tick();
  assert.equal(left.ctx.sessions.retainInfo(a).getSnapshot().referenceCount, 1);
  assert.equal(right.ctx.sessions.retainInfo(b).getSnapshot().referenceCount, 1);
  left.click(b); await tick();
  assert.equal(right.ctx.sessions.retainInfo(b).getSnapshot().referenceCount, 1);
  await left.ctx.fiber.dispose(); await right.ctx.fiber.dispose();
  assert.deepEqual([...left.closed].sort(), [...left.opened].sort());
  assert.deepEqual([...right.closed].sort(), [...right.opened].sort());
});

test('failed history remains a failed selected Session, without cancelling work', async t => {
  const h = await clientRc2(t, { ids: [a], rejected: new Set([a]) });
  const workspace = await h.mountWorkspace();
  h.click(a); await tick();
  const snapshot = h.ctx.sessions.binding(a).session.getSnapshot();
  assert.equal(snapshot.openState, 'error');
  assert.equal(snapshot.openError.message, 'Synthetic missing history');
  assert.equal(h.ctx.sessions.retainInfo(a).getSnapshot().retainedBy.mainView, 1);
  await workspace.dispose(); await tick();
  assert.equal(h.entry(), undefined, 'navigation owner unload removes the dependent card');
  assert.equal(h.ctx.sessions.retainInfo(a).getSnapshot().referenceCount, 0);
  assert.deepEqual(h.cancelled, []);
  await h.mountWorkspace();
  assert.ok(h.entry(), 'service reload registers exactly one working card');
});

test('assistant Markdown session links navigate by catalog identity and release their handlers', async t => {
  const document = new EventTarget();
  const h = await clientRc2(t, { ids: [a, b], document });
  const workspace = await h.mountWorkspace();
  h.click(a);

  function activate(href, { assistant = true, type = 'click', ...modifiers } = {}) {
    const row = { matches: () => assistant, closest: () => ({}) };
    const anchor = { getAttribute: () => href, closest: () => row };
    const event = Object.assign(new Event(type, { cancelable: true }), { button: 0, ...modifiers });
    Object.defineProperty(event, 'target', { value: { closest: () => anchor } });
    document.dispatchEvent(event);
    return event.defaultPrevented;
  }

  const prefix = 'https://dsh.invalid/session/';
  const target = prefix + b;
  assert.equal(activate('https://example.com/session/' + b), false);
  assert.equal(activate(target, { assistant: false }), false);
  assert.equal(activate(target, { type: 'auxclick', button: 1 }), true);
  assert.equal(activate(target, { ctrlKey: true }), true);
  assert.equal(activate(prefix + 'missing'), true);
  assert.deepEqual(h.opened, [a]);

  const workspaces = h.ctx.workspaces.list;
  const snapshot = workspaces.getSnapshot();
  workspaces.set({ ...snapshot, archivedSessionIds: [b] });
  assert.equal(activate(target), true);
  assert.deepEqual(h.opened, [a]);

  workspaces.set(snapshot);
  assert.equal(activate(target), true);
  await tick();
  assert.equal(h.ctx.sessions.binding(b).session.getSnapshot().openState, 'open');
  assert.equal(h.ctx.sessions.retainInfo(a).getSnapshot().referenceCount, 0);
  assert.deepEqual(h.opened, [a, b]);
  assert.deepEqual(h.cancelled, []);
  await workspace.dispose();
  assert.equal(activate(target), false, 'unloading navigation removes document listeners');
});
