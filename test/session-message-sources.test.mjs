import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMessageSourcesReader } from '../lib/session-message-sources.js';

const relay = (id, sourceSessionId, tool) => ({ id, source: {
  kind: 'tool-session', form: 'relay', ...(sourceSessionId && { sourceSessionId }), ...(tool && { tool }),
} });
const userEvent = (seq, data) => ({ seq, type: 'user/message', data });
const inboxEvent = (seq, ...inserted) => ({ seq, type: 'agent/inbox/spliced', data: { inserted } });
const signal = new AbortController().signal;

test('the recipient lists queued and admitted senders, ordered by latest message and deduplicated', async () => {
  const read = createMessageSourcesReader(async id => {
    assert.equal(id, 'recipient');
    return { inheritedEventCount: 1, events: [
      userEvent(0, relay('inherited', 'other', 'session_send')),
      inboxEvent(1, relay('first', 'creator', 'session_create')),
      inboxEvent(2, relay('a', 'sender-a', 'session_send')),
      userEvent(3, relay('a', 'sender-a', 'session_send')),
      userEvent(4, relay('b', 'sender-b', 'session_send')),
      inboxEvent(5, relay('c', 'sender-a', 'session_send')),
      userEvent(6, { id: 'user', source: { kind: 'user', sourceSessionId: 'untrusted' } }),
    ] };
  }, () => assert.fail('new relays need only the recipient log'));
  assert.deepEqual(await read({ sessionId: 'recipient' }, signal), {
    senders: ['sender-a', 'sender-b', 'creator'], unresolved: false,
  });
});

function toolPair(seq, name, sessionId, messageId, extra = {}) {
  const callId = `call-${seq}`;
  return [
    { seq, type: 'tool/call', data: { callId, name, turn: 1, step: 1 } },
    { seq: seq + 1, type: 'tool/result', data: { turn: 1, step: 1,
      message: { source: { callId } }, meta: { sessionId, messageId }, ...extra } },
  ];
}

test('old messages require the exact recipient and message receipt, excluding inherited and failed results', async () => {
  const logs = {
    recipient: { events: [
      userEvent(0, relay('created')),
      userEvent(1, relay('matched', 'sender')),
      ...['missing', 'inherited', 'failed', 'waited'].map((id, index) => userEvent(index + 2, relay(id))),
    ] },
    creator: { events: [...toolPair(0, 'session_create', 'recipient', 'created'), ...toolPair(2, 'session_send', 'recipient', 'matched')] },
    sender: { events: [
      ...toolPair(0, 'session_send', 'recipient', 'matched'),
      ...toolPair(2, 'session_send', 'another-recipient', 'missing'),
      ...toolPair(4, 'session_send', 'recipient', 'failed', { error: 'denied' }),
      ...toolPair(6, 'session_wait', 'recipient', 'waited'),
    ] },
    fork: { inheritedEventCount: 2, events: toolPair(0, 'session_send', 'recipient', 'inherited') },
  };
  const reads = [];
  const read = createMessageSourcesReader(async id => { reads.push(id); return logs[id]; }, async () =>
    Object.keys(logs).map(id => ({ header: { id, ...(id === 'recipient' ? { parentSession: 'creator' } : {}) } })));
  const result = { senders: ['sender', 'creator'], unresolved: true };
  assert.deepEqual(await read({ sessionId: 'recipient' }, signal), result);
  assert.deepEqual(await read({ sessionId: 'recipient' }, signal), result);
  assert.deepEqual(reads, ['recipient', 'creator', 'sender', 'fork', 'recipient']);
});
