# 版本与宿主兼容

[返回 README](../README.md)

## 安装来源与支持的 DSH

| 安装来源 | 支持的 DSH | 会话通信 |
| --- | --- | --- |
| `0.11.2` | `0.2.0-rc.2`、`0.2.1-rc.2`、`0.2.2-rc.1`、`0.2.2-rc.3`、`0.2.2-rc.5`、`0.3.0-rc.1`、`0.3.0-rc.2` | 新增两个版本的 Web 实测，覆盖创建、追问、按回执等待、创建卡片和侧栏往返。 |
| `0.11.1` | `0.2.0-rc.2`、`0.2.2-rc.3`、`0.2.2-rc.5`、`0.3.0-rc.1`、`0.3.0-rc.2` | 除 `0.2.2-rc.3` 仅做 SDK 回归外，其余四版均在官方 Web 宿主验证了任务、追问、按消息等待和会话侧栏导航。 |
| npm `0.10.0` | `0.2.0-rc.2`、`0.2.2-rc.3`、`0.2.2-rc.5` | 点击助手回复正文中的会话标题，在当前 DSH 窗口打开目标会话。 |
| `0.9.1` | `0.2.0-rc.2`、`0.2.2-rc.3`、`0.2.2-rc.5` | `session_send` 默认插话，显式传 `delivery: "queue"` 可排到下一轮。 |
| `0.9.0` | `0.2.0-rc.2`、`0.2.2-rc.3`、`0.2.2-rc.5` | 增加插话和子会话持续目标，沿用逐会话开关和 profile 默认值。 |
| npm `0.8.1`、`0.8.2` | `0.2.0-rc.2`、`0.2.2-rc.3` | 逐会话开关，以及对无记录会话生效的 profile 默认值。 |

使用表中任一 DSH 0.2.2 版本时，请使用 Node.js `24.9.0` 或更新的 24 系列版本。以对应版本清单中的 `engines.dsh` 和 DSH SDK peer 依赖为准。 [npm 包](https://www.npmjs.com/package/@ryuu-64/dsh-session-tools) · [源码清单](../package.json) · [安装](../README.md#install)

持续目标需要宿主的 `dsh-goal` 服务。新建或恢复目标还需对应的原生 `dsh-goal-round-driver` 处于运行状态。基础通信工具可独立运行。 [工具参考](tool-reference.md#session_goal-管理子会话的持续目标)

自定义 profile 若要提供「插件」里的默认开关，需要 DSH 的 `configForms` 和可编辑的插件配置服务。逐会话开关使用宿主认证的通信接口和 `storageDomain`，权限记录无法读取时会拒绝新投递。 [通信开关参考](tool-reference.md#当前通信开关)

### DSH 0.2.1-rc.2 和 0.2.2-rc.1 的 Web 验收

2026-12-15 使用 Windows、Node.js `24.22.3` 和 Chromium 141。将同一份 `npm pack` 生成的 Session Tools `0.11.2` 通过 `dsh plugin --profile web add` 安装到两个独立的官方 `@deepseek-ai/dsh` Web profile。两个宿主的版本豁免列表均为 `{}`，未设置 `allow-version` 或 `compatibility.json`。两版都优先检查 `engines.dsh`，另用官方检查器单独核对了 DSH peer 范围。

| 宿主 | 工具执行路径 | 回执投影读取方式 |
| --- | --- | --- |
| `0.2.1-rc.2` | `dsh-tools` 内置执行器 | 同步注册后按键读取 `stateOf(session, key)` |
| `0.2.2-rc.1` | `dsh-tool-executor-native` | 等待注册后读取 `handle.stateOf(session)` |

两版均通过 `tools.get(name)` 核对六个工具。宿主执行 `session_create` 和 `session_send`，在追问结束后按首条、追问的顺序分别调用 `session_wait`。两次等待使用同一子会话的两个不同 `messageId`，分别取回第 1 轮 `FIRST_REPLY` 和第 2 轮 `SECOND_REPLY`。四次调用的 `waitStatus` 均为 `completed`，`messageStatus` 均为 `turnCompleted`。

浏览器从父会话的创建卡片打开子会话，核对两条回复，再从右侧栏返回父会话，并从「已创建的会话」重新打开子会话。模型和审批答复由本地脚本提供。未调用外部模型或操作桌面应用，`session_create_group`、`session_goal` 和 `list_sessions` 在本次 Web 验收中仅核对注册。[复现 SDK 回归](development.md)

### DSH 0.3.0-rc.1 和 0.3.0-rc.2 适配

DSH NEXT `2.0.27-next` 对应的宿主版本是 `0.3.0-rc.1`。使用 Node.js `24.22.3`，将同一个 Session Tools `0.11.1` 安装包分别装入官方 `@deepseek-ai/dsh` 的 `0.3.0-rc.1` 和 `0.3.0-rc.2` Web 宿主。安装方式见[安装说明](README.zh-CN.md#安装)。

- `engines.dsh` 和 DSH SDK peer 均精确列出这两个 RC。全新 Web profile 通过 `dsh plugin --profile web add` 安装 tarball，未使用 `allow-version`，未写入 `compatibility.json`。官方版本检查器分别验证了引擎声明和 peer 范围。
- 插件沿用 `tools.register`。宿主的原生工具注册表执行了 `session_create`、`session_send` 和两次 `session_wait`。两条消息的 ID 不同，等待结果分别对应首条回复和追问回复。模型和审批答复由本地脚本提供。
- 在隔离的 Chromium 中，从父会话右侧「会话」页签打开已完成的子会话，核对两条回复和返回父会话的入口。未在 DSH NEXT 桌面应用或真实模型服务上验收。

### DSH 0.2.0-rc.2 和 0.2.2-rc.5 的 Web 验收

2026-12-14 在 Windows 上使用 Node.js `24.22.3`，分别为两个版本的官方 `@deepseek-ai/dsh` 新建隔离的 Web profile。用 `dsh plugin --profile web add` 安装同一份 `npm pack` 生成的 Session Tools `0.11.1`。两次查询 `dsh plugin --profile web version-exemptions` 均返回 `{}`，未使用 `allow-version` 或 `compatibility.json`。

| Web 宿主 | 官方版本检查 | 注册工具 | 追问完成后按首条、追问的回执依次等待 |
| --- | --- | --- | --- |
| `0.2.0-rc.2` | DSH peer 范围通过 | 6 个 | 第 1 轮 `FIRST_REPLY`，第 2 轮 `SECOND_REPLY` |
| `0.2.2-rc.5` | `engines.dsh` 通过，单独检查 peer 范围也通过 | 6 个 | 第 1 轮 `FIRST_REPLY`，第 2 轮 `SECOND_REPLY` |

1. 通过 `tools.get(name)` 核对 `session_create`、`session_create_group`、`session_send`、`session_wait`、`session_goal` 和 `list_sessions`。
2. 本地脚本提供模型和审批答复。宿主执行 `session_create` 派发首条任务，再执行 `session_send` 向同一子会话追问。两次 `session_wait` 均按 `sessionId` 和各自的 `messageId` 取回对应轮次和回复，状态均为 `completed` 和 `turnCompleted`。
3. 在 Chromium 141 展开父会话工具记录，点击创建卡片打开子会话，核对两条回复。从右侧栏返回父会话，再点击「已创建的会话」中的子会话，确认两条回复仍可见。

本次覆盖官方 Web 宿主和隔离浏览器，未调用外部模型或启动桌面应用。持续目标、批量创建和列举会话在本次 Web 验收中仅核对注册。自动化回归的复现步骤见[开发文档](development.md)。

### DSH 0.2.2-rc.3 适配

- 消息回执等待异步注册并保存投影句柄。注册被拒绝或句柄暂不可用时，从会话日志计算回执。`0.2.0-rc.2` 在同步注册成功后按键读取。 [Session 投影迁移指南](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.3/docs/upgrade-guide/v0.2.1-rc.2/session-projection-handles/guide.zh.md)
- `session_create` 通过 `agent.model.current()` 继承调用方下一步选定的 provider、model 和已指定的推理强度，通过 `agentPresets.presetForSession()` 读取已记录的预设。`0.2.0-rc.2` 通过宿主投影读取相应的选择。 [模型选择实现](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.3/packages/core/agent/src/model-selection.ts) · [Session 投影迁移指南](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.3/docs/upgrade-guide/v0.2.1-rc.2/session-projection-handles/guide.zh.md)
- 工具仍通过 `tools.register` 注册。`0.2.2-rc.3` 的真实宿主测试组合由官方 native 工具执行器运行模型发起的调用，并覆盖会话创建、发送、恢复、等待和取消。 [工具注册接口](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.3/packages/core/tools/README.md) · [官方基础组合](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.3/packages/bundle/base/cordis.patch.yml)

## 0.8.0

npm 上的 `0.8.0` 面向 DSH `0.2.0-rc.2`，新增逐会话通信控制和「会话」右侧栏。自定义宿主需提供 `storageDomain`、`typert`、`connection`，以及原生会话菜单、UI primitives 和右侧栏。 [0.8.0 发布说明](release-0.8.0.md)

## 0.7.0 中的 0.2 适配

`0.7.0` 增加 DSH `0.2.0-rc.2` 的兼容，保留原有 peer 范围；不声明支持 `0.2.1-alpha.1`，也不新增返回入口。npm 上已经发布的 `0.6.0` 不含本次适配，升级时请核对实际安装的插件版本。

- 0.2 的创建卡片经公开 `uiWorkspace.openSession` 导航；旧宿主仍使用 `sessions.open`。插件等待真实导航服务注入，宿主负责主视图的持有、切换和释放，不额外开一个读取引用
- 消息使用独立生产者来源 `tool-session`（`form=relay`）。0.2 的 V4 日志拒绝旧的 `kind=plugin` 包装；旧 V3 日志允许并保留这个生产者来源。回执中的会话和消息身份不变
- 开发 SDK、锁文件与真实宿主回归固定为 `0.2.0-rc.2`；新增的 peer 分支只接受这个确切版本，不把未知未来 RC 或 alpha 包含进来

## 0.6.0 升级说明

从 0.5.4 升级时，请检查以下兼容边界：

- Node 支持范围为 `^22.19.0 || ^24.0.0`，宿主回归基线仍是 DSH `0.1.5-rc.2`
- `session_create` / `session_send` 返回消息回执。要继续查询同一次消息，请保存并一起传入 `sessionId` 和 `messageId`；只传会话 id 的 `session_wait` 返回会话概况
- 判断消息结果时同时检查 `waitStatus` 和 `messageStatus`。`turnCompleted` 只表示所属轮次正常结束，业务是否成功仍需阅读结果；超时或调用方取消后不要自动重发
- 未指定的会话标题现在由首条任务生成并固定，不额外调用模型，后续消息不会触发自动改名

此版本包含审批、消息结果归属、等待取消与资源清理、会话卡片、标题、最近活动排序及文档修正。测试范围和已知限制见[工具参考](tool-reference.md)和[开发文档](development.md)。

## 宿主要求与验收范围

本节以 DSH `0.1.5-rc.2` 为基线。能否加载取决于宿主提供的服务，不能只按“桌面版”或“无界面”判断。

- **加载必需服务**：`tools`、`agents`、`sessionTitle`、`workspaceRegistry`、`agentDefaultModel`，见[插件的注入声明](../lib/index.js)。即使不填 `workspacePath`，也不能省略 `workspaceRegistry`
- **执行时还需要的能力**：新建和发送会话消息需要 `approval`、`sandboxPolicy` 的公开权限接口；缺失时停止。列出会话和查找已关闭的发送目标需要 `sessionQuery`；关闭会话的日志读取使用 `sessionPersistence`，或兼容宿主提供的 `sessionQuery.readSession`
- **官方配置证据**：同版本的 [Web 组合加载 workspace](https://github.com/deepseek-ai/deepseek-harness/blob/fb2c4b9e698e30edb738bca4cf0618587db7d203/packages/bundle/web-app/cordis.patch.yml#L75-L76)，[Desktop 复用 Web 组合](https://github.com/deepseek-ai/deepseek-harness/blob/fb2c4b9e698e30edb738bca4cf0618587db7d203/apps/desktop-host/config/desktop.cordis.patch.yml#L1-L6)。workspace 并非桌面版独有。缺少该服务的 headless 配置无法加载本插件；不能据此宣布所有 headless 配置可用
- **已运行的宿主回归**：使用仓库的[临时 Loader 配置](../test/helpers/real-host.mjs)和[可重启 JSONL 配置](../test/helpers/message-receipts-host.mjs)，加载真实 rc.2 宿主组件；最近活动排序测试另加载真实 `sessionQuery`。这些是测试专用配置，模型请求与人工审批答复使用脚本替代，不是完整的官方 Web 或 Desktop profile 验收

服务出现在官方配置中，与本插件已在该完整配置中通过验收，是两件事。本节的旧版宿主回归不覆盖完整 Web 浏览器或 Desktop UI 的端到端使用，也不能单独证明其他宿主配置或 DSH 0.2 可用。0.7.0 的 0.2 适配与现有回归范围见[开发文档](development.md)。

### 更新与结果校验边界

当前源码在最后一个插件实例卸载时等待已开始的通信存储操作完成，然后关闭 storageDomain。加载新实例后，会重新打开原有记录。若旧版已在当前进程中打开存储，升级后须重启一次，以释放旧版持有的存储。

rc.2 的 strict Remote 描述符用于声明接口约定；结果的 `create().parse` 不会被 Gateway 自动调用。服务端从经过校验的存储记录构造返回值，浏览器另行核对权限布尔值、revision 和保存状态，不能将描述符声明单独视作结果严格校验证据。
