import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clientRc2 } from './helpers/client-rc2.mjs';
const a = 'session-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const b = 'session-bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const tick = () => new Promise(resolve => setImmediate(resolve));

test('send and wait rows name the actual target and keep navigation separate from status', async t => {
  const h = await clientRc2(t, { ids: [a, b] });
  await h.mountWorkspace();
  const row = key => h.ctx.slots.entriesOfSlot('tool.call.toolview').find(entry => entry.options.key === key);
  const render = (key, block, archived = false, observed) => {
    const entry = row(key);
    const titles = { [a]: '报价审核', [b]: '发布检查' };
    const useTarget = id => ({ session: titles[id] ? { title: titles[id] } : undefined, archived, observed });
    const element = entry.component({ block, useDisclosure: () => ({ expanded: false }) });
    return element.type({ ...element.props, useTarget }).props;
  };
  const receipt = (sessionId, messageStatus, extra = {}) => ({
    kind: 'tool-result', isError: false, meta: { sessionId, messageId: 'receipt-a', messageStatus, ...extra },
    content: [
      { type: 'text', text: `已发送消息\nReceipt: sessionId=${sessionId}, messageId=receipt-a` },
      { type: 'text', text: '这是文字结果。' },
    ],
  });
  const sending = render('session_send', { argsRaw: JSON.stringify({ sessionId: a }) });
  assert.equal(sending.heading, '正在发送消息');
  assert.equal(sending.running, true);
  assert.equal(sending.summary.props.children, '报价审核');
  const sendError = render('session_send', {
    kind: 'tool-result', isError: true, call: { argsRaw: JSON.stringify({ sessionId: b }) },
    content: [{ type: 'text', text: '目标会话已关闭接收。' }],
  });
  assert.equal(sendError.heading, '发送消息时出错');
  assert.equal(sendError.detail, '目标会话已关闭接收。');
  assert.equal(sendError.summary.props.children, '发布检查');

  for (const [key, id, state, status, title] of [
    ['session_send', a, 'delivered', '已提交消息', '报价审核'],
    ['session_wait', b, 'turnCompleted', '会话已处理消息', '发布检查'],
  ]) {
    const header = render(key, { ...receipt(id, state), call: { argsRaw: '{"sessionId":"other"}' } });
    assert.equal(header.heading, status);
    assert.equal(header.detail, undefined);
    const button = header.summary;
    assert.equal(button.type, 'button');
    assert.equal(button.props.children, title);
    assert.equal(button.props['aria-label'], `打开会话「${title}」`);
    button.props.onClick();
    await tick();
    assert.equal(h.ctx.sessions.retainInfo(id).getSnapshot().retainedBy.mainView, 1);
  }
  assert.equal(h.ctx.sessions.retainInfo(a).getSnapshot().referenceCount, 0);
  assert.equal(render('session_send', receipt(a, 'queued')).heading, '已排队');
  assert.match(render('session_send', receipt(a, 'queued', { delivery: 'queue' })).heading, /排到下一轮/);
  assert.match(render('session_send', receipt(a, 'queued', { delivery: 'steer' })).heading, /下一步前插入/);
  assert.equal(render('session_send', receipt(a, 'delivered'), true, 'blocked').heading, '目标会话已阻止处理');
  assert.equal(render('session_send', receipt(a, 'queued'), false, 'turnCompleted').heading, '会话已处理消息');
  assert.equal(render('session_send', receipt(a, 'turnCompleted'), true, 'blocked').heading, '会话已处理消息');
  assert.match(render('session_send', receipt(a, 'blocked', { waited: true })).heading, /阻止处理/);
  assert.equal(render('session_wait', receipt(a, 'failed')).heading, '目标会话处理失败');
  assert.equal(render('session_wait', receipt(undefined, 'turnCompleted')).summary, undefined);
  assert.match(render('session_wait', receipt(b, 'delivered', { waitStatus: 'timedOut' })).detail, /等待超时/);
  const archived = render('session_send', receipt(a, 'delivered'), true).summary;
  assert.equal(archived.type, 'span');
  assert.equal(archived.props.children, '报价审核（已归档）');
  const unavailable = render('session_send', receipt('removed', 'delivered')).summary;
  assert.equal(unavailable.type, 'span');
  assert.equal(unavailable.props.children, 'removed');
  h.setLanguage('en');
  assert.equal(render('session_wait', receipt(b, 'turnCompleted')).heading, 'Session processed the message');
});

test('goals name their target and searches show the returned count while retaining details', async t => {
  const h = await clientRc2(t, { ids: [a] });
  await h.mountWorkspace();
  const row = key => h.ctx.slots.entriesOfSlot('tool.call.toolview').find(entry => entry.options.key === key).component;
  const content = [{ type: 'text', text: 'stored tool output' }];
  const useDisclosure = () => ({ expanded: false });
  const saved = row('session_goal')({ block: { kind: 'tool-result', meta: { sessionId: a, action: 'pause' }, content }, useDisclosure });
  const header = saved.type({ ...saved.props, useTarget: () => ({ session: { title: '报价核对' } }) }).props;
  assert.equal(header.heading, '暂停持续目标');
  assert.equal(header.summary.props.children, '报价核对');
  assert.equal(header.detail, 'stored tool output');
  header.summary.props.onClick();
  await tick();
  assert.equal(h.ctx.sessions.retainInfo(a).getSnapshot().retainedBy.mainView, 1);

  const oldGoal = row('session_goal')({ block: { kind: 'tool-result', call: { argsRaw: JSON.stringify({ sessionId: a, action: 'get' }) }, content }, useDisclosure });
  assert.equal(oldGoal.type({ ...oldGoal.props, useTarget: () => ({}) }).props.heading, '查看持续目标');
  const list = row('list_sessions')({ block: { kind: 'tool-result', meta: { count: 0 }, content }, useDisclosure }).props;
  assert.equal(list.heading, '查找会话');
  assert.equal(list.summary.props.children, '0 条结果');
  assert.equal(list.detail, 'stored tool output');
});

test('one send-and-wait renders its saved heading and steps, while separate calls retain their own rows', async t => {
  const h = await clientRc2(t, { ids: [a] });
  await h.mountWorkspace();
  const render = (key, block) => {
    const entry = h.ctx.slots.entriesOfSlot('tool.call.toolview').find(item => item.options.key === key);
    const element = entry.component({ block, useDisclosure: () => ({ expanded: false }) });
    return element.type({ ...element.props, useTarget: () => ({ session: { title: 'Windows 核验' } }) }).props;
  };
  const stepText = detail => detail.props.children.map(step => step.props.children[1].props.children[0]);
  const meta = { sessionId: a, messageId: 'same-message', messageStatus: 'turnCompleted' };
  const pending = render('session_send', { argsRaw: JSON.stringify({ sessionId: a, wait: true, summary: '  排查首次启动卡顿 ' }) });
  assert.equal(pending.heading, '排查首次启动卡顿');
  assert.equal(pending.summary.props.children, 'Windows 核验');
  assert.deepEqual(Array.from(stepText(pending.detail)), ['发送消息', '发送后等待目标会话处理']);

  const combined = render('session_send', { kind: 'tool-result', meta: { ...meta, waited: true, summary: '排查首次启动卡顿' },
    call: { argsRaw: '{"summary":"ignored"}' } });
  assert.equal(combined.heading, '排查首次启动卡顿');
  assert.deepEqual(Array.from(stepText(combined.detail)), ['已发送消息', '会话已处理消息']);
  combined.summary.props.onClick();
  await tick();
  assert.equal(h.ctx.sessions.retainInfo(a).getSnapshot().retainedBy.mainView, 1);

  const timeout = render('session_send', { kind: 'tool-result', meta: { ...meta, messageStatus: 'queued', waitStatus: 'timedOut' } });
  assert.equal(timeout.heading, '发送并等待');
  assert.deepEqual(Array.from(stepText(timeout.detail)), ['已排队', '等待超时']);
  const send = render('session_send', { kind: 'tool-result', meta: { ...meta, messageStatus: 'delivered' } });
  const wait = render('session_wait', { kind: 'tool-result', meta: { ...meta, waitStatus: 'completed' } });
  assert.equal(send.heading, '已提交消息');
  assert.equal(wait.heading, '会话已处理消息');
  assert.equal(send.detail, undefined);
  assert.equal(wait.detail, undefined);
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
