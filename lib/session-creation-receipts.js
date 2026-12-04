const isId = value => typeof value === 'string' && value.length > 0 && value.length <= 1024;

function preview(value, limit) {
  const line = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  return line.length > limit ? line.slice(0, limit - 1).replace(/[\uD800-\uDBFF]$/, '') + '…' : line;
}

export function* relayToolResults(log) {
  const calls = new Map();
  for (const event of log.events) {
    if (event.seq < (log.inheritedEventCount ?? 0)) continue;
    const data = event.data;
    if (event.type === 'tool/call' && ['session_create', 'session_send'].includes(data?.name)) {
      calls.set(data.callId, data);
    } else if (event.type === 'tool/result') {
      const callId = data?.message?.source?.callId;
      const call = calls.get(callId);
      const meta = data?.meta;
      if (!call || call.turn !== data.turn || call.step !== data.step) continue;
      calls.delete(callId);
      if (data.error || data.message.isError || data.message.content?.[0]?.isError ||
        !isId(meta?.sessionId) || !isId(meta.messageId)) continue;
      yield { call, sessionId: meta.sessionId, messageId: meta.messageId };
    }
  }
}

/** Read only the first-message receipts for sessions proven to be created here. */
export async function readCreationReceipts({ sessionId, targetIds }, signal, readLog, readTarget) {
  const log = await readLog(sessionId);
  const wanted = new Set(targetIds);
  const rows = [];
  for (const { call, sessionId: targetId, messageId } of relayToolResults(log)) {
    if (call.name !== 'session_create' || targetId === sessionId || !wanted.delete(targetId)) continue;
    signal.throwIfAborted();
    let args;
    try { args = JSON.parse(call.arguments); } catch { /* Legacy data may lack arguments. */ }
    let target;
    try { target = await readTarget(targetId); } catch { signal.throwIfAborted(); }
    const result = target?.get(messageId);
    rows.push({ sessionId: targetId, prompt: preview(args?.prompt, 160), status: result?.messageStatus ?? 'unknown',
      turn: result?.turn ?? null, reply: preview(result?.output, 210) });
    if (wanted.size === 0) break;
  }
  signal.throwIfAborted();
  return { rows };
}
