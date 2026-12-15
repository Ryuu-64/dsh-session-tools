import { createUserMessage } from '@deepseek-ai/dsh-llm';

// Ask through the native, blocking owner UI. A free-text answer, cancellation
// or unavailable question service never implies consent to start another turn.
export async function chooseLaunch(ctx, exec, tasks, location) {
  const service = ctx.get('userQuestions');
  if (!service?.ask) throw new Error('Interactive launch needs DSH user questions. Ask the user how to proceed. Nothing started.');
  const zh = tasks.some(task => /\p{Script=Han}/u.test(task.title + task.prompt));
  const copy = (cn, en) => zh ? cn : en;
  const all = tasks.length === 1 ? copy('新会话执行', 'Start a session') : copy('全部启动', 'Start all');
  const here = copy('在当前会话执行', 'Do it here');
  const options = [{ label: all }, { label: here }];
  if (tasks.length > 1) {
    for (const { title, index } of tasks) options.push({ label: `${index + 1}. ${title}` });
  }
  const questions = [{
    id: 'launch', question: copy('如何执行建议任务？', 'How should these tasks run?'), options,
    detail: tasks.map(task => `${task.index + 1}. ${task.title} — ${task.prompt.slice(0, 160)}`).join('\n'),
  }];
  const destinations = [{ label: copy('使用建议位置', 'Use proposed location'), description: location.cwd },
    { label: copy('未分组', 'Ungrouped') }];
  const workspaces = ctx.workspaceRegistry.list().filter(item => item.path !== location.workspace?.path);
  for (const [i, workspace] of workspaces.entries()) {
    destinations.push({ label: `${i + 1}. ${workspace.title || workspace.path}`, description: workspace.path });
  }
  questions.push({ id: 'where', question: copy('新会话放在哪里？', 'Where should new sessions go?'), options: destinations });
  questions.push({
    id: 'completion', question: copy('新会话首轮结束后怎么做？', 'When all first turns finish…'),
    options: [{ label: copy('仅显示通知', 'Notify only') }, { label: copy('继续父会话一次', 'Continue the parent once'),
      description: copy('会额外调用模型。仅在原父会话仍空闲且未归档时执行。', 'Uses another model turn if the original parent is idle and unarchived.') }],
  });
  const result = await service.ask({ agent: exec.agent, signal: exec.signal, questions });
  exec.signal?.throwIfAborted();
  const [launch, where, completion] = questions.map(question => {
    const answer = result?.answers?.find(item => item.id === question.id);
    const index = question.options.findIndex(option => option.label === answer?.selected?.[0]);
    if (index < 0 || answer.selected.length !== 1 || answer.custom) throw new Error('No valid selection. Nothing started.');
    return index;
  });
  if (launch === 1) return { runHere: true };
  return {
    tasks: launch === 0 ? tasks : [tasks[launch - 2]],
    destination: where === 0 ? undefined : where === 1 ? { ungrouped: true } : { workspacePath: workspaces[where - 2].path },
    wakeParent: completion === 1,
  };
}

// One in-memory continuation per explicit choice. No log replay, session resume,
// child-authored content or retries. A new user turn supersedes this request.
export async function continueParent({ ctx, parent, children, permissions, isArchived, readReceipt, signal }) {
  const id = String(parent.id);
  const latest = () => parent.session.snapshotEvents().findLast(event => event.type === 'turn/start')?.data.turn;
  const original = latest();
  if (original === undefined || !children.length) return;
  const agents = children.map(child => ctx.agents.get(child.sessionId));
  if (agents.some(agent => !agent)) return;
  await Promise.all([parent, ...agents].map(agent => agent.whenIdle()));
  signal.throwIfAborted();
  const targets = children.map(({ sessionId, messageId }) => ({
    sessionId, messageId, status: readReceipt(sessionId, messageId).messageStatus,
  }));
  if (targets.some(target => !['turnCompleted', 'failed', 'blocked', 'incomplete'].includes(target.status))) return;
  await permissions.admitCompletion(targets.map(row => row.sessionId), id, signal, () => {
    if (isArchived(id) || latest() !== original || parent.status !== 'idle' || !ctx.agents.get(id)) return;
    const end = parent.session.snapshotEvents().findLast(event => event.type === 'turn/end')?.data;
    if (end?.turn !== original || end.reason?.kind !== 'completed') return;
    if (targets.some(({ sessionId }) => isArchived(sessionId) || ctx.agents.get(sessionId)?.session.header.parentSession !== id)) return;
    parent.followup(createUserMessage({
      source: { kind: 'tool-session', form: 'completion' },
      content: [{ type: 'text', text: '子会话首轮已结束。请用 session_wait 核对以下回执并汇总结果。\n' + JSON.stringify(targets) }],
    }));
  });
}
