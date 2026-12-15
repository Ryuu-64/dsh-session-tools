# @ryuu-64/dsh-session-tools · Session Tools plugin for DeepSeek Harness

English | [简体中文](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/README.zh-CN.md)

npm: [@ryuu-64/dsh-session-tools](https://www.npmjs.com/package/@ryuu-64/dsh-session-tools) · Maintained by [Ryuu-64](https://github.com/Ryuu-64) · [Screenshots and overview](https://www.ryuu64.top/dsh/en/dsh-session-tools/)

Session Tools is a plugin for [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness). It lets the AI start sessions, send messages across sessions, and bring the reply for a specific task back to your chat. You can also run tasks in parallel and collect replies as they arrive.

| Tool | What it does |
| --- | --- |
| `session_create` | Start a session and optionally send its first task. |
| `session_send` | Send a message or follow-up to an existing session and get a receipt. |
| `session_wait` | Use the receipt to get the reply for that task, or wait on several receipts together. |

In the receiving session, open the **Session** sidebar tab to see who created it and which sessions sent follow-up messages. Click a source to open it.

## Install

Open [installation options](https://www.ryuu64.top/dsh/en/dsh-session-tools/#install) and copy the versioned package name under **Install manually**. In DSH, open **Plugins → Add plugin**, paste the name and enable it. The same page offers an install prompt and terminal commands for Desktop and Web.

DSH checks the selected release’s requirements. To choose another release, use `@ryuu-64/dsh-session-tools@VERSION` with its exact version. [Latest npm manifest](https://registry.npmjs.org/@ryuu-64%2Fdsh-session-tools/latest)

For a self-hosted Web installation, use a Node.js version supported by your DSH release.

To try a checkout, check [`engines.dsh` on main](https://github.com/Ryuu-64/dsh-session-tools/blob/main/package.json), run `npm pack` in the repository, and replace the versioned package name in the terminal command with the absolute path to the resulting `.tgz` file.

## Delegate your first task

In a DSH session, try:

> Start a session called “SQLite vs. PostgreSQL”. Ask it to compare both databases for a local budgeting app used by one person, then bring back its recommendation.

Approve the request if DSH prompts you. Once the new session finishes, the AI can bring its answer back to the original session. Click the linked session title in the AI's reply or in the creation card (「已创建会话」) to open it in the current DSH window.

Then ask, “Send a follow-up to ‘SQLite vs. PostgreSQL’ about backup and recovery. Wait for that follow-up and bring its reply back here.” The AI can use the receipt for the follow-up to retrieve the reply for that request.

Include the background, file paths, and expected result in the task. The new session starts with the task text you provide.

For independent checks, ask DSH to “Run installation, version, and notification checks in three parallel sessions and report their results.” The group card counts failed launches, skipped tasks and processing failures. Expand it to check first-turn receipts and open a child to read the full reply. The **Session** tab shows the latest turn status with the first receipt in the tooltip.

In the current source build, both single and grouped tasks inherit the parent's workspace. You can choose another workspace or request ungrouped sessions. Ask the AI to use `askBeforeStart` for suggestions. On hosts with native questions, you can work here, start one task, or start all. Completion notifications are passive by default. Opting into a one-time parent continuation can incur additional model usage.

In the workspace sidebar, children in the same workspace are indented under their parent. The parent stays accessible when the workspace shows only part of its list. Use the arrow at the end of the parent row to expand or collapse the children. To move a child to the top level, drag it to a blue insertion line beside a top-level session. To put it back, drop it on the center of its original parent row or at a blue insertion line beside a sibling. You can also use the child's session menu. The child keeps its creation link in the **Session** tab.

Use the parent menu to expand or collapse all children. Folded rows show the highest-priority status and count. **Archive parent and children…** offers the parent alone or the nested tree. Detached, separately pinned and cross-workspace children stay outside the tree. The original **Archive session** action still archives only its target. Children of an archived intermediate session move up to the nearest visible ancestor in the same workspace.

Request a stop from the parent menu or from an expanded group card for just that batch. This targets active turns. Cancelling a wait or pausing a persistent goal is a separate action.

Messages to busy sessions queue for the next turn by default. Request `steer` to offer a message before the next model step. The card follows the message receipt. Archived targets reject new messages and restoring a target does not retry them.

When DSH has its goal service and round driver enabled, you can ask the AI to give a direct child session a persistent goal with a round limit. The parent can check, edit, pause, resume, or clear a goal it granted. Run these changes from a turn where you are talking directly to the parent. [Goal and receipt details (Chinese)](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/tool-reference.md)

## Communication settings

- **For one session.** Open the session panel from the session header or use the session’s **…** menu. Sending and receiving are separate switches.
- **For the whole profile.** Open **Plugins**, find **Session Tools**, and select **Configure** on the component row. Both defaults start on. Saved defaults apply to sessions without their own settings and survive restarting DSH.

Turning a switch off blocks new messages in that direction. Work already received can continue. Turning off sending also blocks creation of a session with a first message. Tasks can be sent between regular sessions, and DSH handles approvals. If a wait times out, ask the AI to check the same task again to avoid sending it twice. [Communication and wait details (Chinese)](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/tool-reference.md)

## Further reading and feedback

- [Tool and receipt reference (Chinese)](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/tool-reference.md)
- [Open an issue](https://github.com/Ryuu-64/dsh-session-tools/issues) with your DSH, Node.js, and plugin versions, your installation source, and steps to reproduce the problem. Remove API keys and private session content before posting. QQ discussion group `1129212995`.

[MIT license](https://github.com/Ryuu-64/dsh-session-tools/blob/main/LICENSE)
