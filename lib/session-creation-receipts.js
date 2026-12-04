const isId = value => typeof value === 'string' && value.length > 0 && value.length <= 1024;

function preview(value, limit) {
  const line = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  return line.length > limit ? line.slice(0, limit - 1).replace(/[\uD800-\uDBFF]$/, '') + '…' : line;
}

function creationRecords(log, sourceId, targetIds) {
  const calls = new Map();
  const wanted = new Set(targetIds);
  const receipts = [];
  for (const event of log.events) {
    if (event.seq < (log.inheritedEventCount ?? 0)) continue;
    const data = event.data;
    if (event.type === 'tool/call' && data?.name === 'session_create') {
      calls.set(data.callId, data);
    } else if (event.type === 'tool/result') {
      const callId = data?.message?.source?.callId;
      const call = calls.get(callId);
      const meta = data?.meta;
      if (!call || call.turn !== data.turn || call.step !== data.step) continue;
      calls.delete(callId);
      if (data.error || data.message.isError || data.message.content?.[0]?.isError ||
        !wanted.has(meta?.sessionId) || meta.sessionId === sourceId || !isId(meta.messageId)) continue;
      let args;
      try { args = JSON.parse(call.arguments); } catch { /* Legacy data may lack arguments. */ }
      receipts.push({ sessionId: meta.sessionId, messageId: meta.messageId, prompt: preview(args?.prompt, 160) });
      wanted.delete(meta.sessionId);
      if (wanted.size === 0) break;
    }
  }
  return receipts;
}

/** Read only the first-message receipts for sessions proven to be created here. */
export async function readCreationReceipts({ sessionId, targetIds }, signal, readLog, readTarget) {
  const log = await readLog(sessionId);
  const records = creationRecords(log, sessionId, targetIds);
  const rows = [];
  for (const { messageId, ...row } of records) {
    signal.throwIfAborted();
    let target;
    try { target = await readTarget(row.sessionId); } catch { signal.throwIfAborted(); }
    const result = target?.get(messageId);
    rows.push({ ...row, status: result?.messageStatus ?? 'unknown',
      turn: result?.turn ?? null, reply: preview(result?.output, 210) });
  }
  signal.throwIfAborted();
  return { rows };
}
