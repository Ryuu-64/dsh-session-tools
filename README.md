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

**Session Tools 0.11.2** adds DSH `0.2.1-rc.2` and `0.2.2-rc.1` without a version exemption. For these hosts, use the 0.11.2 tarball. The published 0.11.1 package excludes both versions.

To build the tarball, run `npm pack --ignore-scripts` in the source directory. Replace the example path with the full path to your file.

**Desktop**

```sh
dsh plugin --profile desktop add "/path/to/ryuu-64-dsh-session-tools-0.11.2.tgz"
```

**Web**

```sh
dsh plugin --profile web add "/path/to/ryuu-64-dsh-session-tools-0.11.2.tgz"
```

DSH `0.2.0-rc.2`, `0.2.2-rc.3`, `0.2.2-rc.5`, `0.3.0-rc.1` (DSH NEXT 2.0.27-next) and `0.3.0-rc.2` also work with 0.11.2. On those five hosts you can also install the published build by replacing the path with `@ryuu-64/dsh-session-tools@0.11.1`.

Use Node.js 24.9.0 or later in the 24.x line for the supported 0.2.2 builds and 24.22.3 or later in the same line for 0.3. See the [compatibility notes](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/compatibility.md) for tested hosts and limits.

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

- [Host compatibility (Chinese)](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/compatibility.md) · [Tool and receipt reference (Chinese)](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/tool-reference.md)
- [Open an issue](https://github.com/Ryuu-64/dsh-session-tools/issues) with your DSH, Node.js, and plugin versions, your installation source, and steps to reproduce the problem. Remove API keys and private session content before posting. QQ discussion group `1129212995`.

[MIT license](https://github.com/Ryuu-64/dsh-session-tools/blob/main/LICENSE)
