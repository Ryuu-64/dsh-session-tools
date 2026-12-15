import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sessionCard } from './helpers/session-card.mjs';

const target = 'session-22222222-2222-2222-2222-222222222222';
const decoy = 'session-11111111-1111-1111-1111-111111111111';
const settled = (meta, text = `Created session: Discuss ${decoy} · ${target} (ungrouped)`) => ({
  kind: 'tool-result', isError: false, content: [{ type: 'text', text }], meta,
});

for (const title of [`Discuss ${decoy}`, `${decoy} and ${target}`, `line one\n${decoy}\n<&> " · end`, 'same title']) {
  test(`only durable metadata chooses the target: ${JSON.stringify(title)}`, async t => {
    const card = await sessionCard(t);
    const { button, html } = card.render(settled({ sessionId: target, title }));
    assert.equal(button.props['data-session-tools-target'], target);
    assert.equal(button.props.children, title);
    assert.match(html, /已创建会话/);
    assert.doesNotMatch(html, /<code\b|复制会话 ID/);
    button.props.onClick();
    button.props.onClick();
    assert.deepEqual(card.opened, [target, target], 'repeated clicks keep the same identity');
    assert.deepEqual(card.errors, []);
  });
}

test('identical titles with different IDs remain separate targets', async t => {
  const card = await sessionCard(t);
  for (const sessionId of [target, decoy]) card.render(settled({ sessionId, title: 'same title' })).button.props.onClick();
  assert.deepEqual(card.opened, [target, decoy]);
});

test('the title is optional display data, never a requirement for navigation', async t => {
  const card = await sessionCard(t);
  for (const title of [undefined, '', '   ', 42]) {
    const { button } = card.render(settled({ sessionId: target, title }));
    assert.equal(button.props.children, '未命名');
    button.props.onClick();
  }
  assert.deepEqual(card.opened, [target, target, target, target]);
});

test('creation has one titled activity row and reports first-message exceptions without a second receipt', async t => {
  const card = await sessionCard(t);
  const { html, button } = card.render(settled({ sessionId: target, title: '报价核对', messageId: 'first', messageStatus: 'turnCompleted' }));
  assert.match(html, /已创建会话/);
  assert.doesNotMatch(html, /已向会话发送消息/);
  assert.equal((html.match(/<button\b/g) ?? []).length, 1);
  assert.doesNotMatch(html, new RegExp(`>${target}<`));
  assert.equal(button.props.children, '报价核对');
  const timeout = card.render(settled({ sessionId: target, title: '报价核对', messageStatus: 'delivered', waitStatus: 'timedOut' }));
  assert.match(timeout.html, /已创建会话（等待超时）/);
  const queued = card.render(settled({ sessionId: target, title: '报价核对', messageStatus: 'queued' }));
  assert.match(queued.html, /首条消息 · 已排队/);
});

test('even a legacy receipt containing only one ID is text, not proof of identity', async t => {
  const card = await sessionCard(t);
  const text = `Created session: ${target} (ungrouped)`;
  const view = card.render(settled(undefined, text));
  assert.equal(view.button, undefined);
  assert.ok(view.html.includes(text));
});

test('creation exposes the host trajectory shortcut only on an expanded, dispatched call', async t => {
  const card = await sessionCard(t);
  const result = settled({ sessionId: target, title: '报价核对' });
  const inspect = () => {};
  const button = /<button[^>]*class="dsh-session-tools-tool-inspect"[^>]*><svg><\/svg>查看<\/button>/;
  assert.match(card.render(result, { inspect }).html, button);
  assert.doesNotMatch(card.render(result).html, button);
  assert.doesNotMatch(card.render(result, { inspect, useDisclosure: () => ({ expanded: false }) }).html, button);
  assert.doesNotMatch(card.render({ name: 'session_create', phase: 'preparing' }, { inspect }).html, button);
});

test('a parallel session group exposes inspection only in its independently expanded call details', async t => {
  const card = await sessionCard(t);
  const result = {
    ...settled({ parentSessionId: decoy, title: '发布前检查', children: [
      { title: '安装验证', sessionId: target, messageStatus: 'turnCompleted' },
      { title: '通知验证', error: '无法投递' },
    ] }, '调度完成'),
    call: { argsRaw: '{"title":"发布前检查"}' },
  };
  const render = (...expanded) => card.renderGroup(result, {
    useDisclosure: () => ({ expanded: expanded.shift() }),
    inspect: () => {},
  });
  const collapsed = render(false);
  assert.match(collapsed, /发布前检查/);
  assert.match(collapsed, /已启动 1\/2 · 1 项启动失败/);
  assert.doesNotMatch(collapsed, /调用详情|首轮|安装验证|查看/);

  const group = render(true, false);
  assert.match(group, /调用详情.*安装验证.*已完成.*通知验证.*启动失败.*无法投递/);
  assert.doesNotMatch(group, /调度完成|查看/);

  const details = render(true, true);
  assert.match(details, /调用详情.*参数.*输出.*调度完成.*查看.*安装验证/s);
  assert.equal((details.match(/class="dsh-session-tools-tool-inspect"/g) ?? []).length, 1);
  assert.doesNotMatch(card.renderGroup(result, { useDisclosure: () => ({ expanded: true }) }), /查看/);
});

test('collapsed group distinguishes launch failures, cancellation and first-turn failure', async t => {
  const card = await sessionCard(t);
  const collapsed = children => card.renderGroup(settled({ parentSessionId: decoy, children }),
    { useDisclosure: () => ({ expanded: false }) });
  const first = { title: 'A', sessionId: target, messageStatus: 'failed' };
  const failed = { title: 'B', error: 'rejected' };
  const pending = { title: 'C', cancelled: true };
  assert.match(collapsed([first, failed, pending]), /已启动 1\/3 · 1 项启动失败 · 1 项未启动 · 1 项处理失败/);
  assert.match(collapsed([failed, pending]), /已启动 0\/2 · 1 项启动失败 · 1 项未启动/);
});

test('an unsuccessful group preserves its original output under call details', async t => {
  const card = await sessionCard(t);
  const result = { ...settled(undefined, '审批未通过'), isError: true };
  const html = card.renderGroup(result, { useDisclosure: () => ({ expanded: true }) });
  assert.match(html, /启动失败.*调用详情.*审批未通过/);
  assert.doesNotMatch(html, /个子会话|查看/);
});

for (const [name, meta] of [
  ['missing', undefined], ['null', null], ['array', []], ['string', target],
  ['no id', { title: target }], ['wrong type', { sessionId: 42 }],
  ['empty', { sessionId: '' }], ['title', { sessionId: 'my session' }],
  ['prefix', { sessionId: `prefix ${target}` }], ['suffix', { sessionId: `${target}\n` }],
  ['URL', { sessionId: `https://example.com/${target}` }], ['short uuid', { sessionId: 'session-2222' }],
]) {
  test(`untrusted ${name} metadata leaves the original text without navigation`, async t => {
    const card = await sessionCard(t);
    const text = `Created session: ${decoy} · ${target} (ungrouped)`;
    const block = { ...settled(meta, text), value: { sessionId: decoy }, output: { sessionId: decoy } };
    const { button, html } = card.render(block, { output: `Created session: ${decoy}` });
    assert.equal(button, undefined, 'never scan text, output or ephemeral value for a target');
    assert.ok(html.includes(text));
    assert.doesNotMatch(html, /已创建会话/);
    assert.doesNotMatch(html, /复制会话 ID/);
    assert.deepEqual(card.opened, []);
  });
}

test('an error cannot show a successful card even with plausible success metadata', async t => {
  const card = await sessionCard(t);
  const { button, html } = card.render({ ...settled({ sessionId: target }), isError: true, content: [{ type: 'text', text: 'Creation denied' }] });
  assert.equal(button, undefined);
  assert.match(html, /Creation denied/);
  assert.doesNotMatch(html, /已创建会话/);
});

test('a running or malformed block cannot announce successful creation', async t => {
  const card = await sessionCard(t);
  for (const block of [null, undefined, {}, { name: 'session_create', meta: { sessionId: target } }, { ...settled({ sessionId: target }), isError: undefined }]) {
    const { button, html } = card.render(block);
    assert.equal(button, undefined);
    assert.doesNotMatch(html, /已创建会话/);
  }
});

test('an unavailable navigation target is caught and never replaced by a title ID', async t => {
  const requested = [];
  const card = await sessionCard(t, { open(id) { requested.push(id); throw new Error(`sessions.select: unknown session ${id}`); } });
  const { button } = card.render(settled({ sessionId: target, title: decoy }));
  assert.doesNotThrow(() => button.props.onClick());
  assert.doesNotThrow(() => button.props.onClick());
  assert.deepEqual(requested, [target, target]);
  assert.equal(card.errors.length, 2);
});
