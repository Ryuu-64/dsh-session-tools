# @ryuu-64/dsh-session-tools · Session Tools plugin for DeepSeek Harness

English | [简体中文](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/README.zh-CN.md)

npm: [@ryuu-64/dsh-session-tools](https://www.npmjs.com/package/@ryuu-64/dsh-session-tools) · Maintained by [Ryuu-64](https://github.com/Ryuu-64). · [Plugin page](https://www.ryuu64.top/dsh/en/dsh-session-tools/)

Session Tools is a plugin for [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness). It lets the AI start sessions, send messages across sessions, and bring the reply for a specific task back to your chat. You can also run tasks in parallel and collect replies as they arrive.

| Tool | What it does |
| --- | --- |
| `session_create` | Start a session and optionally send its first task. |
| `session_send` | Send a message or follow-up to an existing session and get a receipt. |
| `session_wait` | Use the receipt to get the reply for that task, or wait on several receipts together. |

![DSH’s Chinese interface showing a session creation card, the SQLite recommendation, and the related session in the right sidebar](https://raw.githubusercontent.com/Ryuu-64/dsh-session-tools/main/docs/screenshots/session-create-card.png)

*In the Chinese interface, the card opens the new SQLite and PostgreSQL session. You can also open it from the right sidebar.*

In the receiving session, open the **Session** sidebar tab to see who created it and which sessions sent follow-up messages. Click a source to open it.

## Install

For **DSH 0.3.0-rc.1** (DSH NEXT 2.0.27-next), use Node.js 24.22.3 or later in the 24.x line. From a checkout of this branch, run `npm pack --ignore-scripts`. In the command for your profile below, replace the package name with the full path to the resulting `.tgz`. This checkout supports the new host without a version exemption. Check `engines.dsh` before using a published package.

**Desktop**

```sh
dsh plugin --profile desktop add @ryuu-64/dsh-session-tools
```

**Web**

```sh
dsh plugin --profile web add @ryuu-64/dsh-session-tools
```

This branch also supports DSH `0.2.0-rc.2`, `0.2.2-rc.3` and `0.2.2-rc.5`. See the [compatibility notes](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/compatibility.md) for tested hosts and limits.

Use Node.js 24.9.0 or later in the 24.x line with DSH 0.2.2-rc.3 or rc.5.

## Delegate your first task

In a DSH session, try:

> Start a session called “SQLite vs. PostgreSQL”. Ask it to compare both databases for a local budgeting app used by one person, then bring back its recommendation.

Approve the request if DSH prompts you. Once the new session finishes, the AI can bring its answer back to the original session. Click the linked session title in the AI's reply or in the creation card (「已创建会话」) to open it in the current DSH window.

Then ask, “Send a follow-up to ‘SQLite vs. PostgreSQL’ about backup and recovery. Wait for that follow-up and bring its reply back here.” The AI can use the receipt for the follow-up to retrieve the reply for that request.

Include the background, file paths, and expected result in the task. The new session starts with the task text you provide.

For independent checks, ask DSH to start a group, for example, “Run installation, version, and notification checks in three parallel sessions and report their results.” The parent conversation shows a single group with a link and first-turn status for each child. Expand a result preview in the group or open the child to read the full reply.

In the workspace sidebar, children in the same workspace are indented under their parent. The parent stays accessible when the workspace shows only part of its list. Use the arrow at the end of the parent row to expand or collapse the children. To move a child to the top level, drag it to a blue insertion line beside a top-level session. To put it back, drop it on the center of its original parent row or at a blue insertion line beside a sibling. You can also use the child's session menu. The child keeps its creation link in the **Session** tab.

By default, a follow-up to a working session is offered at its next model step. Ask the AI to queue the message if it should start a separate turn after the current one. Any running tool call continues.

When DSH has its goal service and round driver enabled, you can ask the AI to give a direct child session a persistent goal with a round limit. The parent can check, edit, pause, resume, or clear a goal it granted. Run these changes from a turn where you are talking directly to the parent. [Goal and receipt details (Chinese)](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/tool-reference.md)

## Communication settings

- **For one session.** Open the session panel from the session header or use the session’s **…** menu. Sending and receiving are separate switches.
- **For the whole profile.** Open **Plugins**, find **Session Tools**, and select **Configure** on the component row. Both defaults start on. Saved defaults apply to sessions without their own settings and survive restarting DSH.

Turning a switch off blocks new messages in that direction. Work already received can continue. Turning off sending also blocks creation of a session with a first message. Tasks can be sent between regular sessions, and DSH handles approvals. If a wait times out, ask the AI to check the same task again to avoid sending it twice. [Communication and wait details (Chinese)](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/tool-reference.md)

## Further reading and feedback

- [Host compatibility (Chinese)](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/compatibility.md) · [Tool and receipt reference (Chinese)](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/tool-reference.md)
- [Open an issue](https://github.com/Ryuu-64/dsh-session-tools/issues) with your DSH, Node.js, and plugin versions, your installation source, and steps to reproduce the problem. Remove API keys and private session content before posting. QQ discussion group `1129212995`.

[MIT license](https://github.com/Ryuu-64/dsh-session-tools/blob/main/LICENSE)
