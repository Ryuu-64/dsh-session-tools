import { findRelayReceipts } from './relay-sources.js';

const validId = id => typeof id === 'string' && id.length > 0 && id.length <= 1024;

function incomingRelays(log) {
  const messages = new Map();
  for (const { seq, type, data } of log.events) {
    if (seq < (log.inheritedEventCount ?? 0)) continue;
    const inserted = type === 'user/message' ? [data] : type === 'agent/inbox/spliced' ? data?.inserted : [];
    for (const message of inserted ?? []) {
      const { id, source } = message ?? {};
      if (source?.kind === 'tool-session' && source.form === 'relay' && validId(id) && !messages.has(id)) {
        messages.set(id, source);
      }
    }
  }
  return messages;
}

async function findLegacySources(sessionId, wanted, signal, listSessions, readLog) {
  const catalogue = await listSessions(signal);
  const sourceIds = catalogue.map(({ header }) => header.id).filter(validId);
  const parentId = catalogue.find(({ header }) => header.id === sessionId)?.header.parentSession;
  return await findRelayReceipts(sessionId, parentId, sourceIds, wanted, signal, readLog);
}

/** The recipient log is authoritative. Only pre-provenance relays need source log reads. */
export function createMessageSourcesReader(readLog, listSessions) {
  const legacyCache = new Map();
  return async ({ sessionId }, signal) => {
    const messages = incomingRelays(await readLog(sessionId, signal));
    const legacy = [...messages].filter(([, source]) => !['session_create', 'session_send'].includes(source.tool))
      .map(([id, source]) => [id, source.sourceSessionId]);
    let matches;
    if (legacy.length) {
      const key = JSON.stringify(legacy);
      const cached = legacyCache.get(sessionId);
      if (cached?.key === key && cached.expiresAt > Date.now()) {
        matches = cached.matches;
      } else {
        matches = await findLegacySources(sessionId, new Map(legacy), signal, listSessions, readLog);
        signal.throwIfAborted();
        legacyCache.delete(sessionId);
        if (legacyCache.size >= 32) legacyCache.delete(legacyCache.keys().next().value);
        legacyCache.set(sessionId, { key, matches, expiresAt: Date.now() + 60_000 });
      }
    }
    let unresolved = false;
    const senders = new Set();
    for (const [id, source] of [...messages].reverse()) {
      const receipt = matches?.get(id);
      if (source.tool === 'session_create' || receipt?.tool === 'session_create') continue;
      const sender = source.tool === 'session_send' ? source.sourceSessionId : receipt?.senderSessionId;
      if (sender === sessionId) continue;
      if (validId(sender)) senders.add(sender);
      else unresolved = true;
    }
    signal.throwIfAborted();
    return { senders: [...senders], unresolved };
  };
}
