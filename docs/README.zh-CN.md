# @ryuu-64/dsh-session-tools · DeepSeek Harness 会话工具插件

[English](https://github.com/Ryuu-64/dsh-session-tools/blob/main/README.md) | 简体中文

npm 包：[@ryuu-64/dsh-session-tools](https://www.npmjs.com/package/@ryuu-64/dsh-session-tools) · 由 [Ryuu-64](https://github.com/Ryuu-64) 维护。 · [插件页面](https://www.ryuu64.top/dsh/dsh-session-tools/)

会话工具是 [DeepSeek Harness（DSH）](https://github.com/deepseek-ai/deepseek-harness) 的插件。它让 AI 新建会话、跨会话发消息，并按任务回执取回对应回复。可以把多个任务并行派出去，完成一项就先收回一项。

| 工具 | 用途 |
| --- | --- |
| `session_create` | 新建会话，并可同时派发第一条任务。 |
| `session_send` | 给已有会话发消息或追发任务，取得消息回执。 |
| `session_wait` | 按回执等待并取回这条任务对应的回复，也可以同时等多条回执。 |

![DSH 会话中的已创建会话卡片和 SQLite 建议，右侧会话面板列出新建的会话](https://raw.githubusercontent.com/Ryuu-64/dsh-session-tools/main/docs/screenshots/session-create-card.png)

*点击卡片上的「SQLite 与 PostgreSQL」即可打开新会话，也可以从右侧「会话」页签打开。*

## 安装

**Session Tools 0.11.2** 新增支持 DSH `0.2.1-rc.2` 和 `0.2.2-rc.1`，均无需设置版本例外。请使用 0.11.2 安装包，已发布的 0.11.1 未声明支持这两个版本。

从源码打包时，在源码目录运行 `npm pack --ignore-scripts`。安装时把下方示例路径换成 `.tgz` 文件的完整路径。

**桌面版**

```sh
dsh plugin --profile desktop add "/path/to/ryuu-64-dsh-session-tools-0.11.2.tgz"
```

**Web 版**

```sh
dsh plugin --profile web add "/path/to/ryuu-64-dsh-session-tools-0.11.2.tgz"
```

0.11.2 继续支持 DSH `0.2.0-rc.2`、`0.2.2-rc.3`、`0.2.2-rc.5`、`0.3.0-rc.1`（DSH NEXT 2.0.27-next）和 `0.3.0-rc.2`。这五个版本也可以把路径换成 `@ryuu-64/dsh-session-tools@0.11.1` 安装已发布的版本。

上述 DSH 0.2.2 版本请使用 Node.js 24.9.0 或更新的 24 系列版本，0.3 版本请使用 24.22.3 或更新的 24 系列版本。各版本的实测环境和限制见[兼容说明](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/compatibility.md)。

## 派出第一个任务

在 DSH 会话里输入：

> 请另开一个叫「SQLite 与 PostgreSQL」的会话，比较两者在本地单人记账应用中的优缺点，然后把建议告诉我。

如果 DSH 弹出确认，批准创建。新会话处理完后，AI 可以把这次任务的结果带回当前会话。点击 AI 回复正文里的会话标题链接，或点「已创建会话」卡片里的标题，就能在当前 DSH 窗口打开目标会话。

接着可以说「给『SQLite 与 PostgreSQL』会话追问备份与恢复。等这条追问处理完，再把回复带回这里」。AI 可以用这条追问的回执取回对应回复。

给新会话派任务时，把背景、文件路径和预期结果一起写进任务。它只收到你交给它的任务文本，当前会话的完整历史不会随之发送。

有几项可以独立检查时，可以说「把安装、版本和通知检查拆到三个会话并行执行，完成后汇总」。父会话的「并行会话」卡片会标出启动失败、未启动和处理失败的数量。展开查看各项首轮状态，点会话名阅读完整回复。右侧「已创建的会话」显示最近一轮状态，悬停可核对首轮结果。

以下行为适用于当前源码构建。单独创建和批量创建默认沿用父工作区，也可以指定另一工作区或要求未分组。想在启动前选择时，可以说「先用 `askBeforeStart` 让我选择在哪里执行这些建议任务」。支持提问的宿主会提供当前会话、单项和全部启动选项。默认仅显示完成通知。选择「继续父会话一次」可能额外使用模型额度。

在左侧工作区列表里，同一工作区的子会话缩进在父会话下。点父会话行尾的箭头可以展开或收起。工作区只显示部分会话时，仍会为可见的子会话保留父会话入口。把子会话拖到顶层会话旁的蓝线处，可以单独显示。把它拖到原父会话行的中间，或拖到同组子会话旁的蓝线处，可以放回。会话菜单也有「移到顶层」和「放回父会话下」。子会话的右栏保留创建来源。

父会话菜单里可以折叠或展开所有子会话。折叠行显示优先级最高的状态和数量，悬停摘要可查看其余计数。「归档父子会话…」让你选择仅归档父项或一起归档当前嵌套的后代。移到顶层、单独置顶和其他工作区的会话不在此范围内。宿主原有的「归档会话」仍只操作当前会话。归档中间层后，子项会暂时显示在同工作区最近的未归档祖先下。

父会话菜单可以请求停止正在执行的子任务。展开并行卡片也可以只停止该批任务的当前轮次。取消等待、停止当前轮次和暂停持续目标分别操作。

给忙碌会话的消息默认排到下一轮。要提前插入，可以要求 AI 使用 `steer`。发送卡会根据消息回执更新。已归档的目标不接收新消息，恢复后需要重新决定是否发送。

启用 DSH 目标服务和续跑驱动后，你可以在父会话中要求 AI 给直接子会话设置带轮次上限的持续目标。父会话可以查看、修改、暂停、恢复或清空自己授予的目标。 [目标和消息回执](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/tool-reference.md)

## 会话通信设置

- **设置当前会话**：顶部「会话通信与相关会话」按钮打开右侧「会话」页签。你可以分别控制接收和发送，也可以用左侧会话的「…」菜单打开「会话通信…」。
- **查看来源**：在接收方的「会话」页签中，点击顶部的「返回『会话名』」可以打开原来的会话。「给本会话发过消息的会话」也包含创建时发来首条任务的会话。同一个发送方只显示一行，点击会话名即可打开。
- **设置整个 profile 的默认值**：打开左侧「插件」，找到「会话工具」并点组件行的「配置」。两项初始值均开启。保存后，默认值对未单独设置的会话生效，重启后继续使用。

关闭开关会拒绝相应的新投递，已接收的任务继续运行。关闭发送也会阻止创建带首条消息的新会话。插件只在普通会话之间派任务，审批仍由 DSH 决定。等待超时后，可请 AI 继续查同一次任务的结果，避免重复派发。 [通信开关和等待规则](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/tool-reference.md)

## 详细文档与反馈

- [版本与宿主兼容](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/compatibility.md) · [工具和消息回执](https://github.com/Ryuu-64/dsh-session-tools/blob/main/docs/tool-reference.md)
- [提交 Issue](https://github.com/Ryuu-64/dsh-session-tools/issues) 时，请附上 DSH、Node.js 和插件版本、安装来源和复现步骤。请移除 API 密钥和私密会话内容。QQ 交流群 `1129212995`。

[MIT 许可证](https://github.com/Ryuu-64/dsh-session-tools/blob/main/LICENSE)
