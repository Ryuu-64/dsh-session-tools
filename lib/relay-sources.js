import { relayToolResults } from './session-creation-receipts.js';

/** Match exact recipient and message identities. A recorded sender narrows the search. */
export async function findRelayReceipts(sessionId, parentId, sourceIds, wanted, signal, readLog) {
  const matches = new Map();
  const candidates = new Set(sourceIds);
  const foundParent = candidates.delete(parentId);
  candidates.delete(sessionId);
  for (const senderSessionId of foundParent && parentId !== sessionId ? [parentId, ...candidates] : candidates) {
    if (matches.size === wanted.size) break;
    signal.throwIfAborted();
    let log;
    try { log = await readLog(senderSessionId, signal); } catch { signal.throwIfAborted(); continue; }
    for (const { call, sessionId: recipientId, messageId } of relayToolResults(log)) {
      if (recipientId !== sessionId || !wanted.has(messageId) || matches.has(messageId)) continue;
      const recorded = wanted.get(messageId);
      if (recorded !== undefined && recorded !== senderSessionId) continue;
      matches.set(messageId, { senderSessionId, tool: call.name });
      if (matches.size === wanted.size) return matches;
    }
  }
  return matches;
}

/** Recover sender identity for old relays only when a matching tool result proves it. */
export async function readLegacyRelaySources(sessionId, signal, sessionQuery, readLog) {
  if (!sessionQuery) return { rows: [] };
  const catalogue = await sessionQuery.listSessions(signal);
  const receiver = catalogue.find(({ header }) => String(header.id) === sessionId);
  if (!receiver) return { rows: [] };

  const { events, inheritedEventCount = 0 } = await readLog(sessionId, signal);
  const unresolved = new Map();
  for (const { type, seq, data } of events) {
    if (seq >= inheritedEventCount && type === 'user/message' && data?.source?.kind === 'tool-session' &&
        data.source.form === 'relay' && !data.source.sourceSessionId && typeof data.id === 'string') {
      unresolved.set(data.id, seq);
    }
  }

  const sourceIds = catalogue.filter(({ header }) =>
    header.origin !== 'subagent' && (header.delegationDepth ?? 0) <= 0).map(({ header }) => String(header.id));
  const wanted = new Map([...unresolved.keys()].map(id => [id, undefined]));
  const matches = await findRelayReceipts(sessionId, receiver.header.parentSession, sourceIds, wanted, signal, readLog);
  return { rows: [...matches].map(([id, { senderSessionId }]) => ({ seq: unresolved.get(id), senderSessionId })) };
}
