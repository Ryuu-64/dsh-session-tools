import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readLegacyRelaySources } from '../lib/relay-sources.js';

const incoming = (seq, id, source = { kind: 'tool-session', form: 'relay' }) =>
  ({ type: 'user/message', seq, data: { id, source } });

function receipt(seq, name, messageId, sessionId = 'receiver', result = {}) {
  const callId = `call-${seq}`;
  return [
    { type: 'tool/call', seq, data: { callId, name, turn: 2, step: 1 } },
    { type: 'tool/result', seq: seq + 1, data: {
      turn: 2, step: 1, message: { source: { callId }, content: [] }, meta: { sessionId, messageId }, ...result,
    } },
  ];
}

test('old creation and unrelated senders are matched by receipt, not lineage or message text', async () => {
  const log = {
    receiver: { events: [
      incoming(4, 'first'), incoming(8, 'later'), incoming(10, 'unproven'),
      incoming(11, 'human', { kind: 'user' }),
      incoming(12, 'direct', { kind: 'tool-session', form: 'relay', sourceSessionId: 'other' }),
    ] },
    parent: { events: [
      ...receipt(1, 'session_send', 'later'),
      ...receipt(3, 'session_create', 'first'),
      ...receipt(5, 'session_wait', 'later'),
      ...receipt(7, 'session_send', 'unproven', 'some-other-target'),
    ], inheritedEventCount: 3 },
    other: { events: [
      ...receipt(0, 'session_send', 'later'),
      ...receipt(2, 'session_send', 'unproven', 'receiver', { error: { name: 'Denied' } }),
      ...receipt(4, 'session_send', 'human'),
      ...receipt(6, 'session_send', 'direct'),
    ] },
  };
  const sessionQuery = { listSessions: async () => [
    { header: { id: 'receiver', parentSession: 'parent' } },
    { header: { id: 'other' } },
    { header: { id: 'parent' } },
    { header: { id: 'child-agent', origin: 'subagent' } },
  ] };
  const reads = [];
  const result = await readLegacyRelaySources('receiver', new AbortController().signal, sessionQuery, async id => {
    reads.push(id);
    return log[id];
  });
  assert.deepEqual(reads, ['receiver', 'parent', 'other']);
  assert.deepEqual(result.rows, [{ seq: 4, senderSessionId: 'parent' }, { seq: 8, senderSessionId: 'other' }]);
});
