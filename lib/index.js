import { setImmediate as nextImmediate, setTimeout as delay } from "node:timers/promises";
import { randomUUID } from "node:crypto";
import { isAbsolute } from "node:path";
import z from "@deepseek-ai/schemastery";
import { defineTool } from "@deepseek-ai/dsh-tools";
import { createUserMessage } from "@deepseek-ai/dsh-llm";
import { brandString } from "@deepseek-ai/dsh-brand";
import { symbols } from "@deepseek-ai/cordis";
import { fallbackSessionTitle } from "@deepseek-ai/dsh-session-title";
import { createReceiptProjectionReader, foldReceipts, messageReceipt } from "./message-receipts.js";
import { createActivitySorter, readSlots } from "./session-activity.js";
import { createSessionDiscovery } from "./session-discovery.js";
import { communicationPermissions, trustedSource, communicationStatusSchema, communicationStatusText } from "./communication-permissions.js";
import { CommunicationRemote } from "./communication-remote.js";
import { readCreationReceipts } from "./session-creation-receipts.js";
import { readLegacyRelaySources } from "./relay-sources.js";
import { createMessageSourcesReader } from "./session-message-sources.js";
import { createGoalParameter, goalOutput, roundLimitDescription, sessionGoals } from "./session-goals.js";

/** Stable Loader identity and producer-owned message source (V3 and V4). */
const name = "tool-session";
const Config = z.object({
	defaultSend: z.boolean().default(true).volatile(),
	defaultReceive: z.boolean().default(true).volatile(),
});
// Public fallback helper, using the shipped dsh-base 0.1.5-rc.2 limits.
// SessionTitleService.rename still enforces the host's accepted-title limit.
const fallbackTitleWords = 5;
const fallbackTitleBytes = 40;
/** Host services this tool needs: where it registers tools, and what it creates a session with. */
const inject = [
	"tools",
	"agents",
	"sessionTitle",
	"workspaceRegistry",
	"agentDefaultModel",
	"storageDomain"
];
/** List the existing workspaces, so a rejected path tells the caller what to use instead. */
function workspaceCatalogue(registry) {
	const items = registry.list();
	return items.map((workspace) => `${workspace.title} (${workspace.path})`).join("; ");
}
const sessionLinkPrefix = "https://dsh.invalid/session/";
const citeSessionLink = "When referring to a returned session in your reply, use its Markdown link with the session title as the label. " +
	`If you only have the sessionId, the link destination is ${sessionLinkPrefix}<URL-encoded sessionId>.`;

/** Provide Markdown the model can reuse without constructing or guessing the target. */
function sessionReference(title, sessionId, link = true) {
	const raw = typeof title === "object" && title !== null ? title.title : title;
	const titleText = typeof raw === "string" ? raw.trim() : "";
	const label = titleText || sessionId;
	// The published RC2 Markdown renderer accepts HTTPS and drops custom schemes.
	// The client handles this reserved destination entirely inside the chat UI.
	let reference = label;
	if (link) {
		const escaped = label.replace(/[\r\n]+/gu, " ").replace(/[\\[\]`*_<>~&^]/gu, "\\$&");
		const target = encodeURIComponent(sessionId).replace(/\(/gu, "%28").replace(/\)/gu, "%29");
		reference = `[${escaped}](${sessionLinkPrefix}${target})`;
	}
	return titleText ? `${reference} · ${sessionId}` : reference;
}
/**
* Ask before touching another session, except for the explicit full-access
* preset. Sandbox and approval are independent policies: `never` alone denies
* approval requests, it does not grant permission.
* @param ctx - services of the calling agent.
* @param exec - the running tool execution, including its cancellation signal.
* @param reason - what is about to happen, in the person's own terms.
* @param chineseReason - matching copy for the native Chinese approval card.
* @throws when permission cannot be established or the request is not allowed.
*/
async function requireApproval(ctx, exec, reason, chineseReason) {
	const cancelled = () => {
		if (exec.signal?.aborted) throw new Error(`the tool was cancelled, so ${reason} was not done`);
	};
	cancelled();
	const approval = ctx.get("approval");
	const sandboxPolicy = ctx.get("sandboxPolicy");
	if (typeof approval?.overrideOf !== "function" || typeof approval?.request !== "function" || typeof sandboxPolicy?.resolve !== "function") {
		throw new Error(`this DSH cannot establish permission, so ${reason} was not done`);
	}
	const session = exec.agent.session;
	const mode = sandboxPolicy.resolve({ session })?.mode;
	const policy = approval.overrideOf(session) ?? approval.config?.policy ?? "ask";
	if (!["read-only", "workspace-write", "danger-full-access"].includes(mode) || !["ask", "never"].includes(policy)) {
		throw new Error(`this DSH cannot establish permission, so ${reason} was not done`);
	}
	cancelled();
	if (mode === "danger-full-access" && policy === "never") return;
	const outcome = await approval.request({
		agent: exec.agent,
		toolName: exec.name,
		callId: exec.callId,
		reason,
		displayReason: { en: reason, zh: chineseReason },
		signal: exec.signal
	});
	// A late answer must not revive a tool execution that has been cancelled.
	cancelled();
	if (outcome === "allowed-once") return;
	throw new Error(
		outcome === "rejected"
			? `the person declined: ${reason} was not done`
			: `no answer to the approval request, so ${reason} was not done (${outcome})`
	);
}
/**
* Give the new session the route selected for the caller's next step, falling
* back to the host default when no route is available.
*/
function currentSelection(ctx, agent) {
	let inherited;
	try {
		if (typeof agent.model?.current === "function") inherited = agent.model.current();
		else {
			const state = ctx.get("sessionProjections")?.stateOf(agent.session, "modelSelection");
			inherited = state?.pending ?? state?.lastUsed;
		}
	} catch {}
	if (inherited != null) return {
		provider: inherited.provider,
		model: inherited.model,
		...inherited.reasoningEffort === void 0 ? {} : { reasoningEffort: inherited.reasoningEffort }
	};
	const selected = ctx.agentDefaultModel.currentSelection();
	return {
		provider: selected.provider,
		model: selected.model
	};
}
/**
* Find the agent preset the new session should start on: the one this session
* uses, or the default preset when this session has none. A new session without
* a preset gets no tools, so it would sit in the list unable to do anything.
* @param ctx - services of the calling agent.
* @param agent - the calling agent.
* @param presets - the preset registry, when one is composed.
* @returns the preset id to use, or undefined when there is none.
*/
async function resolvePreset(ctx, agent, presets) {
	if (presets === void 0) return void 0;
	try {
		const current = typeof presets.presetForSession === "function"
			? presets.presetForSession(agent.session)
			: ctx.get("sessionProjections")?.stateOf(agent.session, "agentPreset");
		if (typeof current === "string") return current;
	} catch {}
	try {
		return (await presets.resolve(void 0)).id;
	} catch {
		return void 0;
	}
}
/**
* Bound a wait request to a usable budget: a missing or nonsensical value falls
* back to the default, and the ceiling keeps one tool call from hanging a turn
* forever. A timeout is reported, never treated as an error.
* @param requested - the caller's requested budget in milliseconds, if any.
* @returns the budget actually used.
*/
function waitBudgetMs(requested) {
	const DEFAULT_MS = 60_000;
	const MAX_MS = 300_000;
	if (typeof requested !== "number" || !Number.isFinite(requested) || requested <= 0) return DEFAULT_MS;
	return Math.max(1, Math.min(Math.trunc(requested), MAX_MS));
}
/** Own only this observation: never forward its abort signal to a target agent. */
async function observeWait(requested, callerSignal, observe) {
	const startedAt = Date.now();
	const controller = new AbortController();
	const cleanups = new Set();
	const stopped = Promise.withResolvers();
	let status;
	const stop = (reason) => {
		if (status !== undefined) return;
		status = reason;
		stopped.resolve({ waitStatus: reason, completed: false });
		controller.abort();
	};
	const onAbort = () => stop("callerCancelled");
	let timer;
	try {
		callerSignal?.addEventListener("abort", onAbort, { once: true });
		if (callerSignal?.aborted) onAbort();
		else timer = setTimeout(() => stop("timedOut"), waitBudgetMs(requested));
		const result = await Promise.race([
			stopped.promise,
			(async () => {
				controller.signal.throwIfAborted();
				const value = await observe(controller.signal, cleanup => {
					cleanups.add(cleanup);
					return () => cleanups.delete(cleanup);
				});
				controller.signal.throwIfAborted();
				return { waitStatus: "completed", completed: true, ...value };
			})()
		]);
		return { ...result, elapsedMs: Date.now() - startedAt };
	} finally {
		clearTimeout(timer);
		callerSignal?.removeEventListener("abort", onAbort);
		// This also releases an outstanding polling timer or cancellable log read.
		controller.abort();
		await Promise.all([...cleanups].map(cleanup => cleanup()));
	}
}

/** Snapshot the delivery itself, including reentrant claims/removals in followup. */
function deliveredReceipt(agent, messageId) {
	try {
		const events = agent.session.snapshotEvents?.();
		if (events !== undefined) {
			const result = messageReceipt(foldReceipts(events, agent.session.inheritedEventCount), messageId, events);
			if (result.messageStatus !== "unknown") return result;
		}
		if ([agent.inbox?.nextTurn, agent.inbox?.nextStep].some(list => Array.isArray(list) && list.some(message => message.id === messageId))) return { messageStatus: "queued", completed: false };
	} catch {}
	return { messageStatus: "unknown", completed: false, attributionNote: "Delivery returned, but this host does not provide reliable message attribution." };
}

/** Evaluate any number of receipts against the same target snapshot. */
function receiptSnapshot(ctx, readProjection, sessionId, log) {
	const target = ctx.agents.get(sessionId);
	const cached = log.session !== undefined && target?.session === log.session ? readProjection(log.session) : undefined;
	const state = cached !== undefined && cached.seq === (log.events.at(-1)?.seq ?? -1) ? cached : foldReceipts(log.events, log.inheritedEventCount);
	return { target, events: log.events, get(messageId) {
		let value = messageReceipt(state, messageId, log.events);
		// Pending live input is positive queue evidence even on a host without
		// durable inbox events. Its later disappearance will NEVER imply success.
		if (value.messageStatus === "unknown" && [target?.inbox?.nextTurn, target?.inbox?.nextStep].some(list => Array.isArray(list) && list.some(message => message.id === messageId))) {
			value = { messageStatus: "queued", completed: false };
		}
		if (target === undefined && ["queued", "delivered"].includes(value.messageStatus)) value = { ...value, attributionNote: "The saved message has no recorded turn result. This read does not resume the target." };
		return value;
	} };
}

async function readReceipts(ctx, readProjection, sessionId, signal, onCleanup) {
	return receiptSnapshot(ctx, readProjection, sessionId, await readSessionLog(ctx, sessionId, signal, onCleanup));
}

function receiptPending(value) {
	return value.messageStatus === "queued" || value.messageStatus === "delivered";
}

/** Read one exact message receipt. Quiet or a missing queue entry proves nothing. */
async function waitForReceipt(ctx, readProjection, sessionId, messageId, signal, onCleanup, onProgress) {
	for (;;) {
		const { target, get } = await readReceipts(ctx, readProjection, sessionId, signal, onCleanup);
		const value = get(messageId);
		onProgress(value);
		if (!receiptPending(value) || target === undefined) return value;
		await delay(25, undefined, { signal });
	}
}

/** Preserve the last receipt state on timeout/caller cancellation, never its output. */
async function observeReceipt(ctx, readProjection, sessionId, messageId, requested, callerSignal) {
	let latest = { messageStatus: "unknown", completed: false };
	const result = await observeWait(requested, callerSignal, (signal, onCleanup) =>
		waitForReceipt(ctx, readProjection, sessionId, messageId, signal, onCleanup, value => { latest = value; }));
	if (result.waitStatus === "completed") return result;
	const { output, ...receipt } = latest;
	return { ...receipt, ...result };
}

const maxWaitTargets = 8;

function waitTargets(args, exec) {
	if (args.sessionId !== undefined || args.messageId !== undefined) throw new Error("Pass targets or a single sessionId/messageId, not both");
	if (args.targets.length < 1 || args.targets.length > maxWaitTargets) throw new Error(`Pass 1 to ${maxWaitTargets} wait targets`);
	const bySession = new Map();
	for (const { sessionId, messageId } of args.targets) {
		const session = sessionId.trim(), message = messageId.trim();
		if (!session || !message) throw new Error("Each wait target needs a non-empty sessionId and messageId");
		if (exec.agent !== undefined && session === String(exec.agent.id)) throw new Error("session_wait cannot wait on its own session");
		const receipts = bySession.get(session) ?? new Map();
		if (receipts.has(message)) throw new Error("Each sessionId/messageId pair must be unique");
		receipts.set(message, { sessionId: session, messageId: message });
		bySession.set(session, receipts);
	}
	return bySession;
}

/** Observe sessions independently. A slow read must not hold another result back. */
async function observeReceiptBatch(ctx, readProjection, targets, requested, callerSignal) {
	const results = [];
	const pending = new Set([...targets.values()].flatMap(receipts => [...receipts.values()]));
	const ready = Promise.withResolvers();
	const record = (pair, value) => {
		pending.delete(pair);
		results.push({ ...pair, ...value });
		ready.resolve();
	};
	const recordSnapshot = (snapshot, receipts) => {
		let settled = false;
		for (const pair of receipts.values()) {
			if (!pending.has(pair)) continue;
			const value = snapshot.get(pair.messageId);
			if (receiptPending(value)) continue;
			if (value.messageStatus === "failed") {
				const end = snapshot.events.findLast(event => event.type === "turn/end" && event.data?.turn === value.turn);
				const reason = end?.data.reason?.error?.message;
				if (typeof reason === "string" && reason.trim()) value.failureReason = reason.slice(0, 600);
			}
			record(pair, value);
			settled = true;
		}
		return settled;
	};
	const recordReadError = (receipts, error) => {
		const reason = error instanceof Error ? error.message : String(error);
		for (const pair of receipts.values()) if (pending.has(pair)) record(pair, {
			messageStatus: "unknown", completed: false, attributionNote: `Could not read the receipt: ${reason.slice(0, 600)}`
		});
	};
	const { waitStatus, elapsedMs } = await observeWait(requested, callerSignal, async (signal, onCleanup) => {
		// A pending observer's cleanup error cannot replace the other receipts already obtained.
		const onReadCleanup = cleanup => onCleanup(() => cleanup().catch(() => {}));
		const observeSession = async (sessionId, receipts) => {
			for (;;) {
				let snapshot;
				try {
					snapshot = await readReceipts(ctx, readProjection, sessionId, signal, onReadCleanup);
				} catch (error) {
					if (!signal.aborted) recordReadError(receipts, error);
					return;
				}
				signal.throwIfAborted();
				if (recordSnapshot(snapshot, receipts) || snapshot.target === undefined) return;
				await delay(25, undefined, { signal });
			}
		};
		const observers = [...targets].map(([sessionId, receipts]) => observeSession(sessionId, receipts));
		await Promise.race([ready.promise, Promise.all(observers)]);
		// Include other receipts already settling in this event-loop iteration.
		await nextImmediate(undefined, { signal });
		if (results.length) {
			// A live target may have finished since its last poll. Never wait for a cold read here.
			for (const [sessionId, receipts] of targets) {
				if (![...receipts.values()].some(pair => pending.has(pair))) continue;
				try {
					const log = liveSessionLog(ctx, sessionId);
					if (log !== undefined) recordSnapshot(receiptSnapshot(ctx, readProjection, sessionId, log), receipts);
				} catch (error) {
					recordReadError(receipts, error);
				}
			}
		}
		return {};
	});
	return { scope: "messages", waitStatus, elapsedMs, results, pending: [...pending] };
}

const receiptProperties = {
	messageId: { type: "string" },
	messageStatus: { type: "string", enum: ["queued", "delivered", "turnCompleted", "discarded", "cancelled", "blocked", "failed", "interrupted", "incomplete", "unknown"] },
	turn: { type: "number" },
	turnEndKind: { type: "string" },
	attributionNote: { type: "string" },
	output: { type: "string" }
};

const waitTargetProperties = {
	sessionId: { type: "string", required: true },
	messageId: { type: "string", required: true },
};
const waitTargetSchema = { type: "object", additionalProperties: false, properties: waitTargetProperties };
const waitStatusSchema = { type: "string", enum: ["completed", "timedOut", "callerCancelled"] };
const groupTaskSchema = {
	type: "object", additionalProperties: false, properties: {
		title: { type: "string", required: true, description: "Short title for the new session." },
		prompt: { type: "string", required: true, description: "Self-contained first task and verification expectations." },
	},
};

function batchReceiptContent(value) {
	return [
		{ type: "text", text: `Message receipts returned: ${value.results.length}. Pending: ${value.pending.length}. waitStatus=${value.waitStatus}.` },
		...value.results.flatMap(receipt => receiptContent(receipt, waitReceiptText(receipt) +
			(receipt.failureReason ? `\nRecorded failure reason: ${receipt.failureReason}` : ""))),
		...(value.pending.length ? [{ type: "text", text: `Pending receipts: ${JSON.stringify(value.pending)}\nPass these as targets to session_wait to continue. Do not resend.` }] : [])
	];
}

function receiptMeta(value) {
	return Object.fromEntries(["sessionId", "messageId", "delivery", "messageStatus", "waitStatus", "turn", "turnEndKind", "attributionNote"].filter(key => value[key] !== undefined).map(key => [key, value[key]]));
}

function delegationSummary(value) {
	if (typeof value !== "string") return undefined;
	const line = value.replace(/[\p{Cc}\u202A-\u202E\u2066-\u2069]/gu, " ").trim().replace(/\s+/gu, " ");
	const points = Array.from(line);
	return points.length > 40 ? points.slice(0, 39).join("") + "…" : line || undefined;
}
const statusLabels = {
	queued: "已排队", delivered: "已向会话发送消息", turnCompleted: "已向会话发送消息",
	discarded: "取消", cancelled: "取消", interrupted: "中断", failed: "目标会话处理失败",
	incomplete: "未完整结束", blocked: "未完整结束", unknown: "暂无法确认",
};
function receiptText(value, includeLink = true, label = statusLabels[value.messageStatus] ?? "暂无法确认") {
	const receipt = `Receipt: sessionId=${value.sessionId}, messageId=${value.messageId}` +
		(value.delivery === undefined ? "" : `, delivery=${value.delivery}`) +
		`, messageStatus=${value.messageStatus ?? "unknown"}`;
	const notice = waitNotice(value);
	return `${label}\n${receipt}` +
		(includeLink ? `\nSession link: ${sessionReference(undefined, value.sessionId)}` : "") +
		(value.attributionNote ? `\n${value.attributionNote}` : "") + (notice ? `\n${notice}` : "");
}

function receiptContent(value, text = receiptText(value)) {
	const content = [{ type: "text", text }];
	if (value.output !== undefined) content.push({ type: "text", text: value.output });
	return content;
}

function waitReceiptText(value) {
	return receiptText(value, true, value.messageStatus === "turnCompleted" ? "会话已处理消息" : undefined);
}

/** A stopped observation says nothing about the target task's final outcome. */
function waitNotice(value) {
	if (value.waitStatus === "callerCancelled") return "Waiting cancelled by the caller; the target task was not cancelled.";
	if (value.waitStatus === "timedOut") return "Wait timed out; the target task was not cancelled. " + (value.messageId === undefined ? "Query this session overview again later." : "Query again with the same sessionId and messageId receipt; do not resend.");
	return undefined;
}

function liveSessionLog(ctx, sessionId) {
	const live = ctx.agents.get(sessionId);
	const own = typeof live?.session?.snapshotEvents === "function" ? live.session.snapshotEvents() : undefined;
	return own === undefined ? undefined : { events: own, inheritedEventCount: live.session.inheritedEventCount ?? 0, session: live.session };
}

/** Read a live snapshot or a cancellable, read-only persistence handle. */
async function readSessionLog(ctx, sessionId, signal, onCleanup = () => {}) {
	signal?.throwIfAborted();
	let log = liveSessionLog(ctx, sessionId);
	if (log === undefined) {
		const persistence = ctx.get("sessionPersistence");
		if (persistence !== undefined) {
			// rc.2 query.readSession has no cancellation argument. Own a read-only
			// persistence handle instead, never a resumed/writable target agent.
			const reader = await persistence.open(sessionId, "read", { signal });
			let closing;
			const close = () => closing ??= Promise.resolve().then(() => reader.close());
			const unregister = onCleanup(close);
			try {
				signal?.throwIfAborted();
				log = { ...await reader.read(undefined, undefined, { signal }), inheritedEventCount: reader.inheritedEventCount ?? 0 };
			} finally {
				try { await close(); } finally { unregister?.(); }
			}
		} else {
			const query = ctx.get("sessionQuery");
			if (query === undefined) throw new Error(`this DSH cannot read session ${JSON.stringify(sessionId)}`);
			// Compatibility with hosts exposing only the query service: the outer
			// observation remains bounded, but that service owns its read lifetime.
			log = await query.readSession(sessionId);
		}
		signal?.throwIfAborted();
	}
	return log;
}

/** Session-only overview, explicitly not a message result. */
async function readFinalAnswer(ctx, sessionId, signal, onCleanup) {
	const { events } = await readSessionLog(ctx, sessionId, signal, onCleanup);
	const texts = (content) => (content ?? []).filter((block) => block.type === "text").map((block) => block.text).join("");
	let answer;
	const accumulated = [];
	for (const event of events) {
		if (event.type !== "assistant/message") continue;
		const text = texts(event.data.message?.content);
		if (text.trim() !== "") answer = text;
		else accumulated.push(text);
	}
	const found = answer ?? (accumulated.length === 0 ? undefined : accumulated.join(""));
	return found === undefined || found.trim() === "" ? undefined : found;
}
/**
* Report what a session is doing right now: working, waiting, or put away. The
* archive set lives on the workspace registry and answers whether the person has
* hidden the session from the sidebar, so it needs no log read of its own.
* @param ctx - services of the calling agent.
* @param sessionId - the session to describe.
* @returns `"running"`, `"archived"`, or `"idle"`.
*/
function sessionState(ctx, sessionId) {
	if (ctx.get("workspaceRegistry")?.archivedSessionIds?.some((id) => String(id) === sessionId) === true) return "archived";
	return ctx.agents.get(sessionId)?.status === "running" ? "running" : "idle";
}
/** Pending resumes are shared by plugin instances using the same agent service. */
const targetResumes = new WeakMap();

function checkSendTarget(sessionId, header, callerAgent) {
	if (sessionId === String(callerAgent.id) || sessionId === String(callerAgent.session?.header.id)) throw new Error("session_send cannot send to its own session: use the current session instead");
	if ((header.delegationDepth ?? 0) > 0) throw new Error(`session_send cannot send to ${JSON.stringify(sessionId)}: that is a subagent session, not a regular one. Use send_message for it.`);
	if (typeof header.cwd !== "string" || header.cwd.trim() === "") throw new Error(`session_send cannot open ${JSON.stringify(sessionId)}: this saved session does not record a working directory, and reopening it needs one. Send to a session that has a directory, or ask the person to open that session once.`);
}

/** Read target metadata without opening a writable session or publishing an agent. */
async function inspectSendTarget(ctx, sessionId, exec) {
	exec.signal?.throwIfAborted();
	if (sessionId === String(exec.agent.id) || sessionId === String(exec.agent.session?.header.id)) throw new Error("session_send cannot send to its own session: use the current session instead");
	const live = ctx.agents.get(sessionId);
	if (live !== void 0) {
		checkSendTarget(sessionId, live.session.header, exec.agent);
		return { agent: live, header: live.session.header };
	}
	const query = ctx.get("sessionQuery");
	if (query === void 0) throw new Error(`session_send cannot open ${JSON.stringify(sessionId)}: this DSH does not offer session lookup`);
	let record;
	try {
		// listSessions owns and releases its read resources; no handle escapes.
		record = (await query.listSessions(exec.signal)).find((entry) => String(entry.header.id) === sessionId);
	} catch (error) {
		throw new Error(`session_send cannot read ${JSON.stringify(sessionId)}: ${error instanceof Error ? error.message : String(error)}`);
	}
	exec.signal?.throwIfAborted();
	if (record === void 0) throw new Error(`session_send cannot find session ${JSON.stringify(sessionId)}: no open or saved session has that id`);
	checkSendTarget(sessionId, record.header, exec.agent);
	return { header: record.header };
}

/** Recheck after approval, then serialize resumes so concurrent sends share one agent. */
async function resolveTargetAgent(ctx, sessionId, exec) {
	const agents = ctx.agents;
	// Cordis creates a fresh traced proxy on each service read. Its exported
	// original symbol gives stable identity; keep using the traced service for
	// method calls so ownership and caller context are still preserved.
	const serviceIdentity = agents[symbols.original] ?? agents;
	let pending = targetResumes.get(serviceIdentity);
	if (pending === void 0) targetResumes.set(serviceIdentity, pending = new Map());
	const previous = pending.get(sessionId);
	const operation = (async () => {
		// A failed/cancelled earlier sender must not invalidate this sender's grant.
		if (previous !== void 0) await previous.catch(() => {});
		const inspected = await inspectSendTarget(ctx, sessionId, exec);
		exec.signal?.throwIfAborted();
		// Another host caller may have published the agent during the metadata read.
		const live = agents.get(sessionId);
		if (live !== void 0) {
			checkSendTarget(sessionId, live.session.header, exec.agent);
			return live;
		}
		const agentPresets = ctx.get("agentPresets");
		const presetId = inspected.header.agentPreset;
		const setup = agentPresets === void 0 || presetId === void 0 ? void 0 : async (agentCtx) => {
			await agentPresets.mount(agentCtx, presetId);
		};
		const resumed = await agents.resume({
			resumeSessionId: sessionId,
			agentOptions: currentSelection(ctx, exec.agent),
			signal: exec.signal,
			...setup === void 0 ? {} : { setup }
		});
		return resumed.agent;
	})();
	pending.set(sessionId, operation);
	const release = () => {
		if (pending.get(sessionId) === operation) pending.delete(sessionId);
	};
	// Keep the queue slot until the actual operation settles, even if this
	// caller stops waiting. Otherwise a later sender could bypass an active resume.
	void operation.then(release, release);
	if (previous !== void 0 && exec.signal !== void 0) {
		const cancelled = Promise.withResolvers();
		const onAbort = () => cancelled.reject(exec.signal.reason);
		try {
			exec.signal.addEventListener("abort", onAbort, { once: true });
			if (exec.signal.aborted) onAbort();
			await Promise.race([previous.catch(() => {}), cancelled.promise]);
		} finally {
			exec.signal.removeEventListener("abort", onAbort);
		}
	}
	return await operation;
}
/**
* Register `session_create` and `session_send`.
* @param ctx - services of the agent this plugin was loaded for.
*/
function apply(ctx, config = Config({})) {
	const readReceiptProjection = createReceiptProjectionReader(ctx);
	const permissions = communicationPermissions(ctx, () => ({
		send: config.defaultSend.get(),
		receive: config.defaultReceive.get(),
	}));
	const goals = sessionGoals(ctx, permissions, requireApproval);
	ctx.inject(["typert", "connection"], scope => {
		scope.plugin(CommunicationRemote, {
			permissions,
			readCreationReceipts: (request, signal) => readCreationReceipts(request, signal,
				id => readSessionLog(scope, id, signal),
				id => readReceipts(scope, readReceiptProjection, id, signal)),
			readLegacyRelaySources: ({ sessionId }, signal) => readLegacyRelaySources(sessionId, signal, scope.get("sessionQuery"),
				id => readSessionLog(scope, id, signal)),
			readMessageSources: createMessageSourcesReader(
				(id, signal) => readSessionLog(scope, id, signal),
				signal => scope.get("sessionQuery")?.listSessions(signal) ?? []),
		});
	});
	ctx.inject(["settings"], scope => {
		scope.effect(() => scope.settings.configure({ auto: false }, ctx.fiber));
	});
	const inSlot = readSlots();
	const sortByActivity = createActivitySorter(ctx, inSlot);
	const listSessions = createSessionDiscovery(ctx, sortByActivity, inSlot, sessionState, permissions);
	async function creationWorkspace(workspacePath, exec, toolName) {
		let workspace;
		let cwd;
		if (workspacePath !== void 0) {
			const requested = workspacePath.trim();
			if (!isAbsolute(requested)) throw new Error(`${toolName} needs a full workspace path, got ${JSON.stringify(workspacePath)}`);
			workspace = await ctx.workspaceRegistry.resolveByPath(requested);
			if (workspace === void 0) {
				throw new Error(`${toolName} cannot use ${JSON.stringify(requested)}: no workspace has that path, and this tool does not create workspaces. Existing workspaces: ${workspaceCatalogue(ctx.workspaceRegistry)}. Use one of those paths, or leave workspacePath out to create the session under Ungrouped.`);
			}
			cwd = workspace.path;
		} else {
			cwd = exec.agent.session.header.cwd;
			if (cwd === void 0) throw new Error(`${toolName} needs a working directory, and this session has none`);
		}
		return { workspace, cwd };
	}

	async function startChild(args, exec, { sourceId, sessionId, prompt, goalSpec, workspace, cwd, tool = "session_create" }) {
		await permissions.check(sourceId, sessionId);
		const agentOptions = currentSelection(ctx, exec.agent);
		const agentPresets = ctx.get("agentPresets");
		const presetId = await resolvePreset(ctx, exec.agent, agentPresets);
		const publication = await permissions.prepareCreation(sourceId, sessionId, exec);
		exec.signal?.throwIfAborted();
		if (goalSpec !== undefined) goals.checkContinuation(goalSpec);
		let handle;
		let attached = false;
		let sent;
		let grantedGoal;
		try {
			handle = await ctx.agents.create({
				signal: exec.signal,
				sessionId,
				agentOptions,
				meta: {
					cwd,
					parentSession: String(exec.agent.session.header.id),
					...presetId === void 0 ? {} : { agentPreset: presetId }
				},
				setup: async (agentCtx) => {
					if (agentPresets !== void 0 && presetId !== void 0) await agentPresets.mount(agentCtx, presetId);
					return publication;
				}
			});
			exec.signal?.throwIfAborted();
			if (workspace !== void 0) {
				await workspace.attachSession(sessionId);
				attached = true;
			}
			exec.signal?.throwIfAborted();
			const title = args.title?.trim() || fallbackSessionTitle(prompt, fallbackTitleWords, fallbackTitleBytes);
			sent = createUserMessage({
				content: [{
					type: "text",
					text: args.prompt
				}],
				source: {
					kind: name,
					form: "relay",
					sourceSessionId: sourceId,
					tool
				}
			});
			await permissions.admit(sourceId, sessionId, exec, async recheck => {
				// Renaming writes to the log. Keep it inside admission so a denial
				// during asynchronous creation cannot leave a title-only child.
				ctx.sessionTitle.rename(handle.agent.session, title);
				exec.signal?.throwIfAborted();
				const start = () => handle.agent.followup(sent);
				if (goalSpec === undefined) start();
				else grantedGoal = await goals.startCreated(exec, handle.agent, goalSpec, recheck, start);
			});
		} catch (error) {
			if (attached) try {
				await workspace.detachSession(sessionId);
			} catch {}
			if (handle !== void 0) try {
				await handle.dispose();
			} catch {}
			throw error;
		}
		// Once delivered, the target owns its lifetime. Ending this observation
		// must not detach its workspace or dispose its handle.
		const waited = args.wait === true ? await observeReceipt(ctx, readReceiptProjection, String(sessionId), sent.id, args.timeoutMs, exec.signal) : undefined;
		// Read the accepted title after host normalization (or a manual rename).
		let currentTitle;
		try {
			// The service returns a title snapshot; the text lives on `.title`.
			currentTitle = ctx.sessionTitle.get(handle.agent.session)?.title;
		} catch {}
		return {
			sessionId: String(sessionId),
			messageId: sent.id,
			...grantedGoal === undefined ? {} : { goal: grantedGoal },
			...waited === undefined ? deliveredReceipt(handle.agent, sent.id) : { waited: true, ...waited },
			grouped: workspace !== void 0,
			cwd,
			...currentTitle === void 0 || currentTitle === "" ? {} : { title: String(currentTitle) },
			...workspace === void 0 ? {} : {
				workspaceId: String(workspace.id),
				workspacePath: workspace.path
			}
		};
	}

	ctx.tools.register(defineTool({
		name: "session_create",
		description: "Start a new session the person can see in the session list. The new session runs its own first turn and keeps going on its own; this call returns as soon as it exists. Pass workspacePath to put it under that workspace, or leave it out to leave it ungrouped. Use this when the work deserves its own session the person can open and continue; use a subagent instead when the work should stay inside the current session. " + citeSessionLink,
		parameters: {
			prompt: {
				type: "string",
				required: true,
				description: "The new session's first task, delivered with plugin provenance. Make it self-contained because the new session cannot see the current session's history."
			},
			goal: createGoalParameter,
			workspacePath: {
				type: "string",
				description: "Full path of a workspace that already exists (for example \"E:\\\\Users\\\\Ryuu\\\\Desktop\"). Leave it out to leave the new session ungrouped. This tool never creates a workspace, so an unknown path fails with the list of existing ones."
			},
			title: {
				type: "string",
				description: "Optional fixed title. If omitted or blank, derive it once from the prompt using the host's public normalization and truncation rules (first 5 whitespace-delimited words, at most 40 UTF-8 bytes). No extra model call; later messages do not automatically rename it. The person can still rename it manually."
			},
			wait: {
				type: "boolean",
				description: "Wait for the first message's recorded turn to end before returning. Defaults to false; bounded by timeoutMs."
			},
			timeoutMs: {
				type: "number",
				description: "Wait budget in milliseconds. Defaults to 60000, at most 300000. Timeout or caller cancellation only ends this wait."
			}
		},
		output: {
			schema: {
				type: "object",
				additionalProperties: false,
				properties: {
					sessionId: {
						type: "string",
						required: true
					},
					grouped: {
						type: "boolean",
						required: true
					},
					cwd: {
						type: "string",
						required: true
					},
					workspaceId: { type: "string" },
					workspacePath: { type: "string" },
					title: { type: "string" },
					goal: goalOutput,
					waited: { type: "boolean" },
					completed: { type: "boolean" },
					waitStatus: { type: "string", enum: ["completed", "timedOut", "callerCancelled"] },
					elapsedMs: { type: "number" },
					...receiptProperties
				}
			},
			// rc.2 persists this projection on tool/result and exposes it as
			// ToolResultNode.meta. The canonical value alone does not survive replay.
			presentationMeta: (_args, value) => ({
				sessionId: value.sessionId,
				...receiptMeta(value),
				...typeof value.title === "string" ? { title: value.title } : {}
			}),
			// Keep the receipt readable for clients without the session card.
			render: (_args, value) => receiptContent(value,
				(value.grouped === true
					? `Created session: ${sessionReference(value.title, value.sessionId)} in workspace ${value.workspacePath}`
					: `Created session: ${sessionReference(value.title, value.sessionId)} (ungrouped)`) + `\n${receiptText(value, false)}` +
					(value.goal ? `\nPersistent goal granted (up to ${value.goal.maxGoalRounds} automatic rounds).` : ""))
		},
		async execute(args, exec) {
			if (exec.agent === void 0) throw new Error("session_create must run inside a session");
			const sourceId = trustedSource(exec);
			const sessionId = brandString(`session-${randomUUID()}`);
			await permissions.check(sourceId, sessionId);
			const prompt = args.prompt.trim();
			if (prompt === "") throw new Error("session_create needs a prompt: it becomes the new session's first user message");
			const goalSpec = args.goal === undefined ? undefined : await goals.prepareCreate(exec, prompt, args.goal);
			const { workspace, cwd } = await creationWorkspace(args.workspacePath, exec, "session_create");
			// Ask before creating anything: a session that appears in the person's
			// list without them knowing about it is the whole risk of this tool.
			const where = workspace === void 0 ? "ungrouped" : `in workspace ${JSON.stringify(workspace.path)}`;
			await permissions.check(sourceId, sessionId);
			const continuation = goalSpec === undefined ? "" : ` with a persistent goal (${roundLimitDescription(goalSpec.rounds)})`;
			const destination = workspace === undefined ? "在未分组中" : `在工作区 ${JSON.stringify(workspace.path)} 中`;
			const chineseGoal = goalSpec === undefined ? "" : `并设置持续目标（${roundLimitDescription(goalSpec.rounds, "zh")}）`;
			await requireApproval(ctx, exec,
				`create a new session ${where}${continuation}, starting with: ${prompt.slice(0, 120)}`,
				`${destination}创建新会话${chineseGoal}，首条消息：${prompt.slice(0, 120)}`);
			return await startChild(args, exec, { sourceId, sessionId, prompt, goalSpec, workspace, cwd });
		}
	}));
	ctx.tools.register(defineTool({
		name: "session_create_group",
		description: "Start independent tasks in a group of 2 to 8 ordinary child sessions visible to the person. Use when the person wants a batch of parallel work with separate conversations. Each child runs its own first turn. Give each a self-contained prompt, since it does not inherit the parent transcript. Returns one receipt or launch error per task in input order. Follow the receipts with session_wait targets to bring back their results, and continue waiting only on pending receipts. Never start already launched children again after a partial failure. " + citeSessionLink,
		parameters: {
			title: { type: "string", description: "Optional short heading for the group in the parent conversation." },
			tasks: { type: "array", items: groupTaskSchema, required: true, description: "2 to 8 independent tasks to start together." },
			workspacePath: { type: "string", description: "Existing absolute workspace path for the group. By default use the parent session's workspace, or its working directory if ungrouped." },
		},
		output: {
			schema: { type: "object", additionalProperties: false, properties: {
				parentSessionId: { type: "string", required: true },
				title: { type: "string" },
				children: { type: "array", required: true, items: { type: "object", additionalProperties: false, properties: {
					index: { type: "number", required: true },
					title: { type: "string", required: true },
					sessionId: { type: "string" },
					messageId: { type: "string" },
					messageStatus: receiptProperties.messageStatus,
					error: { type: "string" },
					cancelled: { type: "boolean" },
				} } },
			} },
			presentationMeta: (_args, value) => value,
			render: (_args, value) => [{
				type: "text",
				text: [
					value.title ? `Child sessions · ${value.title}` : "Child sessions",
					...value.children.map(child => child.sessionId
						? `- Started: ${sessionReference(child.title, child.sessionId)} · messageId=${child.messageId}`
						: `- ${child.title}: ${child.cancelled ? "Launch cancelled" : child.error}`),
					"Use session_wait with the launched sessionId and messageId pairs to read their exact first-turn results.",
				].join("\n"),
			}],
		},
		async execute(args, exec) {
			const header = exec.agent?.session?.header;
			const sourceId = trustedSource(exec);
			if (!sourceId || header.origin === "subagent" || (header.delegationDepth ?? 0) > 0) {
				throw new Error("session_create_group must run in an ordinary parent session");
			}
			if (args.tasks.length < 2 || args.tasks.length > maxWaitTargets) {
				throw new Error(`session_create_group needs 2 to ${maxWaitTargets} tasks`);
			}
			const tasks = args.tasks.map((task, index) => {
				const title = task.title.trim();
				const prompt = task.prompt.trim();
				if (!title || title.length > 120 || !prompt) throw new Error(`Task ${index + 1} needs a title of at most 120 characters and a non-empty prompt`);
				return { ...task, title, index, prompt, sessionId: brandString(`session-${randomUUID()}`) };
			});
			const workspacePath = args.workspacePath ?? ctx.workspaceRegistry.list().find(workspace => workspace.sessionIds?.includes(sourceId))?.path;
			const location = await creationWorkspace(workspacePath, exec, "session_create_group");
			await permissions.check(sourceId, tasks[0].sessionId);
			const work = tasks.map(task => `• ${JSON.stringify(task.title)} · ${JSON.stringify(task.prompt.slice(0, 120))}`).join("\n");
			await requireApproval(ctx, exec,
				`start all ${tasks.length} child sessions in ${JSON.stringify(location.cwd)}\n${work}`,
				`在 ${JSON.stringify(location.cwd)} 启动全部 ${tasks.length} 个子会话\n${work}`);
			const children = [];
			for (const task of tasks) {
				const item = { index: task.index, title: task.title };
				if (exec.signal?.aborted) {
					children.push({ ...item, cancelled: true });
					continue;
				}
				try {
					// Starting a child returns after delivery; its turn runs independently.
					// Keep workspace membership changes sequential within this batch.
					const started = await startChild({ title: task.title, prompt: args.tasks[task.index].prompt }, exec,
						{ sourceId, sessionId: task.sessionId, prompt: task.prompt, ...location, tool: "session_create_group" });
					children.push({ ...item, title: started.title ?? item.title, sessionId: started.sessionId,
						messageId: started.messageId, messageStatus: started.messageStatus });
				} catch (error) {
					children.push(exec.signal?.aborted ? { ...item, cancelled: true } :
						{ ...item, error: error instanceof Error ? error.message : String(error) });
				}
			}
			const title = delegationSummary(args.title);
			return { parentSessionId: sourceId, children, ...title ? { title } : {} };
		}
	}));
	ctx.tools.register(goals.tool);
	ctx.tools.register(defineTool({
		name: "session_send",
		description: "Send a message to another ordinary session. By default, steer a working target before its next step. Set delivery to queue to start a separate turn after the current one. An idle target starts a turn with either mode. Steering leaves any running tool call in progress. " + citeSessionLink,
		parameters: {
			sessionId: {
				type: "string",
				required: true,
				description: "Target Session id, for example \"session-2330bd36-fe62-4621-8d42-c7e04566f447\"."
			},
			message: {
				type: "string",
				required: true,
				description: "Message text. Make it self-contained because the target cannot see the current session's history unless the person linked the two sessions."
			},
			delivery: {
				type: "string",
				enum: ["queue", "steer"],
				description: "steer (default) offers the message at the next step and can join the active turn. queue waits for the current turn to finish. Both modes wake an idle target."
			},
			wait: {
				type: "boolean",
				description: "Observe the turn that claims this message. With steering, the turn may have started earlier and its output belongs to the whole turn. Defaults to false. Waiting is bounded by timeoutMs."
			},
			summary: {
				type: "string",
				description: "When wait is true, give this delegation a short heading in the user's language, based on what the user wants done. Do not include the destination, status, or message body. The UI shows the destination separately. Keep it under 40 characters. Ignored for send-only calls."
			},
			timeoutMs: {
				type: "number",
				description: "How long to observe this receipt when wait is true, in milliseconds. Defaults to 60000, at most 300000. Timeout never proves success or failure and never resends or cancels the target."
			}
		},
		output: {
			schema: {
				type: "object",
				additionalProperties: false,
				properties: {
					sessionId: {
						type: "string",
						required: true
					},
					cwd: {
						type: "string",
						required: true
					},
					delivery: { type: "string", enum: ["queue", "steer"], required: true },
					waited: { type: "boolean" },
					completed: { type: "boolean" },
					waitStatus: { type: "string", enum: ["completed", "timedOut", "callerCancelled"] },
					elapsedMs: { type: "number" },
					...receiptProperties
				}
			},
			presentationMeta: (args, value) => {
				const receipt = receiptMeta(value);
				if (!value.waited) return receipt;
				const summary = delegationSummary(args.summary);
				return { ...receipt, waited: true, ...(summary && { summary }) };
			},
			render: (_args, value) => receiptContent(value)
		},
		async execute(args, exec) {
			if (exec.agent === void 0) throw new Error("session_send must run inside a session");
			const sourceId = trustedSource(exec);
			const requested = args.sessionId.trim();
			if (requested === "") throw new Error("session_send needs a session id");
			const preview = args.message.trim();
			if (preview === "") throw new Error("session_send needs a message");
			const delivery = args.delivery ?? "steer";
			const action = delivery === "steer"
				? `interject into session ${JSON.stringify(requested)} (before its next step)`
				: `send a message into session ${JSON.stringify(requested)}`;
			await permissions.check(sourceId, requested);
			await inspectSendTarget(ctx, requested, exec);
			await permissions.check(sourceId, requested);
			const targetLabel = JSON.stringify(requested);
			const chineseAction = delivery === "steer" ? `在会话 ${targetLabel} 的下一步前插入消息` : `向会话 ${targetLabel} 发送消息`;
			await requireApproval(ctx, exec, `${action}: ${preview.slice(0, 120)}`, `${chineseAction}：${preview.slice(0, 120)}`);
			await permissions.check(sourceId, requested);
			const target = await resolveTargetAgent(ctx, requested, exec);
			exec.signal?.throwIfAborted();
			const targetId = String(target.id);
			if (targetId !== requested) throw new Error("session_send resolved a different target; no message was sent");
			checkSendTarget(targetId, target.session.header, exec.agent);
			const sent = createUserMessage({
				content: [{
					type: "text",
					text: args.message
				}],
				source: {
					kind: name,
					form: "relay",
					sourceSessionId: sourceId,
					tool: "session_send"
				}
			});
			await permissions.admit(sourceId, targetId, exec, () => {
				if (delivery === "steer") target.steer(sent);
				else target.followup(sent);
			});
			if (args.wait !== true) return {
				sessionId: targetId,
				messageId: sent.id,
				delivery,
				...deliveredReceipt(target, sent.id),
				cwd: String(target.session.header.cwd ?? "")
			};
			const result = await observeReceipt(ctx, readReceiptProjection, targetId, sent.id, args.timeoutMs, exec.signal);
			return {
				sessionId: targetId,
				messageId: sent.id,
				delivery,
				cwd: String(target.session.header.cwd ?? ""),
				waited: true,
				...result
			};
		}
	}));
	ctx.tools.register(defineTool({
		name: "list_sessions",
		description: "List the sessions the person can see, most recent session activity first, with each id and current state (working, waiting, or put away). New input, model output/attempts, execution starts and non-recovery turn endings count. Bare step/tool completion, title-only changes and recovery do not advance activity. Sessions without activity use creation time; ties keep the host's order. Use it before session_send when the target is described by name rather than by id. Each row includes a fresh caller-to-target communication-switch snapshot, not approval or a delivery guarantee; never cache it as permission to send. " + citeSessionLink,
		parameters: {
			titleQuery: { type: "string", description: "Literal title substring, NFC/whitespace normalized and case-insensitive; at most 1024 UTF-8 bytes. Applied before limit. A failed title read fails the complete query." },
			workspaceId: { type: "string", description: "Existing workspace ID (at most 256 UTF-8 bytes); mutually exclusive with workspacePath. Uses actual workspace membership." },
			workspacePath: { type: "string", description: "Absolute path of an existing registered workspace (at most 4096 UTF-8 bytes); mutually exclusive with workspaceId." },
			cursor: { type: "string", description: "Opaque nextCursor from this caller's previous page. Omit filters to inherit them; explicit filters must match. Expires after 5 minutes; no cursor starts a fresh query." },
			limit: {
				type: "number",
				description: "How many sessions to list, most recently active first. Defaults to 20, capped at 100. May change between pages."
			}
		},
		output: {
			schema: {
				type: "object",
				additionalProperties: false,
				properties: {
					sessions: {
						type: "array",
						required: true,
						items: {
							type: "object",
							additionalProperties: false,
							properties: {
								sessionId: {
									type: "string",
									required: true
								},
								title: { type: "string" },
								cwd: { type: "string" },
								state: {
									type: "string",
									required: true,
									enum: ["running", "idle", "archived"],
									description: "What the session is doing right now: running (working on a turn), idle (open or saved, not working), archived (put away from the sidebar)."
								},
								current: { type: "boolean" },
								subagent: { type: "boolean" },
                                communication: { ...communicationStatusSchema, required: true }
							}
						}
					},
					matchedTotal: { type: "number", required: true, description: "Ordinary sessions matching the initial successful scan, before limit; frozen across pages." },
					nextCursor: { type: "string" },
					resultSetCreatedAt: { type: "number", description: "Result set creation time in Unix milliseconds; not an atomic database snapshot." },
					resultSetExpiresAt: { type: "number", description: "Fixed expiration time in Unix milliseconds." },
					paginationUnavailable: { type: "string" },
					workspaceId: { type: "string" },
					workspacePath: { type: "string" },
					total: {
						type: "number",
						required: true
					}
				}
			},
			presentationMeta: (_args, value) => ({ count: value.sessions.length }),
			render: (_args, value) => [{
				type: "text",
				text: value.sessions.length === 0
					? "No matching sessions."
					: [
						value.sessions.map((entry) => [
							sessionReference(entry.title, entry.sessionId, entry.state !== "archived" && entry.current !== true && entry.subagent !== true),
							entry.current === true ? "(this session)" : undefined,
							entry.subagent === true ? "(subagent)" : undefined,
							entry.state === "running" ? "(working now)" : undefined,
							entry.state === "archived" ? "(put away)" : undefined,
							entry.cwd,
                                communicationStatusText(entry.communication)
						].filter((part) => part !== undefined).join("  ·  ")).join("\n"),
						"通信状态仅为当前开关快照，不替代审批或其他发送限制；发送时仍重检。",
						value.sessions.some((entry) => entry.state === "archived") ? "Sessions marked (put away) are archived: they are hidden from the sidebar but still listed here." : undefined,
						value.nextCursor ? `More matching sessions: use nextCursor ${value.nextCursor} before ${new Date(value.resultSetExpiresAt).toISOString()}.` : undefined,
						value.paginationUnavailable
					].filter((part) => part !== undefined).join("\n")
			}]
		},
		execute: listSessions
	}));
	ctx.tools.register(defineTool({
		name: "session_wait",
	description: "Wait for the recorded handling turn of a message from session_send, session_create, or session_create_group. Use sessionId and messageId for one receipt. To wait for whichever result is ready first, pass targets and continue with the returned pending receipts if needed. A lone sessionId returns an overview. Read-only: never resumes, resends, changes, or interrupts a target. " + citeSessionLink,
		parameters: {
			sessionId: {
				type: "string",
				description: "Target Session id for a single receipt or overview. Omit when passing targets."
			},
			messageId: {
				type: "string",
				description: "The exact messageId returned with sessionId by session_send, session_create, or session_create_group, including after timeout."
			},
			targets: {
				type: "array", items: waitTargetSchema,
				description: `1 to ${maxWaitTargets} unique {sessionId, messageId} receipts. Return once any has a result or cannot be verified, including other ready results. Use pending as targets to continue. Omit the top-level sessionId and messageId.`
			},
			timeoutMs: {
				type: "number",
				description: "How long to wait, in milliseconds. Defaults to 60000, at most 300000. A timeout reports that the session is still working rather than failing."
			}
		},
		output: {
			schema: { oneOf: [{
				type: "object",
				additionalProperties: false,
				properties: {
					sessionId: {
						type: "string",
						required: true
					},
					running: {
						type: "boolean",
						required: true
					},
					completed: {
						type: "boolean",
						required: true
					},
					waitStatus: waitStatusSchema,
					elapsedMs: { type: "number" },
					scope: { type: "string", enum: ["message", "sessionOverview"] },
					...receiptProperties
				}
			}, {
				type: "object", additionalProperties: false,
				properties: {
					scope: { type: "string", const: "messages", required: true },
					waitStatus: { ...waitStatusSchema, required: true }, elapsedMs: { type: "number", required: true },
					results: { type: "array", required: true, items: {
						type: "object", additionalProperties: false, properties: {
							...receiptProperties, ...waitTargetProperties, completed: { type: "boolean", required: true },
							failureReason: { type: "string" },
						},
					} },
					pending: { type: "array", required: true, items: waitTargetSchema },
				},
			}] },
			presentationMeta: (_args, value) => value.scope === "messages" ? {
				scope: value.scope, waitStatus: value.waitStatus, pending: value.pending,
				results: value.results.map(({ output, ...result }) => result),
			} : { ...receiptMeta(value), scope: value.scope },
			render: (_args, value) => value.scope === "messages" ? batchReceiptContent(value) : value.scope === "message" ? receiptContent(value, waitReceiptText(value)) : [{
				type: "text",
				text: `Session overview for ${sessionReference(undefined, value.sessionId)} (not a message result): ` +
					(waitNotice(value) ?? (value.running ? "running" : "idle")) +
					(value.output === undefined ? "" : `\nLatest session answer, not attributed to any receipt:\n${value.output}`)
			}]
		},
		async execute(args, exec) {
			if (args.targets !== undefined) return observeReceiptBatch(ctx, readReceiptProjection, waitTargets(args, exec), args.timeoutMs, exec.signal);
			const requested = args.sessionId?.trim();
			if (!requested) throw new Error("session_wait needs a session id or targets");
			if (exec.agent !== void 0 && requested === String(exec.agent.id)) throw new Error("session_wait cannot wait on its own session: that would wait for the answer it is writing");
			const target = ctx.agents.get(requested);
			if (args.messageId !== undefined) {
				const messageId = args.messageId.trim();
				if (messageId === "") throw new Error("session_wait needs a non-empty messageId, or omit it for a session overview");
				const result = await observeReceipt(ctx, readReceiptProjection, requested, messageId, args.timeoutMs, exec.signal);
				return {
					sessionId: requested, messageId, scope: "message", running: ctx.agents.get(requested)?.status === "running",
					...result
				};
			}

			const result = await observeWait(args.timeoutMs, exec.signal, async (signal, onCleanup) => {
				if (target === undefined) {
					const query = ctx.get("sessionQuery");
					if (query === undefined) throw new Error(`session_wait cannot check ${JSON.stringify(requested)}: this DSH does not offer session lookup`);
					const known = (await query.listSessions(signal)).some(entry => String(entry.header.id) === requested);
					signal.throwIfAborted();
					if (!known) throw new Error(`session_wait cannot find session ${JSON.stringify(requested)}: no open or saved session has that id`);
				} else await target.whenIdle();
				signal.throwIfAborted();
				const answer = await readFinalAnswer(ctx, requested, signal, onCleanup);
				return answer === undefined ? {} : { output: answer };
			});
			return {
				sessionId: requested,
				scope: "sessionOverview",
				running: target?.status === "running",
				...result
			};
		}
	}));
}
export { Config, apply, inject, name };
