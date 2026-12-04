/** Recover sender identity for old relays only when a matching tool result proves it. */
export async function readLegacyRelaySources(sessionId, signal, sessionQuery, readLog) {
  if (!sessionQuery) return { rows: [] };
  const catalogue = await sessionQuery.listSessions(signal);
  const receiver = catalogue.find(({ header }) => String(header.id) === sessionId);
  if (!receiver) return { rows: [] };

  const { events } = await readLog(sessionId);
  const unresolved = new Map();
  for (const { type, seq, data } of events) {
    if (type === 'user/message' && data?.source?.kind === 'tool-session' &&
        data.source.form === 'relay' && !data.source.sourceSessionId && typeof data.id === 'string') {
      unresolved.set(data.id, seq);
    }
  }

  const rows = [];
  const parentId = receiver.header.parentSession;
  const sourceIds = new Set(catalogue.filter(({ header }) =>
    header.origin !== 'subagent' && (header.delegationDepth ?? 0) <= 0).map(({ header }) => String(header.id)));
  const candidates = sourceIds.delete(parentId) ? [parentId, ...sourceIds] : [...sourceIds];
  for (const senderSessionId of candidates) {
    if (!unresolved.size) break;
    if (senderSessionId === sessionId) continue;
    signal.throwIfAborted();
    let source;
    try { source = await readLog(senderSessionId); }
    catch { signal.throwIfAborted(); continue; }
    const calls = new Map();
    for (const { type, seq, data } of source.events) {
      if (seq < (source.inheritedEventCount ?? 0)) continue;
      if (type === 'tool/call' && ['session_create', 'session_send'].includes(data?.name)) {
        calls.set(data.callId, data);
      } else if (type === 'tool/result') {
        const call = calls.get(data?.message?.source?.callId);
        const meta = data?.meta;
        if (!call || call.turn !== data.turn || call.step !== data.step || data.error || data.message.isError ||
            data.message.content?.[0]?.isError || meta?.sessionId !== sessionId || !unresolved.has(meta.messageId)) continue;
        rows.push({ seq: unresolved.get(meta.messageId), senderSessionId });
        unresolved.delete(meta.messageId);
        if (!unresolved.size) break;
      }
    }
  }
  return { rows };
}
