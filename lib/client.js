/**
 * Browser half: render the `session_create` tool card as something the person
 * can act on. The host half persists an explicit target in presentationMeta;
 * this half uses that durable identity, never an id guessed from the receipt.
 *
 * Loaded by the browser module table as a CJS closure factory; `require` resolves
 * only platform seeds and other registered bundles.
 */
window.__ModuleLoader__.load({
	id: "@ryuu-64/dsh-session-tools",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		const react = require("react");
		const { MenuItemButton, Modal, Button, Switch, Tag, ReferenceIconRegular, SettingsForm, SettingsFormModel, Toast, Tooltip,
			DisclosureRow, IconSendOutlineRegular, IconClockOutlineRegular, IconNewChatOutlineRegular,
			IconGoalOutlineRegular, IconSearchOutlineRegular, IconContextInjectionOutlineRegular,
			IconChevronDownOutlineRegular, IconChevronUpOutlineRegular, IconInspectOutlineRegular,
			IconCodeOutlineRegular } = require("@deepseek-ai/dsh-client-ui-primitives");

		/** Slots this client half needs before it can register anything. */
		const inject = ["slots", "sessions"];

		const UI_LOCALE = "session-tools.ui";
		const delegationHeadingClass = "dsh-session-tools-delegation-heading";
		const uiCopy = {
			zh: {
				createUnavailable: "没有可用的会话创建结果",
				createError: "创建会话失败",
				creating: "正在创建会话…",
				session: "会话",
				relayFrom: "来自会话",
				relayReceived: "收到会话消息",
				relayReceivedFrom: "收到「{title}」会话的消息",
				relayOpen: "打开来源会话「{title}」",
				relayArchived: "{title}（已归档）",
				relayUnavailable: "来源会话不可用",
				relayUnknown: "来源会话无法确认",
				created: "已创建会话",
				nestedExpand: "展开子会话",
				nestedCollapse: "折叠子会话",
				foldAll: "折叠所有子会话",
				archiveTree: "归档父子会话…",
				archiveChoice: "归档哪些会话？",
				archiveParent: "仅归档父会话",
				archiveAll: "一起归档（{count}）",
				archiveNote: "下列子会话仍嵌套在「{title}」下。归档不会强制停止运行中的任务。失败的会话会保留。",
				stopGroup: "停止本组任务…",
				stopChildren: "停止子会话任务…",
				stopConfirm: "请求停止（{count}）",
				stopNote: "只停止下列子会话正在执行的轮次。父会话、排队消息和持续目标不受影响。",
				bulkEmpty: "没有可操作的会话。",
				bulkDone: "已归档 {count} 个会话",
				stopDone: "已请求停止 {count} 个任务",
				bulkFailed: "未操作或未能确认",
				back: "取消",
				finishedNotice: "「{title}」的子会话已结束 {count} 项",
				noticeFailed: "其中 {count} 项失败",
				unfoldAll: "展开所有子会话",
				"fold.total": "{count} 个子会话",
				"fold.pending": "{count} 待输入",
				"fold.failed": "{count} 失败",
				"fold.running": "{count} 进行中",
				"fold.unread": "{count} 未读",
				nestedDetach: "移到顶层",
				nestedRestore: "放回父会话下",
				untitledSession: "未命名",
				sending: "正在发送消息",
				sendError: "发送消息时出错",
				sendArchived: "目标已归档，消息未发送",
				modeQueue: "排到下一轮",
				modeSteer: "下一步前插入",
				sent: "已发送消息",
				delegationAction: "发送并等待",
				delegationSend: "发送消息",
				delegationSubmitted: "已提交消息",
				delegationDiscarded: "消息已移出队列",
				delegationWaitPending: "发送后等待目标会话处理",
				delegationSteps: "交办步骤",
				waitAction: "等待会话处理",
				waitDelivered: "消息已送达",
				waitCompleted: "会话已处理消息",
				waitOverview: "查看会话状态",
				waitError: "读取会话状态失败",
				batchWait: "等待会话回执",
				batchWaitEnded: "等待已结束",
				batchWaitTimedOut: "等待已超时",
				batchWaitStopped: "已停止等待",
				batchWaitTargets: "{count} 条消息",
				batchWaitPartial: "已返回 {returned} 条，待返回 {pending} 条",
				batchWaitPendingCount: "{count} 条待返回",
				batchWaitPending: "待返回",
				batchWaitProcessed: "已处理",
				batchWaitFailed: "处理失败",
				batchWaitResult: "调用结果",
				inspectShort: "查看",
				waitTimedOutShort: "等待超时",
				waitCancelledShort: "已停止等待",
				receiptStatusWithWait: "{status}（{notice}）",
				openNamedSession: "打开会话「{title}」",
				archivedTarget: "{title}（已归档）",
				waitTimeout: "等待超时。可以请 AI 继续查看这条消息的结果。",
				waitCancelled: "已停止等待，目标会话继续处理。",
				activityArguments: "参数",
				goalAction: "管理持续目标",
				goalError: "持续目标操作失败",
				"goal.get": "查看持续目标",
				"goal.set": "设置持续目标",
				"goal.pause": "暂停持续目标",
				"goal.resume": "恢复持续目标",
				"goal.clear": "清除持续目标",
				listAction: "查找会话",
				listError: "查找会话失败",
				listCount: "{count} 条结果",
				reading: "正在读取设置…",
				readingDuringSave: "已读取当前设置，保存请求仍未结束；暂不能再次更改。",
				synced: "设置已在其他页面更改，已同步最新状态。",
				readFailed: "状态未知，暂时无法读取设置。请重试。",
				saving: "正在保存…",
				savePending: "保存结果尚未确认，仍在等待。不会重复提交；关闭面板不会取消更改。",
				conflict: "设置已在其他页面更改。已显示最新设置，请确认后再操作。",
				saveUnconfirmed: "保存结果暂无法确认，正在重新读取；不会自动重复保存。",
				disconnected: "连接已断开，状态未知。恢复连接后会重新读取。",
				on: "开启",
				off: "关闭",
				unknown: "未知",
				close: "关闭",
				communication: "会话通信",
				communicationMenu: "会话通信…",
				receive: "接收其他会话消息",
				receiveHelp: "关闭后，本插件的新消息不会送达或排队。已接收的消息继续处理，历史仍可查看。",
				send: "向其他会话发送",
				sendHelp: "也控制创建带首条消息的新会话。",
				communicationHelp: "仅控制本插件的新消息。关闭接收后，新消息未送达、未排队；已经接收的消息继续处理，历史仍可查看。",
				readAgain: "重新读取",
				noRelated: "暂无相关会话。",
				creationDetailsUnavailable: "无法读取首条消息状态。",
				creationRetry: "重试",
				creationStatus: "首条消息 · {status}",
				latestStatus: "最近一轮 · {status}",
				needsInput: "待输入",
				openCreatedSession: "打开会话「{title}」",
				"creation.delivered": "已接收",
				"creation.turnCompleted": "已完成",
				"creation.failed": "失败",
				"creation.blocked": "已受阻",
				"creation.discarded": "已移出队列",
				"creation.cancelled": "已取消",
				"creation.interrupted": "已中断",
				related: "相关会话",
				openParent: "返回「{title}」",
				messageSources: "给本会话发过消息的会话",
				messageSourcesUnavailable: "无法读取消息来源。",
				messageSourcesUnresolved: "部分历史消息的来源无法确认。",
				archivedSession: "已归档",
				unavailableSession: "无法打开",
				createdSessions: "已创建的会话",
				createGroup: "并行会话",
				runHere: "在当前会话执行",
				wakeParent: "已请求完成后继续父会话一次",
				groupPreparing: "{count} 个任务待启动",
				groupChildCount: "{count} 个子会话",
				groupSingleChild: "1 个子会话",
				groupStarted: "已启动 {count}/{total}",
				groupFailures: "{count} 项启动失败",
				groupSkipped: "{count} 项未启动",
				groupRunFailed: "{count} 项处理失败",
				groupCallDetails: "调用详情",
				groupCallOutput: "输出",
				groupStartFailed: "启动失败",
				groupStartCancelled: "未启动",
				crossWorkspace: "跨工作区 · {name}",
				ungrouped: "未分组",
				running: "正在处理",
				idle: "空闲",
				stateUnknown: "状态未知",
				collapse: "收起列表",
				expand: "展开更多（{count}）",
				openRelations: "会话通信与相关会话",
				sidebarUnavailable: "会话工具不可用：宿主未提供会话工具停靠接口",
				"status.queued": "已排队",
				"status.discarded": "取消",
				"status.cancelled": "取消",
				"status.interrupted": "中断",
				"status.failed": "目标会话处理失败",
				"status.incomplete": "未完整结束",
				"status.blocked": "目标会话已阻止处理",
				"status.unknown": "暂无法确认",
			},
			en: {
				createUnavailable: "Session creation result unavailable",
				createError: "Could not create session",
				creating: "Creating session…",
				session: "Session",
				relayFrom: "From session",
				relayReceived: "Received a session message",
				relayReceivedFrom: "Received a message from {title}",
				relayOpen: "Open source session: {title}",
				relayArchived: "{title} (archived)",
				relayUnavailable: "Source session unavailable",
				relayUnknown: "Unable to identify source session",
				created: "Session created",
				nestedExpand: "Expand child sessions",
				nestedCollapse: "Collapse child sessions",
				foldAll: "Collapse all child sessions",
				archiveTree: "Archive parent and children…",
				archiveChoice: "Which sessions should be archived?",
				archiveParent: "Parent only",
				archiveAll: "Archive together ({count})",
				archiveNote: "These sessions are nested under “{title}”. Archiving will not force active tasks to stop. Sessions that cannot be archived will stay in place.",
				stopGroup: "Stop tasks in this group…",
				stopChildren: "Stop child tasks…",
				stopConfirm: "Request stop ({count})",
				stopNote: "Stop only the current turns listed below. The parent, queued messages and ongoing goals are unaffected.",
				bulkEmpty: "No eligible sessions.",
				bulkDone: "Archived {count} sessions",
				stopDone: "Requested stop for {count} tasks",
				bulkFailed: "Skipped or unconfirmed",
				back: "Cancel",
				finishedNotice: "{count} child tasks ended under “{title}”",
				noticeFailed: "{count} failed",
				unfoldAll: "Expand all child sessions",
				"fold.total": "{count} nested",
				"fold.pending": "{count} need input",
				"fold.failed": "{count} failed",
				"fold.running": "{count} running",
				"fold.unread": "{count} unread",
				nestedDetach: "Move to top level",
				nestedRestore: "Move back under parent",
				untitledSession: "Untitled",
				sending: "Sending message",
				sendError: "Error while sending message",
				sendArchived: "Target archived, message not sent",
				modeQueue: "Next turn",
				modeSteer: "Before next step",
				sent: "Message sent",
				delegationAction: "Send and wait",
				delegationSend: "Send message",
				delegationSubmitted: "Message submitted",
				delegationDiscarded: "Message removed from queue",
				delegationWaitPending: "Wait for the target session after sending",
				delegationSteps: "Delegation steps",
				waitAction: "Waiting for session",
				waitDelivered: "Message delivered",
				waitCompleted: "Session processed the message",
				waitOverview: "Checked session status",
				waitError: "Could not read session status",
				batchWait: "Wait for session receipts",
				batchWaitEnded: "Wait ended",
				batchWaitTimedOut: "Wait timed out",
				batchWaitStopped: "Wait stopped",
				batchWaitTargets: "Messages: {count}",
				batchWaitPartial: "{returned} returned, {pending} pending",
				batchWaitPendingCount: "Pending: {count}",
				batchWaitPending: "Pending",
				batchWaitProcessed: "Processed",
				batchWaitFailed: "Failed",
				batchWaitResult: "Call result",
				inspectShort: "View",
				waitTimedOutShort: "wait timed out",
				waitCancelledShort: "wait stopped",
				receiptStatusWithWait: "{status} ({notice})",
				openNamedSession: "Open session: {title}",
				archivedTarget: "{title} (archived)",
				waitTimeout: "Wait timed out. Ask the AI to check this message again.",
				waitCancelled: "Stopped waiting. The target session continues.",
				activityArguments: "Arguments",
				goalAction: "Manage persistent goal",
				goalError: "Persistent goal operation failed",
				"goal.get": "Check persistent goal",
				"goal.set": "Set persistent goal",
				"goal.pause": "Pause persistent goal",
				"goal.resume": "Resume persistent goal",
				"goal.clear": "Clear persistent goal",
				listAction: "Find sessions",
				listError: "Could not find sessions",
				listCount: "Results: {count}",
				reading: "Loading settings…",
				readingDuringSave: "Settings loaded. Wait for the current save to finish before making another change.",
				synced: "Settings changed in another view. The latest values are shown.",
				readFailed: "Could not read the current settings. Try again.",
				saving: "Saving…",
				savePending: "The save is still pending. Closing this panel does not cancel the change.",
				conflict: "Settings changed in another view. Review the latest values before trying again.",
				saveUnconfirmed: "Could not confirm the save. Reloading settings without retrying the change.",
				disconnected: "Disconnected. Settings will reload when the connection returns.",
				on: "On",
				off: "Off",
				unknown: "Unknown",
				close: "Close",
				communication: "Session communication",
				communicationMenu: "Session communication…",
				receive: "Receive messages from other sessions",
				receiveHelp: "When off, new messages from this plugin are rejected before delivery or queuing. Accepted messages continue, and history stays visible.",
				send: "Send messages to other sessions",
				sendHelp: "Also controls creating sessions with a first message.",
				communicationHelp: "Applies to new messages from this plugin. Turning off receiving rejects new messages before delivery or queuing. Accepted messages continue, and history remains visible.",
				readAgain: "Reload settings",
				noRelated: "No related sessions yet.",
				creationDetailsUnavailable: "Could not load the first-message status.",
				creationRetry: "Retry",
				creationStatus: "First message · {status}",
				latestStatus: "Latest turn · {status}",
				needsInput: "Needs input",
				openCreatedSession: "Open session: {title}",
				"creation.delivered": "Received",
				"creation.turnCompleted": "Completed",
				"creation.failed": "Failed",
				"creation.blocked": "Blocked",
				"creation.discarded": "Removed from queue",
				"creation.cancelled": "Cancelled",
				"creation.interrupted": "Interrupted",
				related: "Related sessions",
				openParent: "Back to “{title}”",
				messageSources: "Sessions that sent messages to this session",
				messageSourcesUnavailable: "Could not load message sources.",
				messageSourcesUnresolved: "Some older messages have no confirmed source.",
				archivedSession: "Archived",
				unavailableSession: "Unavailable",
				createdSessions: "Created sessions",
				createGroup: "Parallel sessions",
				runHere: "Do it here",
				wakeParent: "One parent continuation requested",
				groupPreparing: "{count} tasks to start",
				groupChildCount: "{count} child sessions",
				groupSingleChild: "1 child session",
				groupStarted: "Started {count}/{total}",
				groupFailures: "{count} failed to start",
				groupSkipped: "{count} not started",
				groupRunFailed: "{count} failed during processing",
				groupCallDetails: "Call details",
				groupCallOutput: "Output",
				groupStartFailed: "Could not start",
				groupStartCancelled: "Not started",
				crossWorkspace: "Other workspace · {name}",
				ungrouped: "Ungrouped",
				running: "Processing",
				idle: "Idle",
				stateUnknown: "Status unknown",
				collapse: "Show less",
				expand: "Show more ({count})",
				openRelations: "Session communication and related sessions",
				sidebarUnavailable: "Session Tools unavailable: this host does not support docked session tools",
				"status.queued": "Queued",
				"status.discarded": "Cancelled",
				"status.cancelled": "Cancelled",
				"status.interrupted": "Interrupted",
				"status.failed": "Target session failed to process the message",
				"status.incomplete": "Incomplete",
				"status.blocked": "Processing blocked by target",
				"status.unknown": "Unable to confirm",
			},
		};
		const fallbackTranslate = (key, params = {}) => (uiCopy.zh[key] ?? key)
			.replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(params, name) ? String(params[name]) : match);
		let translate = fallbackTranslate;

		/**
		* Flatten a settled result's content blocks, mirroring how `ui-tool` reads
		* them: text blocks verbatim, anything else as JSON.
		* @param node - a candidate settled result node.
		* @returns the flattened text, or "" when this is not a result node.
		*/
		function resultText(node) {
			if (node === null || typeof node !== "object" || !Array.isArray(node.content)) return "";
			return node.content
				.map((part) => (part !== null && typeof part === "object" && part.type === "text" && typeof part.text === "string"
					? part.text
					: JSON.stringify(part)))
				.join("\n");
		}

		function openToolSession(openSession, sessionId) {
			try {
				openSession(sessionId);
			} catch (error) {
				console.error("[session-tools] opening the session failed:", error);
			}
		}
		const createdSessionId = value => typeof value === "string" &&
			/^session-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u.test(value);

		/**
		* Read only the successful ToolResultNode's durable presentation metadata.
		* rc.2 projects event.data.meta here; canonical value is not persisted.
		* Old receipts cannot prove identity, even when only one id is visible.
		* @param block - the running or settled tool call block handed to the slot.
		* @returns the session id and optional title, or undefined.
		*/
		function readCreatedSession(block) {
			if (block === null || typeof block !== "object" || block.kind !== "tool-result" || block.isError !== false) return undefined;
			const meta = block.meta;
			if (meta === null || typeof meta !== "object" || Array.isArray(meta)) return undefined;
			if (!createdSessionId(meta.sessionId)) return undefined;
			return { sessionId: meta.sessionId, title: typeof meta.title === "string" ? meta.title : undefined };
		}

		function sessionTarget(id, title, archived, onOpen, t, detail = false) {
			const label = archived ? t("archivedTarget", { title }) : title;
			const ellipsis = { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
			const detailProps = { className: "dsh-session-tools-receipt-title" };
			if (!onOpen || archived) return react.createElement("span", { title: label, ...(detail ? detailProps : { style: ellipsis }) }, label);
			return react.createElement("button", {
				type: "button", title: label, "aria-label": t("openNamedSession", { title: label }),
				onClick: event => { event?.stopPropagation(); onOpen(); },
				onKeyDown: event => { if (event.key === "Enter" || event.key === " ") event.stopPropagation(); },
				...(detail ? detailProps : { style: { ...ellipsis, border: 0, background: "none", padding: 0, cursor: "pointer",
					font: "inherit", color: "var(--dsw-alias-label-secondary)", textDecoration: "underline", textUnderlineOffset: 2, textAlign: "start" } }),
				"data-session-tools-target": id,
			}, label);
		}

		function ToolActivityRow({ block, icon: Icon, heading, titleClassName, running, useDisclosure, summary, detail, input, inspect,
			structured = false, t }) {
			const { expanded, toggle } = useDisclosure();
			const canInspect = typeof inspect === "function";
			const canExpand = block?.phase !== "preparing" && (!!detail || !!input || canInspect);
			const open = canExpand && expanded;
			const inline = summary && react.createElement("span", { style: { display: "inline-flex", alignItems: "baseline", minWidth: 0,
				gap: 5, marginInlineStart: 5, fontSize: "var(--dsh-content-font-size-secondary, 13px)" } },
				react.createElement("span", { "aria-hidden": true, style: { flex: "none" } }, "·"), summary);
			return react.createElement(DisclosureRow, {
				icon: react.createElement(Icon, { size: 14 }), title: heading, titleClassName, running,
				open, onToggle: toggle, expandable: canExpand, expandOnRowClick: true, keepContentWhenOpen: true,
				collapsedContent: inline, className: "dsh-session-tools-tool",
			}, open && react.createElement("div", { className: "dsh-session-tools-tool-body" },
				(input || detail) && react.createElement("div", { style: structured ? undefined : { margin: "2px 0 6px 22px",
					color: "var(--dsw-alias-label-secondary)", fontSize: "var(--dsh-content-font-size-secondary, 13px)",
					whiteSpace: "pre-wrap", overflowWrap: "anywhere" } },
					input && react.createElement("details", null, react.createElement("summary", null, t("activityArguments")), input), detail),
				canInspect && react.createElement("button", { type: "button", onClick: inspect, className: "dsh-session-tools-tool-inspect" },
					react.createElement(IconInspectOutlineRegular, { "aria-hidden": true }), t("inspectShort"))));
		}

		function waitPresentation(meta, t) {
			if (meta?.waitStatus === "timedOut") return { notice: t("waitTimedOutShort"), detail: t("waitTimeout") };
			if (meta?.waitStatus === "callerCancelled") return { notice: t("waitCancelledShort"), detail: t("waitCancelled") };
			return {};
		}

		function SessionCreateRow({ block, openSession, useTarget, useDisclosure, inspect, t = translate }) {
			const created = readCreatedSession(block);
			const id = created?.sessionId;
			const { session, archived } = useTarget(id);
			const settled = block?.kind === "tool-result";
			const wait = created ? waitPresentation(block.meta, t) : {};
			const status = block?.meta?.messageStatus;
			let heading = t(!settled ? "creating" : block.isError ? "createError" : created ? "created" : "createUnavailable");
			let notice = wait.notice;
			if (created && !notice && ["queued", "discarded", "cancelled", "blocked", "failed", "interrupted", "incomplete"].includes(status)) {
				const creation = "creation." + status;
				const firstMessage = t(Object.hasOwn(uiCopy.en, creation) ? creation : "status." + status);
				notice = t("creationStatus", { status: firstMessage });
			}
			if (notice) heading = t("receiptStatusWithWait", { status: heading, notice });
			const title = session?.title?.trim() || (created?.title?.trim() ? created.title : t("untitledSession"));
			const onOpen = typeof openSession === "function" && session?.origin !== "subagent" ? () => openToolSession(openSession, id) : undefined;
			return react.createElement(ToolActivityRow, {
				block, icon: IconNewChatOutlineRegular, heading, running: !settled, useDisclosure, inspect, t,
				summary: id && sessionTarget(id, title, archived, onOpen, t),
				detail: created ? wait.detail : resultText(block),
			});
		}

		function toolArguments(block) {
			const argsRaw = (block?.kind === "tool-result" ? block.call : block)?.argsRaw;
			if (typeof argsRaw !== "string") return undefined;
			try { return JSON.parse(argsRaw); } catch { return undefined; }
		}

		const groupPending = status => status === "queued" || status === "delivered";
		const groupInProgress = (rows, ids) => ids.some(id => !rows.has(id) || groupPending(rows.get(id).status));

		function GroupChildRow({ child, receipt, preparing, useTarget, openSession, t }) {
			const { session, archived } = useTarget(child.sessionId);
			const title = session?.title?.trim() || child.title;
			const status = receipt?.status ?? child.messageStatus;
			const statusKey = "creation." + status;
			const fallbackKey = "status." + status;
			const label = preparing ? null
				: child.cancelled ? "groupStartCancelled"
				: child.error ? "groupStartFailed"
				: archived ? "archivedSession"
				: (status === "delivered" || status === undefined) && session?.running ? "running"
				: Object.hasOwn(uiCopy.en, statusKey) ? statusKey
				: Object.hasOwn(uiCopy.en, fallbackKey) ? fallbackKey : "stateUnknown";
			const onOpen = session && session.origin !== "subagent" && typeof openSession === "function"
				? () => openToolSession(openSession, child.sessionId) : undefined;
			return react.createElement("li", {
				style: { padding: "3px 0", display: "grid", gap: 2, minWidth: 0 },
			}, react.createElement("div", { className: "dsh-session-tools-group-child" },
				react.createElement(IconNewChatOutlineRegular, { size: 14, "aria-hidden": true }),
				react.createElement("span", { className: "dsh-session-tools-group-child-title" },
					child.sessionId ? sessionTarget(child.sessionId, title, archived, onOpen, t) : react.createElement("span", null, title)),
				label && react.createElement("span", { style: { flexShrink: 0 } }, t(label))),
				child.error && react.createElement("div", null, child.error));
		}

		function SessionGroupRow({ block, openSession, useTarget, useDisclosure, readCreationReceipts, groupControls, inspect, t = translate }) {
			const settled = block?.kind === "tool-result";
			const args = toolArguments(block);
			const meta = settled && block.isError === false ? block.meta : undefined;
			const parentId = meta?.parentSessionId;
			const recorded = typeof parentId === "string" && parentId.length > 0 && parentId.length <= 1024 && Array.isArray(meta.children);
			const source = settled ? (recorded ? meta.children : []) : args?.tasks;
			const children = Array.isArray(source) ? source.slice(0, 8).filter(child =>
				typeof child?.title === "string" && child.title.trim() &&
				(child.sessionId === undefined || (recorded && createdSessionId(child.sessionId)))) : [];
			const ids = recorded ? children.flatMap(child => child.sessionId ? [child.sessionId] : []) : [];
			const { rows, error, retry } = useCreationReceipts(parentId, ids, recorded, readCreationReceipts, groupInProgress);
			const heading = meta?.runHere ? t("runHere") : displayDelegationSummary(meta?.title ?? args?.title) || t("createGroup");
			const failed = children.filter(child => child.error && !child.cancelled).length;
			const skipped = children.filter(child => child.cancelled).length;
			const runFailed = children.filter(child => child.sessionId &&
				["failed", "blocked", "interrupted", "incomplete"].includes(rows?.get(child.sessionId)?.status ?? child.messageStatus)).length;
			const summary = recorded && (failed || skipped || runFailed) ? [
				t("groupStarted", { count: ids.length, total: children.length }),
				failed && t("groupFailures", { count: failed }),
				skipped && t("groupSkipped", { count: skipped }),
				runFailed && t("groupRunFailed", { count: runFailed }),
			].filter(Boolean).join(" · ") : ids.length ? t(ids.length === 1 ? "groupSingleChild" : "groupChildCount", { count: ids.length })
				: !settled && children.length ? t("groupPreparing", { count: children.length }) : undefined;
			const output = resultText(block);
			const field = (label, value) => react.createElement("div", { className: "dsh-session-tools-group-field" },
				react.createElement("span", null, t(label)), react.createElement("pre", null, value));
			const callBody = (args !== undefined || output) ? react.createElement("div", { className: "dsh-session-tools-group-call" },
				args !== undefined && field("activityArguments", JSON.stringify(args, null, 2)),
				output && field("groupCallOutput", output)) : undefined;
			const callDetails = (callBody || typeof inspect === "function") && react.createElement(ToolActivityRow, {
				block, icon: IconCodeOutlineRegular, heading: t("groupCallDetails"), useDisclosure, inspect, t,
				detail: callBody, structured: true,
			});
			const detail = (callDetails || children.length || error) && react.createElement("div", { className: "dsh-session-tools-group-content" },
				callDetails,
				meta?.wakeParent && react.createElement("div", null, t("wakeParent")),
				groupControls && ids.length > 0 && react.createElement(groupControls, { parentId, ids, t }),
				children.length > 0 && react.createElement("ul", { "aria-label": heading, style: { margin: 0, padding: 0, listStyle: "none" } },
					children.map((child, index) => react.createElement(GroupChildRow, {
						key: child.sessionId || index, child, receipt: rows?.get(child.sessionId), preparing: !settled, useTarget, openSession, t,
					}))),
				error && react.createElement("div", { role: "status" }, t("creationDetailsUnavailable"),
					react.createElement(Button, { size: "sm", variant: "ghost", onClick: retry }, t("creationRetry"))));
			return react.createElement("div", { "data-session-tools-group": "" }, react.createElement(ToolActivityRow, {
				block, icon: IconNewChatOutlineRegular, heading: block?.isError ? t("groupStartFailed") : heading,
				titleClassName: "dsh-session-tools-group-title", summary, running: !settled, detail, useDisclosure, structured: true, t,
			}));
		}

		function receiptDestination(block, args) {
			const recorded = block?.kind === "tool-result" && block.meta?.sessionId;
			if (typeof recorded === "string" && recorded.trim()) return recorded;
			const id = (args ?? toolArguments(block))?.sessionId;
			return typeof id === "string" && id.trim() ? id.trim() : undefined;
		}

		function activityTarget(id, session, archived, openSession, t, detail = false) {
			if (!id) return undefined;
			const canOpen = session && session.origin !== "subagent" && typeof openSession === "function";
			return sessionTarget(id, session?.title?.trim() || id, archived, canOpen ? () => openToolSession(openSession, id) : undefined, t, detail);
		}

		function displayDelegationSummary(value) {
			if (typeof value !== "string") return undefined;
			const line = value.replace(/[\p{Cc}\u202A-\u202E\u2066-\u2069]/gu, " ").trim().replace(/\s+/gu, " ");
			const points = Array.from(line);
			return points.length > 40 ? points.slice(0, 39).join("") + "…" : line || undefined;
		}
		function delegationSteps(settled, meta, wait, t, mode) {
			const status = meta?.messageStatus;
			const statusKey = "status." + status;
			let send = "delegationSend";
			let waited = "delegationWaitPending";
			if (settled) {
				if (status === "queued") send = "status.queued";
				else if (status === "blocked") send = "delegationSubmitted";
				else if (status === "discarded") send = "delegationDiscarded";
				else send = !status || status === "unknown" ? "delegationSubmitted" : "sent";
				if (status === "turnCompleted") waited = "waitCompleted";
				else if (status === "delivered") waited = "waitDelivered";
				else if (status === "discarded") waited = "delegationDiscarded";
				else waited = Object.hasOwn(uiCopy.en, statusKey) ? statusKey : "status.unknown";
			}
			const step = (Icon, text, detail) => react.createElement("li", { style: { display: "flex", alignItems: "start", gap: 6, padding: "3px 0" } },
				react.createElement(Icon, { size: 14, "aria-hidden": true }),
				react.createElement("div", null, text, detail && react.createElement("div", { style: { marginTop: 3 } }, detail)));
			return react.createElement("ol", { "aria-label": t("delegationSteps"), style: { margin: 0, padding: 0, listStyle: "none" } },
				step(IconSendOutlineRegular, t(send), mode), step(IconClockOutlineRegular, wait.notice ?? t(waited), wait.detail));
		}

		function SessionReceiptRow({ block, isSend, openSession, useTarget, useDisclosure, inspect, t = translate }) {
			const args = isSend ? toolArguments(block) : undefined;
			const id = receiptDestination(block, args);
			const settled = block?.kind === "tool-result";
			const saved = settled ? block.meta : undefined;
			const pending = isSend && !block?.isError && groupPending(saved?.messageStatus);
			const { session, archived, observed } = useTarget(id, pending ? saved.messageId : undefined);
			const meta = pending && observed && observed !== "unknown" ? { ...saved, messageStatus: observed } : saved;
			const overview = meta?.scope === "sessionOverview";
			const status = "status." + meta?.messageStatus;
			let label = Object.hasOwn(uiCopy.en, status) ? status : "status.unknown";
			if (!settled) label = isSend ? "sending" : "waitAction";
			else if (block.isError) label = !isSend ? "waitError" : /is archived\. No message was sent/.test(resultText(block)) ? "sendArchived" : "sendError";
			else if (overview) label = "waitOverview";
			else if (meta?.messageStatus === "delivered") label = isSend ? "delegationSubmitted" : "waitDelivered";
			else if (meta?.messageStatus === "turnCompleted") label = "waitCompleted";
			const wait = waitPresentation(meta, t);
			const combined = isSend && (settled
				? !block.isError && typeof meta?.messageId === "string" && (meta.waited === true || args?.wait === true || meta.waitStatus !== undefined)
				: args?.wait === true);
			const target = activityTarget(id, session, archived, openSession, t);
			const delivery = isSend && (meta?.delivery ?? args?.delivery);
			const mode = delivery === "queue" ? t("modeQueue") : delivery === "steer" ? t("modeSteer") : "";
			if (combined) {
				const title = displayDelegationSummary(meta?.summary ?? args?.summary) ?? t("delegationAction");
				const heading = ["blocked", "failed", "discarded", "cancelled", "interrupted", "incomplete"].includes(meta?.messageStatus)
					? title + " · " + t(label) : title;
				return react.createElement(ToolActivityRow, {
					block, icon: IconSendOutlineRegular, heading, titleClassName: delegationHeadingClass, running: !settled,
					useDisclosure, inspect, t, summary: target, detail: delegationSteps(settled, meta, wait, t, mode),
				});
			}
			const detail = settled && (block.isError || overview || !meta?.messageId) ? resultText(block) : wait.detail;
			const heading = wait.notice ? t("receiptStatusWithWait", { status: t(label), notice: wait.notice }) : t(label);
			return react.createElement(ToolActivityRow, {
				block, icon: isSend ? IconSendOutlineRegular : IconClockOutlineRegular, heading: mode && !block.isError ? heading + " · " + mode : heading, detail,
				running: !settled, useDisclosure, inspect, t, summary: target,
			});
		}

		const batchStatus = {
			turnCompleted: ["batchWaitProcessed", "success"], failed: ["batchWaitFailed", "error"],
			blocked: ["creation.blocked", "warning"], discarded: ["delegationDiscarded", "neutral"],
			cancelled: ["creation.cancelled", "neutral"], interrupted: ["creation.interrupted", "warning"],
			incomplete: ["status.incomplete", "warning"],
		};
		function BatchWaitTarget({ receipt, pending, openSession, useTarget, t }) {
			const { session, archived } = useTarget(receipt.sessionId);
			const [label, tone] = pending ? ["batchWaitPending", "neutral"]
				: Object.hasOwn(batchStatus, receipt.messageStatus) ? batchStatus[receipt.messageStatus] : ["status.unknown", "neutral"];
			const detail = receipt.failureReason || receipt.attributionNote;
			return react.createElement("li", null,
				react.createElement("div", { className: "dsh-session-tools-receipt-heading" },
					activityTarget(receipt.sessionId, session, archived, openSession, t, true),
					react.createElement("span", { className: "dsh-session-tools-receipt-status", "data-tone": tone }, t(label))),
				detail && react.createElement("p", { className: "dsh-session-tools-receipt-detail" }, detail));
		}

		function BatchWaitRow({ block, openSession, useTarget, useDisclosure, inspect, t = translate }) {
			const settled = block?.kind === "tool-result";
			const failed = settled && block.isError;
			const meta = settled && !failed ? block.meta : undefined;
			const results = Array.isArray(meta?.results) ? meta.results : [];
			const awaiting = settled ? meta?.pending : toolArguments(block)?.targets;
			const pending = Array.isArray(awaiting) ? awaiting : [];
			const title = t(failed ? "waitError" : "batchWait");
			const heading = !settled || failed ? title : t(meta?.waitStatus === "timedOut" ? "batchWaitTimedOut"
				: meta?.waitStatus === "callerCancelled" ? "batchWaitStopped" : "batchWaitEnded");
			const rows = (receipts, awaiting) => receipts.filter(receipt => typeof receipt?.sessionId === "string" && typeof receipt?.messageId === "string")
				.map((receipt, index) => react.createElement(BatchWaitTarget, {
					key: `${awaiting ? "pending" : "result"}-${index}`, receipt, pending: awaiting, openSession, useTarget, t,
				}));
			const items = [...rows(results, false), ...rows(pending, true)];
			const text = settled && items.length === 0 ? resultText(block) : "";
			const body = items.length > 0 ? react.createElement("ul", { "aria-label": title, role: "list" }, ...items)
				: text && react.createElement("p", { className: "dsh-session-tools-batch-output" }, text);
			const detail = body && react.createElement("div", { className: "dsh-session-tools-batch-results" },
				settled && react.createElement("div", { className: "dsh-session-tools-batch-caption" }, t("batchWaitResult")), body);
			const summary = !settled ? t("batchWaitTargets", { count: pending.length })
				: pending.length === 0 ? t("listCount", { count: results.length })
				: results.length === 0 ? t("batchWaitPendingCount", { count: pending.length })
				: t("batchWaitPartial", { returned: results.length, pending: pending.length });
			return react.createElement(ToolActivityRow, {
				block, icon: IconClockOutlineRegular, heading, running: !settled, useDisclosure, inspect, t, detail, structured: true,
				summary: !failed && react.createElement("span", { className: "dsh-session-tools-batch-summary", title: summary }, summary),
			});
		}

		function SessionGoalRow({ block, openSession, useTarget, useDisclosure, inspect, t = translate }) {
			const args = toolArguments(block);
			const id = receiptDestination(block, args);
			const { session, archived } = useTarget(id);
			const settled = block?.kind === "tool-result";
			const action = "goal." + (settled ? block.meta?.action ?? args?.action : args?.action);
			const label = settled && block.isError ? "goalError" : Object.hasOwn(uiCopy.en, action) ? action : "goalAction";
			return react.createElement(ToolActivityRow, {
				block, icon: IconGoalOutlineRegular, heading: t(label), running: !settled, detail: resultText(block),
				input: settled ? block.call?.argsRaw : undefined, useDisclosure, inspect, t,
				summary: activityTarget(id, session, archived, openSession, t),
			});
		}

		function SessionListRow({ block, useDisclosure, inspect, t = translate }) {
			const settled = block?.kind === "tool-result";
			const failed = settled && block.isError;
			const count = settled && !failed ? block.meta?.count : undefined;
			const summary = Number.isSafeInteger(count) && count >= 0 ? react.createElement("span", null, t("listCount", { count })) : undefined;
			return react.createElement(ToolActivityRow, {
				block, icon: IconSearchOutlineRegular, heading: t(failed ? "listError" : "listAction"), running: !settled,
				detail: resultText(block), input: settled ? block.call?.argsRaw : undefined, useDisclosure, inspect, t, summary,
			});
		}

		const remoteContribution = (() => {
			// TypertSchema requires parse(value); keep these strict schemas local to
			// this browser bundle because Zod is not a platform module seed.
			const scalar = check => value => {
				if (!check(value)) throw new TypeError("Invalid session communication field");
				return value;
			};
			const object = (fields, optional = {}) => ({ parse(value) {
				if (!value || typeof value !== "object" || Array.isArray(value)
					|| Object.keys(value).some(key => !Object.hasOwn(fields, key) && !Object.hasOwn(optional, key))
					|| Object.keys(fields).some(key => !Object.hasOwn(value, key))) {
					throw new TypeError("Invalid session communication object");
				}
				return Object.fromEntries(Object.keys(value).map(key => [key, (fields[key] ?? optional[key])(value[key])]));
			} });
			const sessionId = scalar(value => typeof value === "string" && value.length >= 1 && value.length <= 1024);
			const boolean = scalar(value => typeof value === "boolean");
			const revision = scalar(value => Number.isSafeInteger(value) && value >= 0);
			const getSchema = object({ sessionId });
			const defaultsSchema = object({ send: boolean, receive: boolean });
			const setSchema = object({ sessionId, send: boolean, receive: boolean, expectedRevision: revision }, {
				expectedDefaults: value => defaultsSchema.parse(value),
			});
			const recordSchema = object({ send: boolean, receive: boolean, revision });
			const setResultSchema = object({ status: scalar(value => value === "saved" || value === "conflict"), current: value => recordSchema.parse(value) });
			const string = max => scalar(value => typeof value === "string" && value.length <= max);
			const nullableRevision = value => value === null ? value : revision(value);
			const creationRow = object({ sessionId, prompt: string(160), status: string(32), turn: nullableRevision, reply: string(210) }, { latestStatus: string(32) });
			const creationReceipts = object({ sessionId, targetIds: value => {
				if (!Array.isArray(value) || value.length === 0 || value.length > 8) throw new TypeError("Invalid creation receipt targets");
				return value.map(sessionId);
			} });
			const creationReceiptsResult = object({ rows: value => {
				if (!Array.isArray(value) || value.length > 8) throw new TypeError("Invalid creation receipts");
				return value.map(row => creationRow.parse(row));
			} });
			const relaySource = object({ seq: revision, senderSessionId: sessionId });
			const relaySourcesResult = object({ rows: value => {
				if (!Array.isArray(value)) throw new TypeError("Invalid relay sources");
				return value.map(row => relaySource.parse(row));
			} });
			const messageSourcesResult = object({ senders: value => {
				if (!Array.isArray(value)) throw new TypeError("Invalid message sources");
				return value.map(sessionId);
			}, unresolved: boolean });
			const schemas = { get: [getSchema, recordSchema], set: [setSchema, setResultSchema],
				messageStatus: [object({ sessionId, messageId: sessionId }), object({ status: string(32) })],
				creationReceipts: [creationReceipts, creationReceiptsResult], legacyRelaySources: [getSchema, relaySourcesResult],
				messageSources: [getSchema, messageSourcesResult] };
			return {
				package: "@ryuu-64/dsh-session-tools",
				descriptors: Object.entries(schemas).map(([method, [request, result]]) => ({
					id: `@ryuu-64/dsh-session-tools:sessionCommunication.${method}`,
					service: "sessionCommunication", namespace: "sessionCommunication", method,
					invocation: { kind: "direct" },
					...(["messageStatus", "creationReceipts", "legacyRelaySources", "messageSources"].includes(method) ? { cancellation: { parameter: "signal" } } : {}),
					parameters: [{ name: "request", wire: "request", source: "json", codec: {
						mode: "strict", typeSymbol: `@ryuu-64/dsh-session-tools:sessionCommunication.${method}:request`,
						create: () => request,
					} }],
					result: {
						mode: "strict", typeSymbol: `@ryuu-64/dsh-session-tools:sessionCommunication.${method}:result`,
						create: () => result,
					},
				})),
			};
		})();
		function validRecord(value) {
			return value && typeof value.send === "boolean" && typeof value.receive === "boolean" && Number.isSafeInteger(value.revision) && value.revision >= 0;
		}
		// One authoritative cache per client, shared by every pane and the menu.
		// Other windows are reconciled by bounded polling and focus/visibility reads.
		function createCommunicationStore() {
			let api;
			const entries = new Map();
			const entryFor = id => {
				if (!entries.has(id)) entries.set(id, { listeners: new Set(), active: 0, token: 0, reading: false, saving: false,
					value: { record: null, busy: false, failed: false, notice: "reading" } });
				return entries.get(id);
			};
			const publish = (entry, patch) => {
				entry.value = { ...entry.value, ...patch };
				entry.listeners.forEach(listener => listener());
			};
			const read = async (id, verifyPending = false) => {
				const entry = entryFor(id);
				if (!api || entry.reading || (entry.saving && !verifyPending)) return;
				entry.reading = true;
				if (!entry.value.record) publish(entry, { busy: true });
				const token = ++entry.token;
				let timer;
				try {
					const result = await Promise.race([api.get({ sessionId: id }), new Promise((_, reject) => {
						timer = setTimeout(() => reject(new Error("read timeout")), 12000);
					})]);
					if (token !== entry.token) return;
					if (!result.ok || !validRecord(result.value)) throw new Error("unavailable");
					if (entry.value.record && result.value.revision < entry.value.record.revision) return;
					const previous = entry.value.record;
					const changed = previous && (result.value.revision !== previous.revision
						|| result.value.send !== previous.send || result.value.receive !== previous.receive);
					publish(entry, { record: result.value, failed: changed ? false : !!entry.value.record && entry.value.failed,
						notice: entry.saving ? "readingDuringSave" : changed ? "synced" : previous ? entry.value.notice : undefined });
				} catch {
					if (token === entry.token) publish(entry, { record: null, failed: true, notice: "readFailed" });
				} finally {
					clearTimeout(timer); entry.reading = false;
					if (token === entry.token) publish(entry, { busy: entry.saving });
					if (!entry.listeners.size && !entry.saving) entries.delete(id);
				}
			};
			const change = async (id, key, next) => {
				const entry = entryFor(id), record = entry.value.record;
				if (!api || !record || entry.saving) return;
				const owner = api;
				entry.saving = true; ++entry.token;
				publish(entry, { busy: true, failed: false, notice: "saving" });
				// A timeout cannot cancel an accepted write. Keep the write lock until
				// it settles; never replay it or offer a misleading rollback.
				let timedOut = false, staleResponse = false;
				const timer = setTimeout(() => {
					if (api !== owner) return;
					timedOut = true;
					publish(entry, { record: null, failed: true, notice: "savePending" });
					void read(id, true);
				}, 12000);
				try {
					const result = await owner.set({
						sessionId: id, send: record.send, receive: record.receive, [key]: next,
						expectedRevision: record.revision,
						...(record.revision === 0 && { expectedDefaults: { send: record.send, receive: record.receive } }),
					});
					if (api !== owner) return;
					if (!result.ok || !validRecord(result.value?.current) || !["saved", "conflict"].includes(result.value?.status)) throw new Error("unconfirmed");
					if (entry.value.record && result.value.current.revision < entry.value.record.revision) { staleResponse = true; return; }
					publish(entry, { record: result.value.current, failed: result.value.status === "conflict",
						notice: result.value.status === "saved" ? undefined : "conflict" });
				} catch {
					if (api !== owner) return;
					publish(entry, { record: null, failed: true, notice: "saveUnconfirmed" });
				} finally {
					clearTimeout(timer); ++entry.token; entry.saving = false; publish(entry, { busy: false });
					if (api !== owner || timedOut || staleResponse || !entry.value.record) void read(id);
					else if (!entry.listeners.size && !entry.reading) entries.delete(id);
				}
			};
			const refresh = () => { if (document.visibilityState === "hidden") return; for (const [id, entry] of entries) if (entry.active) void read(id); };
			return {
				connect(value) {
					api = value; refresh();
					return () => {
						if (api !== value) return;
						api = undefined;
						for (const entry of entries.values()) {
							++entry.token;
							publish(entry, { record: null, busy: entry.saving, failed: true, notice: "disconnected" });
						}
					};
				},
				get: id => entryFor(id).value, read, change,
				subscribe(id, listener, active) {
					const entry = entryFor(id); entry.listeners.add(listener);
					if (active) entry.active++;
					if (active && entry.active === 1) {
						entry.timer = setInterval(() => { if (document.visibilityState !== "hidden") void read(id); }, 3000);
						window.addEventListener("focus", refresh);
						document.addEventListener("visibilitychange", refresh);
					}
					if (active) void read(id);
					return () => {
						entry.listeners.delete(listener);
						if (active) entry.active--;
						if (!entry.active) clearInterval(entry.timer);
						if (![...entries.values()].some(item => item.active)) {
							window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh);
						}
						if (!entry.listeners.size && !entry.reading && !entry.saving) entries.delete(id);
					};
				},
			};
		}
		function CommunicationControls({ sessionId, store, t, compact = false, visible = true }) {
			const subscribe = react.useCallback(listener => store.subscribe(sessionId, listener, visible), [store, sessionId, visible]);
			const snapshot = react.useCallback(() => store.get(sessionId), [store, sessionId]);
			const { record, busy, failed, notice } = react.useSyncExternalStore(subscribe, snapshot);
			react.useEffect(() => { if (visible) void store.read(sessionId); }, [store, sessionId, visible]);
			const row = (key, label, description) => react.createElement("div", { key, style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: compact ? 8 : 24, padding: compact ? "10px 0" : "16px 0", borderBottom: "0.5px solid var(--dsw-alias-border-l2)" } },
				react.createElement("div", { title: description, style: { flex: 1, minWidth: 0, fontSize: compact ? 13 : 14, lineHeight: "20px", color: "var(--dsw-alias-label-primary)" } }, label,
					!compact && react.createElement("div", { style: { marginTop: 4, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-secondary)" } }, description)),
				react.createElement("span", { "aria-hidden": true, style: { flexShrink: 0, color: "var(--dsw-alias-label-secondary)", fontSize: 12 } }, t(record ? (record[key] ? "on" : "off") : "unknown")),
				record && react.createElement(Switch, { checked: record[key], onChange: value => void store.change(sessionId, key, value), label, disabled: busy }));
			return react.createElement("section", { "aria-label": t("communication"), "aria-busy": busy, "data-communication-session": sessionId, style: { padding: compact ? "8px 6px 12px" : 0, minWidth: 0 } },
				row("receive", t("receive"), t("receiveHelp")),
				row("send", t("send"), t("sendHelp")),
				compact && record?.receive === false && react.createElement("p", { style: { color: "var(--dsw-alias-label-secondary)", fontSize: 12, lineHeight: "18px" } }, t("receiveHelp")),
				react.createElement("div", { role: failed ? "alert" : "status", "aria-live": "polite", style: { marginTop: notice ? 8 : 0, fontSize: 12, lineHeight: "18px", color: failed ? "var(--dsw-alias-state-error-primary)" : "var(--dsw-alias-label-secondary)" } }, notice ? t(notice) : null),
				!record && !busy && react.createElement(Button, { variant: "outline", onClick: () => void store.read(sessionId) }, t("readAgain")));
		}
		function CommunicationForm({ request, store, close, t }) {
			return react.createElement(Modal, { open: true, onClose: close, closeLabel: t("close"), title: t("communication"), description: request.title || request.sessionId,
				footer: react.createElement(Button, { variant: "outline", onClick: close }, t("close")),
			}, react.createElement(CommunicationControls, { sessionId: request.sessionId, store, t }));
		}
		const collapsedSessionCount = 5;
		function ConversationRow({ title, detail, tooltip = title, buttonRef, ...buttonProps }) {
			return react.createElement(Button, {
				...buttonProps, ref: buttonRef, variant: "ghost", title: tooltip,
				style: { width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "0 8px", height: 34, minWidth: 0, textAlign: "left" },
			}, react.createElement("span", { style: { flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13 } }, title),
				detail && react.createElement("span", { style: { flexShrink: 0, whiteSpace: "nowrap", color: "var(--dsw-alias-label-secondary)", fontSize: 12, textAlign: "right" } }, detail));
		}
		function useParentConversation(sessionId, catalog) {
			const known = react.useRef(null);
			const candidate = catalog.byId[sessionId]?.parentId;
			const id = candidate === sessionId ? undefined : candidate || known.current?.id;
			const title = catalog.byId[id]?.title?.trim() || (known.current?.id === id ? known.current?.title : undefined) || id;
			react.useLayoutEffect(() => {
				if (id) known.current = { id, title };
			}, [id, title]);
			return id ? { id, title } : null;
		}
		/** Direct ordinary children from the public, durable host catalog.
		 * The client controller maps header.parentSession to summary.parentId.
		 * Never infer lineage from workspace, title or message text. Native
		 * subagents keep their existing catalog and continuation semantics.
		 */
		function statusLabel(status, t) {
			for (const key of ["creation." + status, "status." + status]) {
				if (Object.hasOwn(uiCopy.en, key)) return t(key);
			}
			return t("stateUnknown");
		}
		function RelatedConversationRows({ sessionId, useSessions, useWorkspaces, openSession, readCreationReceipts, readMessageSources, panelVisible, scrollRegion, t, statusStore }) {
			const catalog = useSessions(state => state);
			const statuses = react.useSyncExternalStore(statusStore?.subscribe ?? (() => () => {}), statusStore?.getSnapshot ?? (() => undefined));
			const workspaces = useWorkspaces(state => state);
			const parent = useParentConversation(sessionId, catalog);
			const [expandedSession, setExpandedSession] = react.useState(null);
			const expanded = expandedSession === sessionId;
			const parentRow = react.useRef(null);
			const firstAdded = react.useRef(null);
			const expansion = react.useRef(null);
			react.useLayoutEffect(() => {
				const pending = expansion.current, region = scrollRegion.current;
				if (!expanded || !pending || !region) return;
				expansion.current = null;
				region.scrollTop = pending.scrollTop;
				if (pending.keyboard && firstAdded.current) {
					firstAdded.current.focus({ preventScroll: true });
					const item = firstAdded.current.getBoundingClientRect(), bounds = region.getBoundingClientRect();
					const top = Math.max(bounds.top, parentRow.current?.getBoundingClientRect().bottom ?? bounds.top);
					if (item.height > bounds.bottom - top) region.scrollTop += item.top - top;
					else if (item.bottom > bounds.bottom) region.scrollTop += item.bottom - bounds.bottom;
					else if (item.top < top) region.scrollTop -= top - item.top;
				}
			}, [expanded, scrollRegion]);
			// Identity order is stable across activity/title updates and remounts.
			const children = catalog.ids.map(id => catalog.byId[id]).filter(row =>
				row && row.id !== sessionId && row.parentId === sessionId && row.origin !== "subagent" && !workspaces.archivedSessionIds.includes(row.id))
				.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
			const workspaceOf = id => workspaces.items.find(item => item.sessionIds.includes(id));
			const currentWorkspace = workspaceOf(sessionId);
			const titleOf = row => row.title?.trim() ? row.title : row.id;
			const visible = expanded ? children : children.slice(0, collapsedSessionCount);
			const revision = JSON.stringify(visible.map(child => [child.running, child.updatedAt]));
			const { rows, error, retry } = useCreationReceipts(sessionId, visible.map(child => child.id), panelVisible, readCreationReceipts, undefined, revision);
			const loadSources = react.useCallback(signal => readMessageSources({ sessionId }, signal), [sessionId, readMessageSources]);
			const sources = useRelationData(loadSources, panelVisible);
			const senders = sources.data?.senders ?? [];
			const listId = "session-tools-children-" + sessionId;
			const headingStyle = { margin: 0, padding: "2px 8px", fontSize: 13, fontWeight: 600, lineHeight: "20px" };
			const noticeStyle = { padding: "2px 8px", fontSize: 12, color: "var(--dsw-alias-label-secondary)" };
			const unavailable = id => workspaces.archivedSessionIds.includes(id) ? t("archivedSession") : !catalog.byId[id] ? t("unavailableSession") : null;
			const sourceRow = id => {
				const row = catalog.byId[id];
				const title = row ? titleOf(row) : id;
				const status = unavailable(id);
				const label = status ? `${title} · ${status}` : title;
				return react.createElement("div", { key: id, role: "listitem", "data-message-source": id },
					react.createElement(ConversationRow, { title, detail: status, tooltip: label, disabled: !!status, "aria-label": label, onClick: () => openSession(id) }));
			};
			if (!parent && !children.length && !senders.length && !sources.error && !sources.data?.unresolved) {
				return sources.data ? react.createElement("p", { style: { ...noticeStyle, margin: 0, fontSize: 13 } }, t("noRelated")) : null;
			}
			const parentUnavailable = parent && unavailable(parent.id);
			const parentTitle = parent && t("openParent", { title: parent.title });
			return react.createElement("section", {
				"aria-label": t("related"), style: { padding: "4px 6px 6px", minWidth: 0 },
			},
				parent && react.createElement("div", {
					ref: parentRow, "data-creator-session": parent.id,
					style: { position: "sticky", top: 0, zIndex: 1, paddingTop: 3, background: "var(--dsw-alias-bg-layer-1)" },
				}, react.createElement(ConversationRow, {
					title: parentTitle, detail: parentUnavailable, disabled: !!parentUnavailable,
					"aria-label": parentTitle, "aria-description": parentUnavailable ?? undefined,
					onClick: () => openSession(parent.id),
				})),
				senders.length > 0 && react.createElement(react.Fragment, null,
				react.createElement("h3", { style: headingStyle }, t("messageSources")),
				react.createElement("div", { role: "list", "aria-label": t("messageSources") }, senders.map(sourceRow))),
				sources.error && react.createElement("div", { role: "status", style: noticeStyle }, t("messageSourcesUnavailable"),
					react.createElement(Button, { size: "sm", variant: "ghost", onClick: sources.retry }, t("creationRetry"))),
				sources.data?.unresolved && react.createElement("div", { style: noticeStyle }, t("messageSourcesUnresolved")),
				children.length ? react.createElement(react.Fragment, null,
					react.createElement("h3", { style: headingStyle }, t("createdSessions")),
					error ? react.createElement("div", { role: "status", style: noticeStyle },
						t("creationDetailsUnavailable"),
						react.createElement(Button, { size: "sm", variant: "ghost", onClick: retry }, t("creationRetry"))) : null,
					react.createElement("div", { id: listId, role: "list" }, visible.map((child, index) => {
						const workspace = workspaceOf(child.id);
						const crossWorkspace = workspaces.phase === "ready" && workspaces.state !== "error" && workspace?.workspaceId !== currentWorkspace?.workspaceId;
						const title = titleOf(child);
						const receipt = rows?.get(child.id);
						const live = statuses?.get(child.id);
						const active = live?.pendingInteraction ? t("needsInput") : (live?.running ?? child.running) ? t("running") : null;
						const latest = receipt?.latestStatus;
						const state = active ?? (error ? t("stateUnknown") : latest ? statusLabel(latest, t)
							: receipt ? t("creationStatus", { status: statusLabel(receipt.status, t) }) : t("idle"));
						const workspaceText = crossWorkspace ? t("crossWorkspace", { name: workspace?.title || workspace?.path || t("ungrouped") }) : "";
						const description = [workspaceText, !active && latest ? t("latestStatus", { status: state }) : state,
							receipt && (active || latest) && t("creationStatus", { status: statusLabel(receipt.status, t) })].filter(Boolean).join(" · ");
						return react.createElement("div", { key: child.id, role: "listitem", "data-created-session": child.id },
							react.createElement(ConversationRow, {
								buttonRef: index === collapsedSessionCount ? firstAdded : undefined,
								title, detail: state, tooltip: [title, description].join("\n"), onClick: () => openSession(child.id),
								"aria-label": t("openCreatedSession", { title }),
								"aria-description": description,
							}));
					})),
					children.length > collapsedSessionCount ? react.createElement(Button, {
						variant: "ghost", "aria-expanded": expanded, "aria-controls": listId,
						onClick: event => {
							expansion.current = expanded ? null : { keyboard: event.detail === 0, scrollTop: scrollRegion.current?.scrollTop || 0 };
							setExpandedSession(expanded ? null : sessionId);
						},
						style: { width: "100%", fontSize: 12, height: "auto", padding: "6px 8px" },
					}, expanded ? t("collapse") : t("expand", { count: children.length - collapsedSessionCount })) : null) : null);
		}

        const RELATIONS_TAB = "@ryuu-64/dsh-session-tools/relations";
        const RELATIONS_KIND = "session-tools.relations";
        // Only the automatic first reveal is plugin-owned. All pane geometry,
        // collapse, movement, docking and layout persistence belong to DSH.
        function hasRelations(sessionId, catalog, workspaces) {
            const archived = workspaces.archivedSessionIds;
            const parentId = catalog.byId[sessionId]?.parentId;
            return (!!parentId && parentId !== sessionId) ||
                catalog.ids.some(id => {
                    const row = catalog.byId[id];
                    return row && id !== sessionId && row.parentId === sessionId && row.origin !== "subagent" && !archived.includes(id);
                });
        }
        function useRelationData(load, visible, keepWatching) {
            const [revision, retry] = react.useReducer(value => value + 1, 0);
            const [state, setState] = react.useState(null);
            react.useEffect(() => {
                if (!visible || !load) return;
                const controller = new AbortController();
                let timer;
                async function read() {
                    let more = true;
                    try {
                        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]);
                        const data = await load(signal);
                        if (keepWatching) more = keepWatching(data);
                        if (!controller.signal.aborted) setState({ load, data });
                    } catch {
                        if (!controller.signal.aborted) setState(previous => ({
                            load, error: true, data: previous?.load === load ? previous.data : undefined,
                        }));
                    } finally {
                        if (more && !controller.signal.aborted) timer = setTimeout(read, 5000);
                    }
                }
                void read();
                return () => { controller.abort(); clearTimeout(timer); };
            }, [load, revision, visible, keepWatching]);
            const current = state?.load === load ? state : undefined;
            return { data: current?.data, error: current?.error, retry };
        }
        function useCreationReceipts(sessionId, ids, visible, readCreationReceipts, watch, revision) {
            const idsKey = JSON.stringify(ids);
            const load = react.useCallback(async signal => {
                const targetIds = JSON.parse(idsKey);
                const batches = [];
                for (let i = 0; i < targetIds.length; i += 8) {
                    batches.push(readCreationReceipts({ sessionId, targetIds: targetIds.slice(i, i + 8) }, signal));
                }
                const rows = (await Promise.all(batches)).flat();
                return new Map(rows.map(row => [row.sessionId, row]));
            }, [sessionId, idsKey, readCreationReceipts, revision]);
            const keepWatching = react.useMemo(() => watch && (rows => watch(rows, JSON.parse(idsKey))), [watch, idsKey]);
            const { data, error, retry } = useRelationData(load, visible && ids.length > 0, keepWatching);
            return { rows: data, error, retry };
        }
        function RelationsTab(props) {
            const { tab } = props.useTabInfo();
            const scrollRegion = react.useRef(null);
            react.useLayoutEffect(() => {
                props.visibility.set(tab.id, tab.visible);
                return () => props.visibility.delete(tab.id);
            }, [props.visibility, tab.id, tab.visible]);
            return react.createElement("div", {
                "data-session-tools-tab": props.sessionId,
                ref: scrollRegion,
                style: { height: "100%", minHeight: 0, overflow: "auto", padding: "0 8px 8px", boxSizing: "border-box" },
            }, react.createElement(CommunicationControls, { key: props.sessionId, sessionId: props.sessionId, store: props.communication, t: props.t ?? translate, compact: true, visible: tab.visible }),
                react.createElement(RelatedConversationRows, { ...props, key: props.sessionId, scrollRegion, panelVisible: tab.visible, t: props.t ?? translate }));
        }
        function RelationsEntry(props) {
            const t = props.t ?? translate;
            const catalog = props.useSessions(state => state);
            const workspaces = props.useWorkspaces(state => state);
            const mounted = react.useSyncExternalStore(props.sidebar?.mounted.subscribe ?? (() => () => {}), props.sidebar?.mounted.getSnapshot ?? (() => undefined));
            const available = workspaces.phase === "ready" && hasRelations(props.sessionId, catalog, workspaces);
            react.useEffect(() => {
                if (!props.sidebar || !available || mounted !== props.sessionId || props.wasShown(props.sessionId)) return;
                // This is synchronous and rechecks the host's owner before opening.
                // Record success only after the native tab actually exists.
                props.reveal(props.sessionId, true);
            }, [available, mounted, props.sessionId, props.reveal, props.wasShown]);
            if (!props.sessionId) return null;
            return react.createElement(Button, {
                variant: "ghost", size: "sm", title: props.sidebar ? t("openRelations") : t("sidebarUnavailable"), "aria-label": props.sidebar ? t("openRelations") : t("sidebarUnavailable"), disabled: !props.sidebar,
                style: { flex: "none", width: 28, padding: 0, color: "var(--dsw-alias-label-secondary)" },
                onClick: () => props.reveal(props.sessionId, false),
            }, react.createElement(ReferenceIconRegular, { kind: "session", size: 16 }));
        }
		function registerCommunicationUI(ctx, store) {
			let request = null;
			const listeners = new Set();
			const publish = value => { request = value; for (const listener of listeners) listener(); };
			const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener); };
			function Overlay({ t = translate }) {
				const current = react.useSyncExternalStore(subscribe, () => request);
				return current ? react.createElement(CommunicationForm, { key: current.sessionId, request: current, store, t, close: () => publish(null) }) : null;
			}
			ctx.slots.inject("shell.overlay", () => ctx.slots.register({ name: "shell.overlay", id: "session-tools.communication", locale: UI_LOCALE }, Overlay));
			ctx.slots.inject("sidebar.workspaces.session.menu.item", () => ctx.slots.register({ name: "sidebar.workspaces.session.menu.item", id: "session-tools.communication", order: 350, locale: UI_LOCALE },
				({ sessionId, displayTitle, useMenuOpenState, t = translate }) => {
					const [, setMenuOpen] = useMenuOpenState();
					return react.createElement(MenuItemButton, { onSelect: () => { setMenuOpen(false); publish({ sessionId, title: displayTitle }); } }, t("communicationMenu"));
				}));
		}


		const sidebarSessionRow = '[role="treeitem"][data-row-key^="session:"]';
		const sidebarPreferenceKey = "session-tools.sidebar-nesting";

		function sidebarParents(catalog, workspace, detached) {
			const archived = new Set(workspace.archivedSessionIds);
			const pinned = new Set(workspace.pinnedSessionIds);
			const memberships = new Map(workspace.items.flatMap(item => item.sessionIds.map(id => [id, item.workspaceId])));
			const parents = new Map();
			for (const id of catalog.ids) {
				const row = catalog.byId[id];
				let parentId = row?.parentId;
				const visited = new Set([id]);
				while (parentId && archived.has(parentId) && !visited.has(parentId)) {
					const ancestor = catalog.byId[parentId];
					if (!ancestor || detached.has(parentId) || ancestor.origin === "subagent" ||
						memberships.get(parentId) !== memberships.get(id)) break;
					visited.add(parentId);
					parentId = ancestor.parentId;
				}
				const parent = parentId && catalog.byId[parentId];
				if (!parent || parent.blank || id === parentId || row.origin === "subagent" || parent.origin === "subagent" ||
					archived.has(id) || archived.has(parentId) || pinned.has(id) || memberships.get(id) !== memberships.get(parentId)) continue;
				parents.set(id, parentId);
			}
			return parents;
		}

		// The displayed tree can differ from the immutable creation graph.
		function childIndex(parents, detached) {
			const children = new Map();
			for (const [id, parent] of parents) {
				if (detached.has(id)) continue;
				if (!children.has(parent)) children.set(parent, []);
				children.get(parent).push(id);
			}
			return children;
		}
		function descendants(root, children) {
			const seen = new Set([root]), queue = [root];
			for (const id of queue) {
				for (const child of children.get(id) ?? []) {
					if (seen.has(child)) continue;
					seen.add(child);
					queue.push(child);
				}
			}
			return queue.slice(1);
		}
		function foldSummary(ids, catalog, statuses, failed) {
			const counts = { pending: 0, failed: 0, running: 0, unread: 0, total: ids.length };
			for (const id of ids) {
				const status = statuses?.get(id);
				if (status?.pendingInteraction?.kind) counts.pending++;
				else if (status?.running ?? catalog.byId[id]?.running) counts.running++;
				else if (status?.completionFailed || failed?.has(id)) counts.failed++;
				else if (status?.completionUnread) counts.unread++;
			}
			return Object.entries(counts).filter(([, count]) => count);
		}

		// Keep the native rows mounted in their original DOM parents. A lightweight
		// parent link supplies the context lost when a workspace truncates its list.
		function registerNestedSidebar(ctx, openSession, controls, readCreationReceipts) {
			if (typeof document === "undefined" || !document.defaultView?.MutationObserver) return;
			ctx.inject(["workspaces", "locale"], scope => {
				const view = document.defaultView;
				const sessions = scope.sessions.list;
				const workspaces = scope.workspaces.list;
				const statusStore = scope.get("uiSession.sessionStatus") ?? scope.get("uiSession")?.sessionStatus;
				const listeners = new Set();
				let parents = new Map();
				let parentsWithChildren = new Set();
				let workspaceBySession = new Map();
				let pinnedSessions = new Set();
				let detached, collapsed;
				function loadPreferences() {
					let saved;
					try { saved = JSON.parse(view.localStorage.getItem(sidebarPreferenceKey)); } catch {}
					detached = new Set(Array.isArray(saved?.detached) ? saved.detached : []);
					collapsed = new Set(Array.isArray(saved?.collapsed) ? saved.collapsed : []);
				}
				function savePreferences() {
					try { view.localStorage.setItem(sidebarPreferenceKey, JSON.stringify({ detached: [...detached], collapsed: [...collapsed] })); } catch {}
					notify();
				}
				function notify() {
					parents = sidebarParents(sessions.getSnapshot(), workspaces.getSnapshot(), detached);
					for (const listener of listeners) listener();
				}
				function foldAll(fold) {
					if (fold) for (const parent of childIndex(parents, detached).keys()) collapsed.add(parent);
					else collapsed.clear();
					savePreferences();
				}
				function move(id, toTop) {
					const parent = parents.get(id);
					if (parent === undefined) return;
					if (toTop) detached.add(id);
					else {
						detached.delete(id);
						collapsed.delete(parent);
					}
					savePreferences();
				}
				function toggleChildren(id) {
					if (collapsed.has(id)) collapsed.delete(id);
					else collapsed.add(id);
					savePreferences();
				}
				function useSidebarPreference(read) {
					return react.useSyncExternalStore(listener => {
						listeners.add(listener);
						return () => listeners.delete(listener);
					}, read);
				}
				const foldAction = id => parentsWithChildren.has(id) ? collapsed.has(id) ? "nestedExpand" : "nestedCollapse" : null;
				loadPreferences();
				const tree = root => descendants(root, childIndex(parents, detached));
				const eligible = (root, group) => {
					if (!group) return tree(root);
					const catalog = sessions.getSnapshot();
					const archived = new Set(workspaces.getSnapshot().archivedSessionIds);
					return [...new Set(group)].filter(id => id !== root && !detached.has(id) && !archived.has(id)
						&& catalog.byId[id]?.parentId === root && catalog.byId[id].origin !== "subagent");
				};
				const running = id => (statusStore?.getSnapshot().get(id)?.running ?? sessions.getSnapshot().byId[id]?.running) === true;
				const label = id => sessions.getSnapshot().byId[id]?.title?.trim() || id;
				const workspaceUI = scope.get("uiWorkspace");
				const canStop = () => typeof scope.get("remote.session")?.cancel === "function";
				let request, toast;
				const overlays = new Set();
				function publish() { for (const listener of overlays) listener(); }
				function begin(root, stop, group) {
					if (request) return;
					const ids = eligible(root, group).filter(id => !stop || running(id));
					request = { root, stop, group, ids, title: label(root), names: ids.map(label) };
					publish();
				}
				function GroupControls({ parentId, ids, t }) {
					const available = useSidebarPreference(() => canStop() && eligible(parentId, ids).some(running));
					return available && react.createElement(Button, { size: "sm", variant: "outline",
						onClick: () => begin(parentId, true, ids) }, t("stopGroup"));
				}
				scope.effect(() => {
					controls.Group = GroupControls;
					return () => { delete controls.Group; };
				});
				function BulkDialog({ current, t }) {
					const { stop, root, group, ids, title, names } = current;
					const [busy, setBusy] = react.useState(false);
					const [result, setResult] = react.useState(null);
					const close = () => { if (!current.submitted || result) { request = null; publish(); } };
					async function submit(onlyParent) {
						if (current.submitted) return;
						current.submitted = true;
						setBusy(true);
						// Use the confirmed snapshot only. Archive leaves before their parent.
						// Never request stopActivity implicitly or retry an uncertain operation.
						const targets = stop ? ids : onlyParent ? [root] : [...ids].reverse().concat(root);
						const failed = [];
						for (const id of targets) {
							try {
								if (!sessions.getSnapshot().byId[id] || workspaces.getSnapshot().archivedSessionIds.includes(id) ||
									(id !== root && !eligible(root, group).includes(id))) throw new Error("Session moved");
								if (stop) {
									if (!running(id)) throw new Error("Turn ended");
									const answer = await scope.get("remote.session").cancel({ sessionId: id });
									if (!answer.ok || !answer.value?.accepted) throw new Error("Stop not acknowledged");
								} else await workspaceUI.archiveSession(id);
							} catch { failed.push(label(id)); }
						}
						setBusy(false);
						setResult({ count: targets.length - failed.length, failed });
					}
					const action = (key, handler, variant = "outline") => react.createElement(Button, {
						variant, disabled: busy, onClick: handler,
					}, t(key, { count: ids.length + (stop ? 0 : 1) }));
					const list = result?.failed ?? names;
					return react.createElement(Modal, { open: true, onClose: close, closeLabel: t("close"),
						title: result ? t(stop ? "stopDone" : "bulkDone", result) : t(stop ? "stopChildren" : "archiveChoice"),
						description: result ? (list.length ? t("bulkFailed") : undefined)
							: !ids.length ? t("bulkEmpty") : t(stop ? "stopNote" : "archiveNote", { title }),
						footer: react.createElement(react.Fragment, null,
							action(result || !ids.length ? "close" : "back", close),
							!result && ids.length > 0 && !stop && action("archiveParent", () => submit(true)),
							!result && ids.length > 0 && action(stop ? "stopConfirm" : "archiveAll", () => submit(false), "primary")),
					}, list.length > 0 && react.createElement("ul", { style: { maxHeight: "38vh", overflow: "auto", overflowWrap: "anywhere" } },
						list.map((name, i) => react.createElement("li", { key: i }, name))));
				}
				const subscribeOverlay = listener => { overlays.add(listener); return () => overlays.delete(listener); };
				scope.slots.inject("shell.overlay", () => scope.slots.register({
					name: "shell.overlay", id: "session-tools.nested-actions", locale: UI_LOCALE,
				}, function NestedOverlay({ t = translate }) {
					const current = react.useSyncExternalStore(subscribeOverlay, () => request);
					const notice = react.useSyncExternalStore(subscribeOverlay, () => toast);
					if (current) return react.createElement(BulkDialog, { current, t });
					if (!notice) return null;
					return react.createElement(Toast, { key: notice.id, text: notice.text, onDone() {
						if (toast === notice) { toast = undefined; publish(); }
					} });
				}));
				scope.slots.inject("sidebar.workspaces.session.menu.item", () => scope.slots.register({
					name: "sidebar.workspaces.session.menu.item", id: "session-tools.sidebar-nesting", order: 360, locale: UI_LOCALE,
				}, function SidebarNestingMenu({ sessionId, useMenuOpenState, t = translate }) {
					const moveAction = useSidebarPreference(() => parents.has(sessionId) ? detached.has(sessionId) ? "nestedRestore" : "nestedDetach" : null);
					const fold = useSidebarPreference(() => foldAction(sessionId));
					const hasTree = useSidebarPreference(() => tree(sessionId).length > 0);
					const hasActive = useSidebarPreference(() => canStop() && tree(sessionId).some(running));
					const [, setMenuOpen] = useMenuOpenState();
					return react.createElement(react.Fragment, null,
						hasTree && workspaceUI?.archiveSession && react.createElement(MenuItemButton, {
							onSelect: () => { setMenuOpen(false); begin(sessionId, false); },
						}, t("archiveTree")),
						hasActive && react.createElement(MenuItemButton, {
							onSelect: () => { setMenuOpen(false); begin(sessionId, true); },
						}, t("stopChildren")),
						fold && react.createElement(MenuItemButton, {
							onSelect: () => { setMenuOpen(false); toggleChildren(sessionId); },
						}, t(fold)),
						fold && react.createElement(MenuItemButton, {
							onSelect: () => { setMenuOpen(false); foldAll(fold === "nestedCollapse"); },
						}, t(fold === "nestedCollapse" ? "foldAll" : "unfoldAll")),
						moveAction && react.createElement(MenuItemButton, {
							onSelect: () => { setMenuOpen(false); move(sessionId, moveAction === "nestedDetach"); },
						}, t(moveAction)));
				}));
				scope.slots.inject("sidebar.workspaces.session.row.action", () => scope.slots.register({
					name: "sidebar.workspaces.session.row.action", id: "session-tools.fold-children", order: 50, locale: UI_LOCALE,
				}, function SidebarFoldChildren({ sessionId, t = translate }) {
					const action = useSidebarPreference(() => foldAction(sessionId));
					if (!action) return null;
					const label = t(action);
					const expanded = action === "nestedCollapse";
					return react.createElement(Tooltip, { label, side: "bottom", align: "end", delayMs: 500, portal: true },
						react.createElement("button", {
							type: "button", "data-session-tools-toggle": "", "aria-label": label, "aria-expanded": expanded,
							onClick: () => toggleChildren(sessionId),
						}, react.createElement(expanded ? IconChevronUpOutlineRegular : IconChevronDownOutlineRegular, { size: 14, "aria-hidden": true })));
				}));
				scope.effect(() => {
					const style = document.createElement("style");
					style.textContent = `
						[data-session-tools-layout] { position:relative; display:flex; flex-direction:column; reading-flow:flex-visual; }
						[data-session-tools-layout] > * { order:var(--session-tools-order, 0); flex-shrink:0; }
						[data-session-tools-level] { margin-inline-start:calc(var(--session-tools-depth) * 16px); }
						[data-session-tools-hidden] { display:none !important; }
						[data-session-tools-summary] {
							flex:none; white-space:nowrap; font-size:11px; margin-inline:5px;
							color:var(--dsw-alias-label-secondary); max-width:44%; overflow:hidden; text-overflow:ellipsis;
						}
						[data-session-tools-summary="failed"] { color:var(--dsw-alias-state-error-primary); }
						[data-session-tools-summary="pending"], [data-session-tools-summary="unread"] { color:var(--dsw-alias-state-business-primary); }
						[data-row-key]:hover > [data-session-tools-summary] { max-width:34%; }
						[data-session-tools-parent-link] {
							display:flex; align-items:center; box-sizing:border-box; height:32px;
							border-inline:var(--dsh-sidebar-paint-inset, 1px) solid transparent;
							padding:0 8px;
							padding-inline-start:calc(var(--dsh-sidebar-row-padding, 12px) - var(--dsh-sidebar-paint-inset, 1px) + var(--dsh-workspace-indent, 0px));
							border-radius:var(--dsw-radius-md); background-clip:padding-box;
							color:var(--dsw-alias-label-primary); cursor:pointer;
						}
						[data-session-tools-parent-link][aria-selected="true"] { background-color:var(--dsw-alias-interactive-bg-hover); }
						[data-session-tools-parent-link] > span:first-child { width:16px; height:20px; flex:none; display:grid; place-items:center; }
						[data-session-tools-parent-link] > span[data-running]::before {
							content:""; width:10px; height:10px; box-sizing:border-box;
							border:1px solid var(--dsw-alias-border-l3); border-inline-end-color:var(--dsw-alias-label-secondary); border-radius:50%;
						}
						[data-session-tools-parent-link] > span:nth-child(2) {
							margin-inline-start:var(--dsh-sidebar-label-gap, 4px);
							font-weight:500; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
						}
						@media (hover:hover) {
							[data-session-tools-parent-link]:hover { background-color:var(--dsw-alias-interactive-bg-hover); }
							[data-session-tools-toggle]:hover { color:var(--dsw-alias-label-primary); }
						}
						[data-session-tools-toggle] {
							flex:none; display:inline-flex; align-items:center; justify-content:center;
							width:24px; height:24px; margin:-4px; padding:0; border:0;
							background:transparent; color:var(--dsw-alias-label-tertiary);
							border-radius:var(--dsw-radius-xs); cursor:pointer;
						}
						[data-session-tools-toggle]:focus-visible { outline-offset:-2px; }
						[data-session-tools-parent-link] > [data-session-tools-toggle] { margin-inline-start:auto; }
						[data-session-tools-insert-anchor]::after { translate:0 var(--session-tools-insert-shift); }
						[data-session-tools-restore-target][role="treeitem"] {
							position:relative;
							box-shadow:inset 0 0 0 1px var(--dsw-alias-state-business-primary);
						}
						[data-session-tools-restore-target][role="treeitem"][data-row-key]::before { background:none; }
						[data-session-tools-restore-target] > :is([class*="rowResting"], [class*="rowActions"]) { visibility:hidden; }
						[data-session-tools-restore-target][role="treeitem"][data-row-key]::after,
						[data-session-tools-restore-target][data-session-tools-parent-link]::after {
							content:attr(data-session-tools-restore-target);
							position:absolute; z-index:2; inset:50% 4px auto auto; height:auto;
							transform:translateY(-50%); padding:2px 5px;
							border-radius:var(--dsw-radius-xs); background:var(--dsw-alias-interactive-bg-hover);
							color:var(--dsw-alias-label-primary); font-size:11px; pointer-events:none;
						}
					`;
					document.head.append(style);
					const layouts = new Map();
					const parentLinks = new Map();
					const rowTails = new WeakMap();
					const watermarks = new WeakMap();
					// DSH clears completionFailed on read. For visible folded trees, also
					// check the latest turn of proven creations, once per activity change.
					// Retain only the failed IDs. Never poll hidden transcripts.
					const failed = new Set();
					let readKey, reading;
					function checkFolded(ids, catalog) {
						const candidates = ids.filter(id => !running(id));
						const key = JSON.stringify(candidates.map(id => [id, catalog.byId[id].updatedAt]));
						if (readKey === key) return;
						readKey = key;
						reading?.abort();
						if (failed.size) { failed.clear(); schedule(); }
						if (!candidates.length) return;
						reading = new AbortController();
						const { signal } = reading;
						const byCreator = new Map();
						for (const id of candidates) {
							const creator = catalog.byId[id].parentId;
							if (!byCreator.has(creator)) byCreator.set(creator, []);
							byCreator.get(creator).push(id);
						}
						// Bound concurrent work even if a whole workspace was folded.
						void (async () => {
							for (const [sessionId, group] of byCreator) {
								for (let i = 0; i < group.length; i += 8) {
									if (signal.aborted) return;
									const targetIds = group.slice(i, i + 8);
									try {
										const rows = await readCreationReceipts({ sessionId, targetIds },
											AbortSignal.any([signal, AbortSignal.timeout(12000)]));
										if (signal.aborted) return;
										for (const row of rows) {
											if (["failed", "blocked", "incomplete"].includes(row.latestStatus)) failed.add(row.sessionId);
										}
									} catch { /* Native status is still available on older hosts. */ }
								}
							}
							if (!signal.aborted && failed.size) schedule();
						})();
					}
					let frame, dragging, selection, icons;
					const iconRoot = require("react-dom/client").createRoot(document.createElement("div"));
					iconRoot.render(react.createElement("span", { ref: node => {
						if (!node) return;
						const [expand, collapse] = node.children;
						icons = { expand, collapse };
						schedule();
					} }, react.createElement(IconChevronDownOutlineRegular, { size: 14, "aria-hidden": true }),
					react.createElement(IconChevronUpOutlineRegular, { size: 14, "aria-hidden": true })));
					const idOf = row => row.dataset.sessionToolsParentLink ?? row.getAttribute("data-row-key").slice("session:".length);
					// The HoverCard anchor is inside a span in the shipped hosts.
					const itemOf = row => row.parentElement.tagName === "SPAN" ? row.parentElement : row;
					const rowOf = item => item.hasAttribute("data-session-tools-parent-link") || item.matches(sidebarSessionRow)
						? item : item.querySelector(`:scope > ${sidebarSessionRow}`);
					const reset = row => {
						row.querySelector(":scope > [data-session-tools-summary]")?.remove();
						row.removeAttribute("data-session-tools-level");
						row.removeAttribute("aria-level");
						row.style.removeProperty("--session-tools-depth");
						rowTails.delete(row);
					};
					function updateParentLink(row, expanded) {
						const button = row.lastElementChild;
						const label = translate(expanded ? "nestedCollapse" : "nestedExpand");
						button.setAttribute("aria-expanded", String(expanded));
						button.setAttribute("aria-label", label);
						button.title = label;
						if (icons && button.dataset.expanded !== String(expanded)) {
							button.dataset.expanded = String(expanded);
							button.replaceChildren((expanded ? icons.collapse : icons.expand).cloneNode(true));
						}
					}
					function clearLayout(list, items) {
						list.removeAttribute("data-session-tools-layout");
						for (const item of items) {
							item.removeAttribute("data-session-tools-hidden");
							item.style.removeProperty("--session-tools-order");
							const row = rowOf(item);
							if (row) reset(row);
						}
					}
					function makeParentLink(id) {
						const row = document.createElement("div");
						// DSH animates real children by data-row-key. Let the host keep
						// owning those animations without tracking this temporary link.
						row.dataset.sessionToolsParentLink = id;
						row.setAttribute("role", "treeitem");
						row.setAttribute("aria-selected", "false");
						row.tabIndex = 0;
						const button = document.createElement("button");
						button.type = "button";
						button.dataset.sessionToolsToggle = "";
						button.addEventListener("click", event => {
							event.stopPropagation();
							toggleChildren(id);
						});
						row.append(document.createElement("span"), document.createElement("span"), button);
						row.addEventListener("click", () => openToolSession(openSession, id));
						row.addEventListener("keydown", event => {
							if (event.target !== row || (event.key !== "Enter" && event.key !== " ")) return;
							event.preventDefault();
							openToolSession(openSession, id);
						});
						return row;
					}
					const activeParent = id => detached.has(id) ? undefined : parents.get(id);
					function showSummary(row, ids, catalog, statuses) {
						let badge = row.querySelector(":scope > [data-session-tools-summary]");
						if (!ids?.length) { badge?.remove(); return; }
						const counts = foldSummary(ids, catalog, statuses, failed);
						const labels = counts.map(([key, count]) => translate("fold." + key, { count }));
						if (!badge) {
							badge = document.createElement("span");
							row.insertBefore(badge, row.lastElementChild);
						}
						badge.dataset.sessionToolsSummary = counts[0][0];
						if (badge.textContent !== labels[0]) badge.textContent = labels[0];
						badge.title = labels.join(" · ");
						badge.setAttribute("aria-label", badge.title);
					}
					// DSH pages idle rows before nesting. Refill only the original page.
					// Remember the last request so a manual collapse never loops back open.
					function refill(list, rows, catalog) {
						const more = list.querySelector(':scope > button[data-row-key^="overflow:"]');
						if (!more) { watermarks.delete(list); return; }
						const idle = [...rows].filter(([id]) => !catalog.byId[id]?.running && !catalog.byId[id]?.blank);
						const hidden = idle.filter(([, row]) => itemOf(row).hasAttribute("data-session-tools-hidden"));
						if (!hidden.length) { watermarks.delete(list); return; }
						const previous = watermarks.get(list);
						const capacity = previous?.capacity ?? idle.length;
						const suppressed = previous && (idle.length < previous.requested || previous.suppressed);
						if (suppressed || idle.length - hidden.length >= capacity || more.getAttribute("aria-expanded") !== "false") {
							watermarks.set(list, { capacity, requested: idle.length, suppressed });
							return;
						}
						if (idle.length === previous?.requested) return;
						watermarks.set(list, { capacity, requested: idle.length });
						more.click();
					}
					function supplyParents(list, nativeRows) {
						const previous = parentLinks.get(list) ?? new Map();
						const used = new Map();
						const before = new Map();
						// In grouped mode the native overflow control proves that the
						// workspace has more rows. Flat and filtered views stay host-owned.
						if (list.querySelector(':scope > [data-row-key^="overflow:"]')) {
							const catalog = sessions.getSnapshot().byId;
							for (const id of nativeRows.keys()) {
								const missing = new Set();
								let ancestor = activeParent(id);
								while (ancestor && ancestor !== id && !nativeRows.has(ancestor) && !used.has(ancestor) && !missing.has(ancestor)) {
									missing.add(ancestor);
									ancestor = activeParent(ancestor);
								}
								if (ancestor === id || missing.has(ancestor) || missing.size === 0) continue;
								before.set(id, [...missing].reverse().map(parentId => {
									const row = previous.get(parentId) ?? makeParentLink(parentId);
									const parent = catalog[parentId];
									const title = parent.title?.trim() || translate("untitledSession");
									if (row.children[1].textContent !== title) row.children[1].textContent = title;
									row.title = title;
									row.firstElementChild.toggleAttribute("data-running", parent.running === true);
									used.set(parentId, row);
									if (row.parentElement !== list) list.append(row);
									return row;
								}));
							}
						}
						for (const [id, row] of previous) {
							if (used.has(id)) continue;
							if (row.contains(document.activeElement)) nativeRows.get(id)?.focus({ preventScroll: true });
							row.remove();
						}
						if (used.size) parentLinks.set(list, used);
						else parentLinks.delete(list);
						return [...list.children].filter(item => !item.hasAttribute("data-session-tools-parent-link"))
							.flatMap(item => {
								const row = rowOf(item);
								const links = row ? before.get(idOf(row)) : undefined;
								return links ? [...links, item] : [item];
							});
					}
					function layout() {
						const lists = new Map();
						const catalog = sessions.getSnapshot();
						const statuses = statusStore?.getSnapshot();
						const allChildren = childIndex(parents, detached);
						const folded = [];
						const nextParentsWithChildren = new Set();
						let selected;
						for (const row of document.querySelectorAll(sidebarSessionRow)) {
							const list = itemOf(row).parentElement;
							if (!lists.has(list)) lists.set(list, new Map());
							lists.get(list).set(idOf(row), row);
							if (row.getAttribute("aria-selected") === "true") selected = row;
						}
						const reveal = selected && idOf(selected) !== selection;
						selection = selected && idOf(selected);
						for (const [list, items] of layouts) {
							if (!lists.has(list)) { clearLayout(list, items); layouts.delete(list); }
						}
						for (const [list, links] of parentLinks) {
							if (lists.has(list)) continue;
							for (const link of links.values()) link.remove();
							parentLinks.delete(list);
						}
						for (const [list, rows] of lists) {
							const nativeRows = new Map(rows);
							const items = supplyParents(list, rows);
							for (const item of items) {
								const row = rowOf(item);
								if (row) rows.set(idOf(row), row);
							}
							const edges = new Map();
							const children = new Map();
							for (const item of items) {
								const row = rowOf(item);
								if (!row) continue;
								const id = idOf(row);
								const parent = activeParent(id);
								if (!rows.has(parent)) continue;
								edges.set(id, parent);
								if (!children.has(parent)) children.set(parent, []);
								children.get(parent).push(id);
							}
							for (const id of children.keys()) nextParentsWithChildren.add(id);
							if (reveal && rows.get(selection) === selected) {
								const ancestors = new Set([selection]);
								let changed = false;
								for (let parent = edges.get(selection); parent && !ancestors.has(parent); parent = edges.get(parent)) {
									ancestors.add(parent);
									if (collapsed.delete(parent)) changed = true;
								}
								if (changed) savePreferences();
							}
							if (!edges.size) {
								const previous = layouts.get(list);
								if (previous) { clearLayout(list, previous); layouts.delete(list); }
								continue;
							}
							const ordered = [];
							const visited = new Set();
							function visit(id, depth, hidden) {
								if (visited.has(id)) return;
								visited.add(id);
								const row = rows.get(id);
								const childIds = children.get(id) ?? [];
								const isCollapsed = collapsed.has(id);
								const nested = !hidden && isCollapsed ? descendants(id, allChildren) : null;
								if (nested) for (const child of nested) folded.push(child);
								showSummary(row, nested, catalog, statuses);
								row.setAttribute("aria-level", String(depth + 1));
								row.toggleAttribute("data-session-tools-level", depth > 0);
								itemOf(row).toggleAttribute("data-session-tools-hidden", hidden);
								row.style.setProperty("--session-tools-depth", String(depth));
								if (row.hasAttribute("data-session-tools-parent-link")) updateParentLink(row, !isCollapsed);
								ordered.push(itemOf(row));
								let tail = row;
								for (const child of childIds) tail = visit(child, depth + 1, hidden || isCollapsed) ?? tail;
								rowTails.set(row, tail);
								return hidden ? undefined : tail;
							}
							for (const item of items) {
								const row = rowOf(item);
								if (!row) ordered.push(item);
								else if (!edges.has(idOf(row))) visit(idOf(row), 0, false);
							}
							// If older data contains a cycle, leave those rows at the top level.
							for (const [id, row] of rows) if (!visited.has(id)) {
								const item = itemOf(row);
								item.removeAttribute("data-session-tools-hidden");
								reset(row);
								ordered.push(item);
							}
							list.dataset.sessionToolsLayout = "";
							ordered.forEach((item, index) => item.style.setProperty("--session-tools-order", String(index * 2)));
							layouts.set(list, items);
							refill(list, nativeRows, catalog);
						}
						checkFolded(folded, catalog);
						if (nextParentsWithChildren.size !== parentsWithChildren.size || [...nextParentsWithChildren].some(id => !parentsWithChildren.has(id))) {
							parentsWithChildren = nextParentsWithChildren;
							notify();
						}
					}
					function schedule() {
						if (frame !== undefined) return;
						frame = view.requestAnimationFrame(() => { frame = undefined; layout(); });
					}
					function refresh() {
						const workspace = workspaces.getSnapshot();
						workspaceBySession = new Map(workspace.items.flatMap(item => item.sessionIds.map(id => [id, item.workspaceId])));
						pinnedSessions = new Set(workspace.pinnedSessionIds);
						notify();
					}
					function clearAnchor(row) {
						row?.removeAttribute("data-session-tools-insert-anchor");
						row?.style.removeProperty("--session-tools-insert-shift");
					}
					function clearDrag() {
						clearAnchor(dragging?.anchor);
						dragging?.restoreRow?.removeAttribute("data-session-tools-restore-target");
						dragging = undefined;
					}
					function dragStart(event) {
						const row = event.target.closest?.(sidebarSessionRow);
						clearDrag();
						if (!row?.draggable) return;
						const id = idOf(row);
						const restoreParent = detached.has(id) ? parents.get(id) : undefined;
						if (!restoreParent && !row.hasAttribute("data-session-tools-level")) return;
						dragging = { id, list: itemOf(row).parentElement, workspace: workspaceBySession.get(id), restoreParent };
					}
					function canDropAt(row) {
						return itemOf(row).parentElement === dragging.list && !row.hasAttribute("data-session-tools-level") &&
							workspaceBySession.get(idOf(row)) === dragging.workspace && !pinnedSessions.has(idOf(row));
					}
					function useNativeDropTarget(event) {
						if (!dragging) return;
						const row = event.target.closest?.(sidebarSessionRow);
						if (!row) return;
						if (!canDropAt(row)) {
							// Like releasing outside the native list, keep its last valid marker.
							event.stopPropagation();
							if (dragging.anchor && event.dataTransfer) {
								event.preventDefault();
								event.dataTransfer.dropEffect = "move";
							}
							return;
						}
						showInsertAnchor(row);
					}
					function showInsertAnchor(row) {
						if (dragging.anchor !== row) clearAnchor(dragging.anchor);
						dragging.anchor = row;
						if (!row) return;
						// DSH's after marker sits on the target row. A branch extends that
						// row's visible boundary through its last expanded descendant.
						const tail = rowTails.get(row) ?? row;
						const shift = tail.getBoundingClientRect().bottom - row.getBoundingClientRect().bottom;
						row.dataset.sessionToolsInsertAnchor = "";
						row.style.setProperty("--session-tools-insert-shift", `${shift}px`);
					}
					function restoreTargetAt(event) {
						const row = event.target.closest?.(`${sidebarSessionRow}, [data-session-tools-parent-link]`);
						if (!row || itemOf(row).parentElement !== dragging.list) return;
						const id = idOf(row);
						if (row.hasAttribute("data-session-tools-level") && activeParent(id) === dragging.restoreParent) {
							return { row, sibling: true };
						}
						if (id !== dragging.restoreParent) return;
						const { top, height } = row.getBoundingClientRect();
						const y = event.clientY - top;
						if (y >= height / 4 && y <= 3 * height / 4) return { row, sibling: false };
					}
					function handleRestoreDrag(event) {
						const target = restoreTargetAt(event);
						const restoreRow = target && !target.sibling ? target.row : undefined;
						if (dragging.restoreRow !== restoreRow) {
							dragging.restoreRow?.removeAttribute("data-session-tools-restore-target");
							dragging.restoreRow = restoreRow;
							restoreRow?.setAttribute("data-session-tools-restore-target", translate("nestedRestore"));
						}
						showInsertAnchor(target?.sibling ? target.row : undefined);
						if (restoreRow && event.dataTransfer) {
							event.preventDefault();
							event.dataTransfer.dropEffect = "move";
						}
						// A restore must land inside the branch. Releasing outside keeps
						// DSH's ordinary drop behavior without changing the nesting.
						if (event.type === "drop") dragging.restore = Boolean(target);
					}
					function dragOverOrDrop(event) {
						if (dragging?.restoreParent) handleRestoreDrag(event);
						else useNativeDropTarget(event);
					}
					function dragEnd(event) {
						// DSH owns the persisted order. The plugin only changes the nesting.
						if (dragging && event.dataTransfer?.dropEffect === "move") {
							if (dragging.restoreParent) {
								if (dragging.restore && parents.get(dragging.id) === dragging.restoreParent) move(dragging.id, false);
							} else if (dragging.anchor) move(dragging.id, true);
						}
						clearDrag();
					}
					function onStorage(event) {
						if (event.key !== sidebarPreferenceKey) return;
						loadPreferences();
						notify();
					}
					const rowChanged = node => node.nodeType === 1 && (node.matches(sidebarSessionRow) || node.querySelector(sidebarSessionRow));
					const observer = new view.MutationObserver(records => {
						if (records.some(record => record.type === "attributes" ? record.target.matches(sidebarSessionRow) :
							[...record.addedNodes, ...record.removedNodes].some(rowChanged))) schedule();
					});
					observer.observe(document.body, { subtree:true, childList:true, attributes:true, attributeFilter:["aria-selected"] });
					// Coalesce sibling completions. Do not replay old unread items on startup.
					let active = new Set([...parents.keys()].filter(running)), noticeTimer, sequence = 0;
					const finished = new Map();
					function trackTurns() {
						const next = new Set();
						for (const [id, parent] of parents) {
							if (detached.has(id)) continue;
							if (running(id)) next.add(id);
							else if (active.has(id)) finished.set(id, parent);
						}
						active = next;
						if (!finished.size || noticeTimer) return;
						noticeTimer = view.setTimeout(() => {
							noticeTimer = undefined;
							const groups = new Map();
							for (const [id, parent] of finished) {
								if (activeParent(id) !== parent || running(id)) continue;
								const group = groups.get(parent) ?? { title: label(parent), count: 0, failed: 0 };
								group.count++;
								if (statusStore?.getSnapshot().get(id)?.completionFailed) group.failed++;
								groups.set(parent, group);
							}
							finished.clear();
							if (!groups.size) return;
							const text = [...groups.values()].map(group => translate("finishedNotice", group) +
								(group.failed ? " · " + translate("noticeFailed", { count: group.failed }) : "")).join(" · ");
							toast = { id: ++sequence, text };
							publish();
						}, 450);
					}
					const unsubscribeSessions = sessions.subscribe(() => { refresh(); trackTurns(); });
					const unsubscribeStatuses = statusStore?.subscribe(() => { schedule(); trackTurns(); });
					const unsubscribeWorkspaces = workspaces.subscribe(refresh);
					listeners.add(schedule);
					const events = { dragstart: dragStart, dragover: dragOverOrDrop, drop: dragOverOrDrop, dragend: dragEnd };
					for (const [event, handler] of Object.entries(events)) document.addEventListener(event, handler, true);
					view.addEventListener("storage", onStorage);
					refresh();
					trackTurns();
					return () => {
						view.clearTimeout(noticeTimer);
						reading?.abort();
						observer.disconnect();
						if (frame !== undefined) view.cancelAnimationFrame(frame);
						clearDrag();
						for (const [list, items] of layouts) clearLayout(list, items);
						for (const links of parentLinks.values()) for (const link of links.values()) link.remove();
						iconRoot.unmount();
						for (const [event, handler] of Object.entries(events)) document.removeEventListener(event, handler, true);
						view.removeEventListener("storage", onStorage);
						listeners.delete(schedule);
						unsubscribeSessions();
						unsubscribeStatuses?.();
						unsubscribeWorkspaces();
						style.remove();
					};
				});
			});
		}

		const sessionLinkPrefix = "https://dsh.invalid/session/";

		function registerRelaySources(ctx, openSession, legacy) {
			const slot = "conversation.chat.node";
			if (typeof ctx.slots.entries !== "function" || typeof ctx.slots.subscribe !== "function") return;
			ctx.inject(["locale", "workspaces"], scope => {
				const sessions = scope.sessions.list;
				const workspaces = scope.workspaces.list;
				const subscribeSessions = listener => sessions.subscribe(listener);
				const getSessions = () => sessions.getSnapshot();
				const subscribeWorkspaces = listener => workspaces.subscribe(listener);
				const getWorkspaces = () => workspaces.getSnapshot();
				const labelStyle = { display: "flex", alignItems: "center", gap: 6, minWidth: 0,
					fontSize: "var(--dsh-content-font-size-secondary, 13px)", color: "var(--dsw-alias-label-tertiary)" };
				const contextLabelStyle = { ...labelStyle, margin: "0 16px 4px" };
				function useRelaySender({ source, sessionId, seq, t }) {
					const api = react.useSyncExternalStore(legacy.subscribe, legacy.snapshot);
					const [lookup, setLookup] = react.useState(null);
					const catalog = react.useSyncExternalStore(subscribeSessions, getSessions);
					const workspace = react.useSyncExternalStore(subscribeWorkspaces, getWorkspaces);
					const recorded = typeof source.sourceSessionId === "string" && source.sourceSessionId !== "" ? source.sourceSessionId : undefined;
					react.useEffect(() => {
						if (recorded || !api || !sessionId || !Number.isSafeInteger(seq)) return;
						let active = true;
						legacy.read(api, sessionId).then(senders => {
							if (active) setLookup({ api, sessionId, seq, sender: senders.get(seq) });
						}, () => { if (active) setLookup({ api, sessionId, seq }); });
						return () => { active = false; };
					}, [api, recorded, sessionId, seq]);
					const resolved = lookup?.api === api && lookup?.sessionId === sessionId && lookup?.seq === seq ? lookup : undefined;
					const sender = recorded ?? resolved?.sender;
					if (!sender) return { notice: resolved ? t("relayUnknown") : undefined };
					const target = catalog.ids.includes(sender) ? catalog.byId[sender] : undefined;
					if (!target || target.origin === "subagent") return { notice: t("relayUnavailable") };
					const title = target.title?.trim() || t("session");
					const archived = workspace.archivedSessionIds.includes(sender);
					return { id: sender, title: archived ? t("relayArchived", { title }) : title, archived };
				}
				const sourceTitleStyle = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 };
				function relaySourceName(sender, t, inHeader) {
					if (sender.archived) return react.createElement("span", { title: sender.title, style: sourceTitleStyle }, sender.title);
					return react.createElement(Button, {
						type: "button", variant: "ghost", size: "sm", title: sender.title, "aria-label": t("relayOpen", { title: sender.title }),
						style: { minWidth: 0, height: "auto", padding: inHeader ? 0 : "0 2px", fontSize: "inherit",
							color: "var(--dsw-alias-label-secondary)", textDecoration: "underline", textUnderlineOffset: 2,
							...(inHeader ? { position: "relative", zIndex: 1, pointerEvents: "auto" } : {}) },
						onClick: () => {
							const current = sessions.getSnapshot();
							if (current.ids.includes(sender.id) && current.byId[sender.id]?.origin !== "subagent" &&
								!workspaces.getSnapshot().archivedSessionIds.includes(sender.id)) openSession(sender.id);
						},
					}, react.createElement("span", { style: sourceTitleStyle }, sender.title));
				}
				function RelaySource({ source, sessionId, seq, inline, t }) {
					const style = inline ? labelStyle : contextLabelStyle;
					const sender = useRelaySender({ source, sessionId, seq, t });
					if (!sender.id) return sender.notice ? react.createElement("span", { style }, sender.notice) : null;
					return react.createElement("span", { "data-session-tools-relay-source": "", style },
						react.createElement("span", { style: { flexShrink: 0 } }, t("relayFrom")),
						relaySourceName(sender, t, false));
				}

				function RelayTrigger({ data, sessionId, t, nativeText }) {
					const sender = useRelaySender({ source: data.source, sessionId, seq: data.seq, t });
					const [open, setOpen] = react.useState(false);
					const bodyId = react.useId();
					const date = new Date(data.time);
					const now = new Date();
					const clock = [date.getHours(), date.getMinutes()].map(value => String(value).padStart(2, "0")).join(":");
					const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
					const dateLabel = date.toDateString() === now.toDateString() ? "" : nativeText(
						y === now.getFullYear() ? "clock.md" : "clock.ymd", { y, m, d });
					const title = sender.id ? t("relayReceivedFrom", { title: sender.title }) : t("relayReceived");
					const [prefix, suffix] = t("relayReceivedFrom", { title: "{title}" }).split("{title}");
					const text = open ? data.content.map(block => block.text).join("") : "";

					return react.createElement("section", {
						"data-turn-trigger": "", style: { minWidth: 0, border: "0.5px solid var(--dsw-alias-border-l1)",
							borderRadius: "var(--dsw-radius-xl)", background: "var(--dsw-alias-turn-trigger-bg, var(--dsw-alias-markdown-code-block))" },
					},
					react.createElement("div", { style: { position: "relative", display: "flex", alignItems: "center",
						gap: 10, padding: "12px 16px", color: "var(--dsw-alias-label-tertiary)" } },
						// Keep the disclosure hit area and the source button as separate controls.
						react.createElement("button", {
							type: "button", "aria-label": title, "aria-expanded": open, "aria-controls": bodyId,
							onClick: () => setOpen(value => !value), style: { position: "absolute", inset: 0, border: 0,
								borderRadius: "var(--dsw-radius-xl)", padding: 0, cursor: "pointer", background: "transparent" },
						}),
						react.createElement(IconContextInjectionOutlineRegular, { size: 14, "aria-hidden": true, style: { flex: "none", pointerEvents: "none" } }),
						react.createElement("span", { "data-session-tools-relay-source": sender.id ? "" : undefined,
							style: { display: "flex", alignItems: "baseline", flex: 1, minWidth: 0, pointerEvents: "none",
								fontSize: "var(--dsh-content-font-size, 14px)" } },
							sender.id ? [
								react.createElement("span", { key: "prefix", style: { whiteSpace: "pre" } }, prefix),
								react.createElement("span", { key: "source", style: { minWidth: 0, display: "inline-flex" } }, relaySourceName(sender, t, true)),
								react.createElement("span", { key: "suffix", style: { flexShrink: 0 } }, suffix),
							] : title),
						react.createElement("time", { dateTime: date.toISOString(), style: { font: "var(--dsw-font-xxs-12)", flex: "none", pointerEvents: "none" } },
							dateLabel ? `${dateLabel} ${clock}` : clock),
						react.createElement("span", { "aria-hidden": true, style: { display: "inline-flex",
							flex: "none", pointerEvents: "none", transform: open ? "rotate(180deg)" : undefined } },
							react.createElement(IconChevronDownOutlineRegular, { size: 12 }))),
					open && react.createElement("div", { id: bodyId, style: { padding: "0 16px 12px 40px",
						font: "var(--dsw-font-xxs-12)", color: "var(--dsw-alias-label-secondary)" } },
						sender.notice && react.createElement("div", null, sender.notice),
						text && react.createElement("pre", { "data-context-text": "", style: { margin: 0, font: "inherit",
							whiteSpace: "pre-wrap", overflowWrap: "anywhere", overflow: "auto", maxHeight: 240 } }, text)));
				}
				scope.effect(() => {
					const mounted = new Map();
					function update() {
						const entries = scope.slots.entries(slot);
						for (const key of ["turn-trigger", "context"]) {
							const native = entries.find(entry => entry.options.key === key && entry.locale === "chat" &&
								(entry.options.priority ?? 0) === 0 && !entry.children && !entry.inject);
							if (mounted.get(key)?.native === native) continue;
							mounted.get(key)?.dispose();
							mounted.delete(key);
							if (!native || entries.some(entry => entry.options.key === key && entry.options.priority === -1)) continue;
							const nativeText = scope.locale.bind(native.locale);
							const dispose = scope.slots.register({ name: slot, key, priority: -1, locale: UI_LOCALE,
								inject: sessionId => ({ relayViewSessionId: sessionId }) }, props => {
								const data = props.node?.data;
								const source = data?.source;
								if (source?.kind !== "tool-session" || source.form !== "relay") {
									return react.createElement(native.component, { ...props, t: nativeText });
								}
								const inline = key === "turn-trigger";
								if (inline && Number.isFinite(data.time) && Array.isArray(data.content) &&
									data.content.every(block => block?.type === "text" && typeof block.text === "string")) {
									return react.createElement(RelayTrigger, { data, sessionId: props.relayViewSessionId, t: props.t, nativeText });
								}
								const attribution = react.createElement(RelaySource, {
									source, seq: data.seq, sessionId: props.relayViewSessionId, inline, t: props.t,
								});
								const relayText = (label, ...args) => {
									if (label === "message.trigger.request" || label === "message.contextInjection") return props.t("relayReceived");
									// The host renders this value directly in the expanded trigger body.
									if (inline && label === "message.trigger.explanation") return attribution;
									return nativeText(label, ...args);
								};
								const card = react.createElement(native.component, { ...props, t: relayText });
								return inline ? card : react.createElement(react.Fragment, null, attribution, card);
							});
							mounted.set(key, { native, dispose });
						}
					}
					const unsubscribe = scope.slots.subscribe(slot, update);
					update();
					return () => {
						unsubscribe();
						for (const { dispose } of mounted.values()) dispose();
					};
				});
			});
		}

		function registerSessionLinks(ctx, openSession) {
			ctx.inject(["workspaces", "locale"], scope => {
				const locale = "session-tools.links";
				scope.effect(() => scope.locale.register(locale, {
					zh: { unavailable: "无法打开会话。会话可能已归档，或在当前 DSH 中不可用。" },
					en: { unavailable: "Could not open the session. It may be archived or unavailable in this DSH instance." },
				}));
				let notice = 0;
				let sequence = 0;
				const listeners = new Set();
				const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener); };
				const snapshot = () => notice;
				const publish = value => { notice = value; for (const listener of listeners) listener(); };
				const dismiss = () => publish(0);
				function SessionLinkOverlay({ t }) {
					const current = react.useSyncExternalStore(subscribe, snapshot);
					return current ? react.createElement(Toast, { key: current, text: t("unavailable"), onDone: dismiss }) : null;
				}
				scope.slots.inject("shell.overlay", () => scope.slots.register({
					name: "shell.overlay", id: "session-tools.links", locale,
				}, SessionLinkOverlay));
				scope.effect(() => {
					if (typeof document === "undefined") return;
					function activate(event) {
						if (event.type === "keydown" && event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return;
						const anchor = event.target?.closest?.("a[href]");
						const href = anchor?.getAttribute("href");
						if (!href?.startsWith(sessionLinkPrefix)) return;
						const row = anchor.closest("[data-chat-flow-kind]");
						if (!row?.matches('[data-chat-flow-kind="assistant-step"]:not([data-chat-group-part="reasoning"])') || !row.closest("[data-chat-flow]")) return;
						// Handle the reserved URL before DSH's ordinary HTTP link action.
						event.preventDefault();
						event.stopPropagation();
						if (event.type !== "click" || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
						const payload = href.slice(sessionLinkPrefix.length);
						try {
							const sessionId = /^[^/?#]+$/u.test(payload) ? decodeURIComponent(payload) : "";
							const catalog = scope.sessions.list.getSnapshot();
							const archived = scope.workspaces.list.getSnapshot().archivedSessionIds;
							const target = catalog.byId[sessionId];
							if (target && catalog.ids.includes(sessionId) && target.origin !== "subagent" && !archived.includes(sessionId)) {
								openSession(sessionId);
								dismiss();
								return;
							}
						} catch (error) {
							console.error("[session-tools] opening the session link failed:", error);
						}
						publish(++sequence);
					}
					const events = ["click", "auxclick", "contextmenu", "keydown"];
					const options = { capture: true };
					for (const name of events) document.addEventListener(name, activate, options);
					return () => {
						for (const name of events) document.removeEventListener(name, activate, options);
					};
				});
			});
		}

		const settingsEntry = "session-tools-bundle";
		const settingsLocale = "session-tools.settings";
		const settingsFields = ["defaultSend", "defaultReceive"];
		const settingsCopy = {
			zh: {
				summary: "设置尚未单独配置的会话能否发送和接收消息。",
				defaultSend: "默认允许向其他会话发送",
				defaultSendHint: "关闭后，未单独设置的会话无法发送消息或创建带首条消息的会话。",
				defaultReceive: "默认允许接收其他会话消息",
				defaultReceiveHint: "关闭后，未单独设置的会话不会收到新的跨会话消息，插件也无法代建并投递首条消息。",
				overridden: "已覆盖",
				reset: "恢复默认",
				unavailable: "宿主未提供会话通信默认设置。",
				readOnly: "当前配置为只读。",
				saveFailed: "无法保存。请检查当前值后重试。",
				save: "保存",
				saving: "正在保存…",
			},
			en: {
				summary: "Choose whether sessions without their own settings can send and receive messages.",
				defaultSend: "Allow sending to other sessions by default",
				defaultSendHint: "When off, sessions without their own settings cannot send messages or create a session with a first message.",
				defaultReceive: "Allow receiving from other sessions by default",
				defaultReceiveHint: "When off, sessions without their own settings cannot receive new messages, including the first message in a session created by this plugin.",
				overridden: "Overridden",
				reset: "Reset to default",
				unavailable: "The host does not expose session communication defaults.",
				readOnly: "This configuration is read-only.",
				saveFailed: "Could not save. Check the current values and try again.",
				save: "Save",
				saving: "Saving…",
			},
		};
		const settingsRow = { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16,
			fontSize: 13, lineHeight: 1.5, color: "var(--dsw-alias-label-primary)" };
		const settingsActions = { display: "flex", alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end", gap: 8 };
		const settingsHint = { margin: 0, fontSize: 12, lineHeight: 1.5, color: "var(--dsw-alias-label-tertiary)" };
		const settingsReset = { height: "auto", padding: 0, fontSize: 12, lineHeight: 1.5, color: "var(--dsw-alias-label-secondary)" };

		function registerDefaultSettings(ctx) {
			ctx.inject(["configForms", "locale"], scope => {
				scope.effect(() => scope.locale.register(settingsLocale, settingsCopy));
				const model = new SettingsFormModel(scope.configForms.get(settingsEntry), settingsFields.map(field => ({
					field,
					format: value => typeof value === "boolean" ? String(value) : "",
					parse: text => text === "true" || text === "false" ? { kind: "set", value: text === "true" } : undefined,
				})));
				scope.effect(() => () => model.dispose());
				const store = model.bind(() => ({
					...model.shell(),
					fields: Object.fromEntries(settingsFields.map(field => [field, model.field(field)])),
				}));
				const { edit, resetField, save, discard } = model.actions();
				function DefaultSettings({ t, view }) {
					const state = react.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
					if (view === "summary") return t("summary");
					const disabled = !state.writable || state.saving;
					const labels = Object.fromEntries(["unavailable", "readOnly", "saveFailed", "save", "saving"].map(key => [key, t(key)]));
					return react.createElement(SettingsForm, { labels, state: { ...state, dirty: state.dirty && state.writable }, onSave: save, onDiscard: discard },
						settingsFields.map((field, index) => {
							const value = state.fields[field];
							const label = t(field);
							return react.createElement("div", { key: field, style: { display: "grid", gap: 6, padding: "12px 0",
								borderTop: index ? "0.5px solid var(--dsw-alias-border-l2)" : undefined } },
								react.createElement("div", { style: settingsRow },
									react.createElement("span", { style: { flex: 1, minWidth: 0 } }, label),
									react.createElement("div", { style: settingsActions },
										value.overridden && react.createElement(Tag, { tone: "neutral" }, t("overridden")),
										value.overridden && react.createElement(Button, {
											type: "button", variant: "ghost", size: "sm", disabled, style: settingsReset,
											"aria-label": `${t("reset")} · ${label}`, onClick: () => resetField(field),
										}, t("reset")),
										react.createElement(Switch, { checked: value.text === "true", disabled, label,
											onChange: checked => edit(field, String(checked)) }))),
								react.createElement("p", { style: settingsHint }, t(`${field}Hint`)));
						}));
				}
				scope.effect(() => scope.configForms.whileServed([settingsEntry], () => scope.slots.inject("plugins.row.config", () => scope.slots.register({
					name: "plugins.row.config",
					key: "@ryuu-64/dsh-session-tools#" + settingsEntry,
					locale: settingsLocale,
				}, DefaultSettings))));
			});
		}

		/**
		* Wait for the tool view slot list to exist, then register a keyed row that
		* replaces the default card for `session_create`.
		* @param ctx - the browser plugin context.
		*/
		function apply(ctx) {
			if (typeof document !== "undefined" && document.head) ctx.effect(() => {
				const style = document.createElement("style");
				// Match DSH's compact ToolDetails surface and its recorded-entity rows.
				style.textContent = `
.${delegationHeadingClass} { max-width: 55%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
[data-session-tools-group] .dsh-session-tools-group-title {
	flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.dsh-session-tools-group-content {
	display: flex; flex-direction: column; gap: 4px; margin: 4px 0 2px 22px;
	padding-inline-start: 8px; border-inline-start: .5px solid var(--dsw-alias-border-l2);
}
.dsh-session-tools-group-child {
	display: flex; align-items: center; gap: 8px; min-height: calc(24px + var(--dsh-content-font-delta, 0px));
	font-size: var(--dsh-content-font-size-secondary, 13px); color: var(--dsw-alias-label-secondary);
}
.dsh-session-tools-group-child > svg { flex: none; color: var(--dsw-alias-label-tertiary); }
.dsh-session-tools-group-child-title { display: flex; flex: 1; min-width: 0; }
.dsh-session-tools-group-call { display: grid; gap: 4px; margin: 2px 0 4px 4px; }
.dsh-session-tools-group-field {
	display: flex; align-items: baseline; gap: 10px; padding: 6px 10px;
	border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg);
	background: var(--dsw-alias-markdown-code-block); color: var(--dsw-alias-label-secondary); font: var(--dsw-font-xs-13);
}
.dsh-session-tools-group-field > span { flex: none; color: var(--dsw-alias-label-caption); }
.dsh-session-tools-group-field > pre {
	flex: 1; min-width: 0; max-height: 100px; margin: 0; overflow: auto;
	white-space: pre-wrap; overflow-wrap: anywhere; font: var(--dsw-font-xxs-12);
}
.dsh-session-tools-batch-summary { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-session-tools-batch-results {
	margin: 4px 0 4px 4px; overflow: hidden;
	border: .5px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-lg);
	background: var(--dsw-alias-markdown-code-block); color: var(--dsw-alias-label-secondary); font: var(--dsw-font-xs-13);
}
.dsh-session-tools-batch-results > ul { list-style: none; margin: 0; padding: 0; max-height: 320px; overflow: auto; }
.dsh-session-tools-batch-results > ul > li { margin: 0; padding: 6px 10px; }
.dsh-session-tools-batch-results > ul > li + li { border-top: .5px solid var(--dsw-alias-border-l2); }
.dsh-session-tools-batch-output { margin: 0; padding: 6px 10px; max-height: 320px; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; }
.dsh-session-tools-batch-caption { padding: 6px 10px 4px; color: var(--dsw-alias-label-caption); font-size: 12px; }
/* DSH ToolRow's in-flow Inspect action. The component is internal to ui-tool. */
.dsh-session-tools-tool-body { display: flex; flex-direction: column; }
.dsh-session-tools-tool-inspect {
	display: inline-flex; align-self: flex-start; align-items: center; gap: 4px;
	margin: 4px 0 2px 4px; padding: 2px 8px;
	border: .5px solid var(--dsw-alias-border-l3); border-radius: 999px; corner-shape: round;
	background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-secondary);
	font-size: 11px; line-height: 16px; cursor: pointer; opacity: 0; transition: opacity 100ms ease;
}
.dsh-session-tools-tool-inspect:focus-visible { opacity: 1; }
@media (hover: hover) {
	.dsh-session-tools-tool:hover > .dsh-session-tools-tool-body > .dsh-session-tools-tool-inspect { opacity: 1; }
	.dsh-session-tools-tool-inspect:hover { background: var(--dsw-alias-interactive-bg-hover-solid); color: var(--dsw-alias-label-primary); }
}
@media (hover: none) { .dsh-session-tools-tool-inspect { opacity: 1; } }
.dsh-session-tools-receipt-heading { display: flex; align-items: baseline; gap: 8px; }
.dsh-session-tools-receipt-title { flex: 1; min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
button.dsh-session-tools-receipt-title { border: 0; background: none; padding: 0; color: inherit; font: inherit; text-align: start; cursor: pointer; }
@media (hover: hover) { button.dsh-session-tools-receipt-title:hover { text-decoration: underline; } }
button.dsh-session-tools-receipt-title:focus-visible {
	outline: var(--dsw-focus-ring-width, 1px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 3px;
}
.dsh-session-tools-receipt-status {
	flex: none; display: inline-flex; align-items: center; gap: 5px; white-space: nowrap;
	color: var(--dsw-alias-label-caption); font-size: 12px;
}
.dsh-session-tools-receipt-status::before { content: ''; width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
.dsh-session-tools-receipt-status[data-tone="success"] { color: var(--dsw-alias-state-success-primary); }
.dsh-session-tools-receipt-status[data-tone="warning"] { color: var(--dsw-alias-state-warn-primary); }
.dsh-session-tools-receipt-status[data-tone="error"] { color: var(--dsw-alias-state-error-primary); }
.dsh-session-tools-receipt-detail { margin: 3px 0 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; white-space: pre-wrap; overflow-wrap: anywhere; }
`;
				document.head.append(style);
				return () => style.remove();
			});
            ctx.inject(["locale"], scope => {
                scope.effect(() => {
                    const unregister = scope.locale.register(UI_LOCALE, uiCopy);
                    translate = scope.locale.bind(UI_LOCALE);
                    return () => { translate = fallbackTranslate; unregister?.(); };
                });
            });
            registerDefaultSettings(ctx);
            const communication = createCommunicationStore();
			let communicationApi;
			const apiListeners = new Set();
			const legacyReads = new Map();
			const legacy = {
				subscribe: listener => { apiListeners.add(listener); return () => apiListeners.delete(listener); },
				snapshot: () => communicationApi,
				read(api, sessionId) {
					const now = Date.now();
					for (const [id, entry] of legacyReads) if (entry.expires <= now) legacyReads.delete(id);
					const existing = legacyReads.get(sessionId);
					if (existing) return existing.result;
					const entry = { expires: now + 30000, result: Promise.resolve().then(async () => {
						const result = await api.legacyRelaySources({ sessionId }, AbortSignal.timeout(12000));
						if (api !== communicationApi || !result?.ok) throw new Error("Relay sources are unavailable");
						return new Map(result.value.rows.map(({ seq, senderSessionId }) => [seq, senderSessionId]));
					}).catch(error => {
						if (legacyReads.get(sessionId) === entry) legacyReads.delete(sessionId);
						throw error;
					}) };
					legacyReads.set(sessionId, entry);
					return entry.result;
				},
			};
			const setCommunicationApi = api => {
				communicationApi = api;
				legacyReads.clear();
				for (const listener of apiListeners) listener();
			};
			const readCreationReceipts = async (request, signal) => {
				const api = communicationApi;
				const result = await api?.creationReceipts?.(request, signal);
				if (api !== communicationApi || !result?.ok || !Array.isArray(result.value?.rows)) throw new Error("Creation receipts are unavailable");
				return result.value.rows;
			};
			const readMessageSources = async (request, signal) => {
				const api = communicationApi;
				const result = await api?.messageSources?.(request, signal);
				if (api !== communicationApi || !result?.ok) throw new Error("Message sources are unavailable");
				return result.value;
			};
			ctx.inject(["remote"], async scope => {
				try {
					await scope.remote.$mount(remoteContribution);
					scope.inject(["remote.sessionCommunication"], ui => {
						ui.effect(() => communication.connect(ui.remote.sessionCommunication));
						ui.effect(() => {
							const api = ui.remote.sessionCommunication;
							setCommunicationApi(api);
							return () => { if (communicationApi === api) setCommunicationApi(undefined); };
						});
                        registerCommunicationUI(ui, communication);
					});
				} catch(error) { console.error("[session-tools] communication UI initialization failed", error); throw error; }
			});
			const register = (scope, openSession) => {
				const controls = {};
				registerNestedSidebar(scope, openSession, controls, readCreationReceipts);
				const sessions = scope.sessions.list;
				const workspaces = scope.get?.("workspaces")?.list;
				const subscribeSessions = listener => sessions.subscribe(listener);
				const subscribeWorkspaces = listener => workspaces?.subscribe(listener) ?? (() => {});
				function useTarget(id) {
					const session = react.useSyncExternalStore(subscribeSessions, () => {
						const catalog = sessions.getSnapshot();
						return id && catalog.ids.includes(id) ? catalog.byId[id] : undefined;
					});
					const archived = react.useSyncExternalStore(subscribeWorkspaces,
						() => !!id && (workspaces?.getSnapshot().archivedSessionIds.includes(id) ?? false));
					return { session, archived };
				}
				function useSendTarget(sessionId, messageId) {
					const target = useTarget(sessionId);
					const api = react.useSyncExternalStore(legacy.subscribe, legacy.snapshot);
					const load = react.useMemo(() => {
						if (!sessionId || !messageId || !api?.messageStatus) return;
						return async signal => {
							const result = await api.messageStatus({ sessionId, messageId }, signal);
							return result?.ok ? result.value.status : "unknown";
						};
					}, [api, sessionId, messageId]);
					const { data } = useRelationData(load, true, groupPending);
					return { ...target, observed: data };
				}
				scope.slots.inject("tool.call.toolview", function* () {
					const options = { name: "tool.call.toolview", locale: UI_LOCALE };
					yield scope.slots.register({ ...options, key: "session_create" }, props =>
						react.createElement(SessionCreateRow, { ...props, openSession, useTarget }));
					yield scope.slots.register({ ...options, key: "session_create_group" }, props =>
						react.createElement(SessionGroupRow, { ...props, openSession, useTarget, readCreationReceipts, groupControls: controls.Group }));
					yield scope.slots.register({ ...options, key: "session_send" }, props =>
						react.createElement(SessionReceiptRow, { ...props, isSend: true, openSession, useTarget: useSendTarget }));
					yield scope.slots.register({ ...options, key: "session_wait" }, props =>
						react.createElement(props.block?.meta?.scope === "messages" || Array.isArray(toolArguments(props.block)?.targets)
							? BatchWaitRow : SessionReceiptRow, { ...props, isSend: false, openSession, useTarget }));
					yield scope.slots.register({ ...options, key: "session_goal" }, props =>
						react.createElement(SessionGoalRow, { ...props, openSession, useTarget }));
					yield scope.slots.register({ ...options, key: "list_sessions" }, SessionListRow);
				});
				registerSessionLinks(scope, openSession);
				registerRelaySources(scope, openSession, legacy);
                let capabilities = {};
                const listeners = new Set();
                const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener); };
                const snapshot = () => capabilities;
                scope.slots.inject("conversation.session.header.utilities", () => scope.slots.register({
                    name: "conversation.session.header.utilities", id: "session-tools.relations", locale: UI_LOCALE,
                }, props => react.createElement(RelationsEntry, { ...props, ...react.useSyncExternalStore(subscribe, snapshot) })));
                scope.inject(["sidebarRight", "sidebarRightTabs"], ui => {
                    const sidebar = ui.sidebarRight;
                    if (!["openTab", "tabsIn", "focus"].every(key => typeof sidebar[key] === "function") || typeof sidebar.mounted?.getSnapshot !== "function" || typeof sidebar.mounted?.subscribe !== "function" || typeof sidebar.tabDomain?.occurrence !== "function" || typeof ui.sidebarRightTabs.register !== "function") return;
                    const shown = new Set(), visibility = new Map();
                    const storageKey = id => "dsh-session-tools:relations-shown:" + id;
                    const wasShown = id => {
                        if (shown.has(id)) return true;
                        try { return localStorage.getItem(storageKey(id)) === "1"; } catch { return false; }
                    };
                    const markShown = id => {
                        shown.add(id);
                        try { localStorage.setItem(storageKey(id), "1"); } catch { /* In-memory suppression still respects a close this run. */ }
                    };
                    const reveal = (id, automatic) => {
                        if (ui.sidebarRight.mounted.getSnapshot() !== id) return;
                        const existing = ui.sidebarRight.tabsIn(id).find(tab => tab.kind === RELATIONS_KIND);
                        if (existing) {
                            // A restored layout must keep the user's selected tab and collapsed state.
                            if (!automatic) {
                                const occurrence = sidebar.tabDomain.occurrence(id, { id: existing.id });
                                if (typeof sidebar.revealOccurrence === "function") sidebar.revealOccurrence(occurrence);
                                else if (visibility.get(existing.id)) sidebar.focus(existing.id);
                                else occurrence.tabActions.openTab(RELATIONS_KIND);
                            }
                        } else ui.sidebarRight.openTab(RELATIONS_KIND);
                        if (ui.sidebarRight.tabsIn(id).some(tab => tab.kind === RELATIONS_KIND)) markShown(id);
                    };
                    ui.effect(() => ui.sidebarRightTabs.register({
                        id: RELATIONS_TAB, kind: RELATIONS_KIND, keepMounted: true,
                        title: () => translate("session"),
                    }));
                    ui.slots.inject("sidebar.right.pane.tab", () => ui.slots.register({
                        name: "sidebar.right.pane.tab", key: RELATIONS_TAB, locale: UI_LOCALE,
                        inject: () => ({ openSession, visibility, communication, readCreationReceipts, readMessageSources, statusStore: ui.get("uiSession.sessionStatus") }),
                    }, RelationsTab));
                    ui.slots.inject("sidebar.right.pane.tab.title", () => ui.slots.register({
                        name: "sidebar.right.pane.tab.title", key: RELATIONS_TAB, locale: UI_LOCALE,
                    }, ({ t = translate }) => t("session")));
                    ui.effect(() => {
                        capabilities = { sidebar, reveal, wasShown };
                        listeners.forEach(listener => listener());
                        return () => { capabilities = {}; listeners.forEach(listener => listener()); };
                    });
                });
			};
			// Pre-0.2 hosts put UI selection on sessions. In 0.2 the Session
			// Controller only owns data/references; UIWorkspace owns mainView
			// retention, selection, panel reveal and release. Do not retain a
			// second reference here or await a history load before navigating.
			if (typeof ctx.sessions.open === "function") {
				register(ctx, (sessionId) => ctx.sessions.open(sessionId));
			} else {
				// Package client.inject is not a startup-order guarantee. Wait for
				// the actual service and bind the row to that service's lifetime.
				ctx.inject(["uiWorkspace"], (scope) => register(scope,
					(sessionId) => scope.uiWorkspace.openSession(sessionId)));
			}
		}

		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	},
});
