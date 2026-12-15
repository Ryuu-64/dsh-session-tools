import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Context } from '@deepseek-ai/cordis';
import { CommunicationRemote } from '../lib/communication-remote.js';

async function mountRemote(t, connection) {
  const ctx = new Context();
  t.after(() => ctx.fiber.dispose());
  ctx.provide('connection', connection);
  ctx.provide('typert', { register() {} });
  let record = { send: true, receive: true, revision: 0 };
  const writes = [];
  const reads = [];
  const permissions = {
    async get() { return record; },
    async set(id, settings, revision, expectedDefaults) {
      writes.push({ id, settings, revision, expectedDefaults });
      record = { ...settings, revision: revision + 1 };
      return { status: 'saved', current: record };
    },
  };
  const plugin = ctx.plugin(CommunicationRemote, {
    permissions,
    async readMessageStatus(request, signal) {
      signal.throwIfAborted();
      reads.push(request);
      return { status: 'blocked' };
    },
    async readCreationReceipts(request, signal) {
      signal.throwIfAborted();
      reads.push(request);
      return { rows: [] };
    },
    async readLegacyRelaySources(request, signal) {
      signal.throwIfAborted();
      reads.push(request);
      return { rows: [{ seq: 5, senderSessionId: 'sender' }] };
    },
    async readMessageSources(request, signal) {
      signal.throwIfAborted();
      reads.push(request);
      return { senders: ['sender'], unresolved: false };
    },
  });
  await plugin.await();
  // As in Typert Gateway, resolve the service from a call-specific receiver context.
  const remote = (peer, signal = new AbortController().signal) =>
    ctx.extend({ invocation: { peer, signal } }).get('sessionCommunication');
  return { ctx, remote, writes, reads };
}

test('message status is owner-only, scoped to a single receipt, and cancellable', async t => {
  const { remote, reads } = await mountRemote(t, {});
  const pair = { sessionId: 'target', messageId: 'sent' };
  const owner = { principal: { kind: 'owner' } };
  const viewer = { principal: { kind: 'share-viewer' } };
  await assert.rejects(remote(viewer).messageStatus(pair), denied);
  await assert.rejects(remote(owner, AbortSignal.abort()).messageStatus(pair), { name: 'AbortError' });
  await assert.rejects(remote(owner).messageStatus({ ...pair, messageId: '' }));
  assert.deepEqual(await remote(owner).messageStatus(pair), { status: 'blocked' });
  assert.deepEqual(reads, [pair]);
});
const request = { sessionId: 'synthetic', send: false, receive: true, expectedRevision: 0,
  expectedDefaults: { send: true, receive: true } };
const denied = { code: 'gateway/bad-request' };

for (const generation of ['legacy operator', 'modern owner']) {
  test(`an authenticated ${generation} can read and update communication permissions`, async t => {
    const peer = generation === 'modern owner' ? { principal: { kind: 'owner' } } : {};
    const { remote, writes } = await mountRemote(t, generation === 'legacy operator' ? { operator: peer } : {});
    const receiver = remote(peer);
    assert.deepEqual(await receiver.get({ sessionId: request.sessionId }), { send: true, receive: true, revision: 0 });
    assert.deepEqual(await receiver.set(request), { status: 'saved', current: { send: false, receive: true, revision: 1 } });
    assert.deepEqual(writes, [{
      id: request.sessionId, settings: { send: false, receive: true }, revision: 0,
      expectedDefaults: { send: true, receive: true },
    }]);
  });
}

test('a share viewer, unmatched legacy peer or missing invocation cannot access permissions', async t => {
  const viewer = { principal: { kind: 'share-viewer' } };
  const { ctx, remote, writes } = await mountRemote(t, { operator: viewer });
  for (const receiver of [remote(viewer), remote({}), ctx.get('sessionCommunication')]) {
    await assert.rejects(receiver.get({ sessionId: request.sessionId }), denied);
    await assert.rejects(receiver.set(request), denied);
  }
  assert.deepEqual(writes, []);
});

test('an aborted owner call cannot write communication permissions', async t => {
  const { remote, writes } = await mountRemote(t, {});
  const owner = { principal: { kind: 'owner' } };
  await assert.rejects(remote(owner, AbortSignal.abort()).set(request), { name: 'AbortError' });
  assert.deepEqual(writes, []);
});

test('only the host owner can read creation receipts, scoped by source and requested sessions', async t => {
  const { remote, reads } = await mountRemote(t, {});
  const owner = { principal: { kind: 'owner' } };
  const viewer = { principal: { kind: 'share-viewer' } };
  const request = { sessionId: 'source', targetIds: ['created'] };
  await assert.rejects(remote(viewer).creationReceipts(request), denied);
  await assert.rejects(remote(owner, AbortSignal.abort()).creationReceipts(request), { name: 'AbortError' });
  await assert.rejects(remote(owner).creationReceipts({ ...request, targetId: 'arbitrary' }));
  await assert.rejects(remote(owner).creationReceipts({ ...request, targetIds: Array(9).fill('created') }));
  assert.deepEqual(await remote(owner).creationReceipts(request), { rows: [] });
  assert.deepEqual(reads, [request]);
});

test('legacy sender lookup is limited to the host owner', async t => {
  const { remote, reads } = await mountRemote(t, {});
  const owner = { principal: { kind: 'owner' } };
  const request = { sessionId: 'receiving-session' };
  await assert.rejects(remote({ principal: { kind: 'share-viewer' } }).legacyRelaySources(request), denied);
  await assert.rejects(remote(owner, AbortSignal.abort()).legacyRelaySources(request), { name: 'AbortError' });
  assert.deepEqual(await remote(owner).legacyRelaySources(request), { rows: [{ seq: 5, senderSessionId: 'sender' }] });
  assert.deepEqual(reads, [request]);
});

test('message sources are scoped to the receiving session and the authenticated host owner', async t => {
  const { remote, reads } = await mountRemote(t, {});
  const owner = { principal: { kind: 'owner' } };
  const request = { sessionId: 'recipient' };
  await assert.rejects(remote({ principal: { kind: 'share-viewer' } }).messageSources(request), denied);
  await assert.rejects(remote(owner, AbortSignal.abort()).messageSources(request), { name: 'AbortError' });
  await assert.rejects(remote(owner).messageSources({ ...request, senderSessionId: 'spoofed' }));
  assert.deepEqual(await remote(owner).messageSources(request), { senders: ['sender'], unresolved: false });
  assert.deepEqual(reads, [request]);
});
