import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readCreationReceipts } from '../lib/session-creation-receipts.js';
import { latestTurnStatus } from '../lib/message-receipts.js';

test('a failed second turn changes current state but not the original receipt', async () => {
  const events = [{ seq: 0, type: 'turn/end', data: { reason: { kind: 'completed' } } }];
  assert.equal(latestTurnStatus({ events, inheritedEventCount: 1 }), undefined);
  assert.equal(latestTurnStatus({ events }), 'turnCompleted');
  events.push({ seq: 1, type: 'turn/start' });
  assert.equal(latestTurnStatus({ events }), 'unknown');
  events.push({ seq: 2, type: 'turn/end', data: { reason: { kind: 'error' } } });
  const result = await readCreationReceipts({ sessionId: 'source', targetIds: ['destination'] }, new AbortController().signal,
    async () => ({ events: toolPair(0, 'session_create', 'first', { prompt: 'check' }) }),
    async () => ({ latestStatus: latestTurnStatus({ events }), get: () => ({ messageStatus: 'turnCompleted', turn: 1 }) }));
  assert.equal(result.rows[0].latestStatus, 'failed');
  assert.equal(result.rows[0].status, 'turnCompleted');
});

function toolPair(seq, name, messageId, args, extra = {}) {
  const callId = `call-${seq}`;
  return [
    { seq, type: 'tool/call', data: { callId, name, arguments: JSON.stringify(args), turn: 1, step: 1 } },
    { seq: seq + 1, type: 'tool/result', data: { turn: 1, step: 1,
      message: { role: 'tool', source: { callId }, content: [] },
      meta: { sessionId: 'destination', messageId }, ...extra } },
  ];
}

test('one creation receipt per requested session keeps its first reply after follow-up sends', async () => {
  const events = [
    ...toolPair(0, 'session_create', 'inherited', { prompt: 'inherited session' }),
    ...toolPair(2, 'session_create', 'create', { prompt: 'prepare destination' }),
    ...toolPair(4, 'session_send', 'A', { message: 'send A' }),
    ...toolPair(6, 'session_send', 'B', { message: 'send B' }),
    ...toolPair(8, 'session_wait', 'A', { messageId: 'A' }),
    ...toolPair(10, 'session_send', 'failed', { message: 'not sent' }, { error: { name: 'Denied' } }),
    ...toolPair(12, 'session_create', 'duplicate', { prompt: 'duplicate creation record' }),
  ];
  const seen = [];
  const byId = new Map([['create', { messageStatus: 'turnCompleted', turn: 1, output: 'first answer' }],
    ['A', { messageStatus: 'turnCompleted', turn: 2, output: 'A answer' }],
    ['B', { messageStatus: 'turnCompleted', turn: 3, output: 'B answer' }]]);
  const result = await readCreationReceipts({ sessionId: 'source', targetIds: ['destination', 'unrelated', 'destination'] }, new AbortController().signal, async id => {
    assert.equal(id, 'source');
    return { events, inheritedEventCount: 2 };
  }, async id => {
    seen.push(id);
    return { get: message => byId.get(message) };
  });
  assert.deepEqual(seen, ['destination']);
  assert.deepEqual(result, { rows: [{ sessionId: 'destination', prompt: 'prepare destination',
    status: 'turnCompleted', turn: 1, reply: 'first answer' }] });
});

test('an unreadable creation target stays unknown and unrelated targets are never read', async () => {
  const events = [
    ...toolPair(0, 'session_create', 'failed', { prompt: 'failed creation' }, { error: { name: 'Denied' } }),
    ...toolPair(2, 'session_create', 'created', { prompt: 'first task' }),
    ...toolPair(4, 'session_create', 'unrequested', { prompt: 'another task' }, { meta: { sessionId: 'other', messageId: 'unrequested' } }),
  ];
  const readLog = async () => ({ events });
  const seen = [];
  const readTarget = async id => { seen.push(id); throw new Error('target removed'); };
  const signal = new AbortController().signal;
  const result = await readCreationReceipts({ sessionId: 'source', targetIds: ['destination'] }, signal, readLog, readTarget);
  assert.deepEqual(seen, ['destination']);
  assert.deepEqual(result, { rows: [{ sessionId: 'destination', prompt: 'first task', status: 'unknown', turn: null, reply: '' }] });
});
