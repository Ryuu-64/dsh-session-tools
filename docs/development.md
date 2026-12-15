# 开发与回归检查

[返回 README](../README.md)

本页说明自动化回归的范围。独立 Web profile 的验收记录见[兼容说明](compatibility.md)。

## 开发与回归检查

默认测试基线固定为 DSH `0.2.0-rc.2`。使用 Node `22.19.0`（22 系列最低支持版本）或 Node `24`：

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run check
```

`package-lock.json` 固定默认基线的依赖图。开发依赖和 `overrides` 把宿主组件固定在同一版本，避免上游宽松 peer 范围混入其他预发布版本。CI 在 Node 24 上验证七个基线，并在 Node 22.19.0 上额外验证 DSH `0.2.0-rc.2`。一套基线失败时，其他任务继续运行。

在独立副本中使用 Node 24.22.3 或更新的 24 系列版本运行下列命令。脚本改写该副本的测试依赖并删除锁文件，由下一步重新生成。每个版本使用新的副本。将第一行的版本号换成 `0.2.2-rc.1`、`0.2.2-rc.3`、`0.2.2-rc.5`、`0.3.0-rc.1` 或 `0.3.0-rc.2` 可检查其他基线。

```sh
node scripts/test-baseline.mjs 0.2.1-rc.2
npm install --ignore-scripts --no-audit --no-fund
npm run check
```

`0.2.1-rc.2` 使用 Cordis 4.0.5、Schemastery 3.18.5 和 `dsh-tools` 内置执行器。三个 0.2.2 基线使用 Cordis 4.1.0、Schemastery 3.19.0 和 `dsh-tool-executor-native`。两个 0.3 基线通过 `dsh-tool-registry-native` 选择原生注册表，分别加载 `dsh-session-store` 和 `dsh-session-data-persisted`。检查点用例通过 `sessionProjectionCache.write` 持久化，再用 `sessionData` 在重启前后读取。

消息回执回归覆盖真实收件箱、轮次终态、JSONL 冷读、投影检查点、宿主重新加载和恢复修复。模型内容由本地脚本提供。

插话测试通过真实收件箱核对排队、领取和所属轮次。持续目标测试加载原生目标服务与续跑驱动，覆盖首条任务来源、轮次上限、暂停恢复和重启后读取授予记录。

会话排序回归覆盖真实 `sessionQuery` 的创建时间顺序与会话活动时间顺序不同、仅改标题、稳定同值排序、`limit=1`、崩溃恢复与真实取消、重启冷读、日志追加/缩短/替换/不完整尾部、缓存失效和读句柄清理。`node --test test/session-activity*.test.mjs` 可单独运行；旧日志开销测试会输出本次环境的实际耗时和读取次数。

测试分层：

- 策略和边界单元测试：用小型服务替身覆盖输入校验、权限组合、并发和取消时序
- 真实宿主集成：临时配置经官方 Cordis Loader 加载真实工具运行时、AgentLoop、审批、工作区和 JSONL 持久化；仅模型请求和人工审批答复使用脚本边界，不发送真实网络请求或用户消息
- 正式安装回归：运行 `npm pack`，在全新临时 npm 消费者里安装 tarball 与固定宿主 SDK，不使用 `--force`、`--legacy-peer-deps` 或源码链接；`npm ls --all` 检查 peer 图，再从安装入口执行创建、发送、等待、列表及 JSONL 来源回读
- [发布物重放回归](../test/packed-replay.test.mjs)运行 `npm pack`，经 Loader 加载解包后的插件。脚本模型读取工具回复里的回执，在追问完成后依次查询首条任务和追问。关闭调用方后，从 JSONL 核对两条消息的 ID、轮次、状态和回复，再用打包的客户端、官方 SlotCore 与 React 验证创建卡片和导航回调。可用 `node --test test/packed-replay.test.mjs` 单独运行这一项。浏览器验收另见[兼容说明](compatibility.md)
- 0.2 客户端生命周期：加载对应基线的 Cordis、SlotRegistry、Session Controller、Gateway、UIWorkspace 与 Layout 发布包，验证迟到注入、历史读取中选择、重复点击、跨会话替换、失败读取、两套窗口根上下文、插件与导航服务卸载/重载。Remote、连接、未使用的外壳控件和未渲染的 primitives 使用脚本边界
- 资源清理：测试拥有并关闭临时目录、Agent、读句柄和计时器；默认等待预算还通过独立子进程正常退出回归，不能依赖强制结束进程来通过

首次消息投递前的取消回归用服务替身检查 `detachSession` / `dispose` 调用；真实宿主还覆盖了标题清理后没有可见内容、因而创建失败且未投递消息的路径。这些测试没有覆盖真实持久化写入或关闭失败的故障注入，不能证明所有失败都会完全回滚。

兼容声明限于上述七个固定 RC。安装测试核对每个 DSH peer 是否列出当前基线，并在 0.3 基线上调用官方版本检查器分别验证七版的引擎声明和 peer 范围。新增宿主版本需要重新检查接口、安装和运行回归。
