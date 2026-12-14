/** Published browser bundles, real Cordis, SlotRegistry, ClientSessions and UIWorkspace.
 * Only the Remote/connection, unused shell controls and unrendered primitives are scripted boundaries.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import vm from 'node:vm';
import * as cordis from '@deepseek-ai/cordis';
import * as store from '@deepseek-ai/dsh-client-store';
import * as slots from '@deepseek-ai/dsh-client-ui-slots';
import * as React from 'react';
import * as ReactDOM from 'react-dom';
import * as ReactDOMClient from 'react-dom/client';
import * as jsx from 'react/jsx-runtime';

const require = createRequire(import.meta.url);
function resolveBrowserBundle(name) {
  const pkg = name.replace(/\/client$/, '');
  const manifest = require(`${pkg}/package.json`);
  const browser = manifest.exports['./client']?.browser;
  return typeof browser === 'string' ? resolve(dirname(require.resolve(`${pkg}/package.json`)), browser)
    : require.resolve(`${pkg}/client`);
}
export function bundles(document) {
  const storage = new Map();
  const unrendered = () => null;
  const modules = new Map(Object.entries({
    '@deepseek-ai/cordis': cordis, '@deepseek-ai/dsh-client-store': store,
    '@deepseek-ai/dsh-client-ui-slots': slots,
    '@deepseek-ai/dsh-client-ui-primitives': { DisclosureRow: unrendered, IconSendOutlineRegular: unrendered, IconClockOutlineRegular: unrendered },
    react: React, 'react-dom': ReactDOM, 'react-dom/client': ReactDOMClient, 'react/jsx-runtime': jsx,
  }));
  modules.set('@deepseek-ai/dsh-client-ui-primitives/client', modules.get('@deepseek-ai/dsh-client-ui-primitives'));
  const globals = { console, Error, AbortController, AbortSignal, setTimeout, clearTimeout, queueMicrotask,
    TextEncoder, TextDecoder, crypto: globalThis.crypto, structuredClone,
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) },
  };
  const load = (name, path) => {
    if (modules.has(name)) return modules.get(name);
    let result;
    vm.runInNewContext(readFileSync(path ?? resolveBrowserBundle(name), 'utf8'), {
      ...globals, document: name === '@ryuu-64/dsh-session-tools' ? document : undefined,
      window: { __ModuleLoader__: { load(definition) { result = definition.factory(dependency => load(dependency)); } } },
    });
    modules.set(name, result);
    return result;
  };
  return { load, storage };
}

const stop = signal => new Promise(resolve => {
  if (signal.aborted) resolve();
  else signal.addEventListener('abort', resolve, { once: true });
});

export async function clientRc2(t, { ids, delayed = new Map(), rejected = new Set(), pluginPath, document } = {}) {
  const b = bundles(document);
  const ctx = new cordis.Context();
  t.after(() => ctx.fiber.dispose());
  const gateway = b.load('@deepseek-ai/dsh-api-gateway/client');
  const connection = { generation: store.createSnapshotStore({ id: 1 }) };
  const opened = [], closed = [], cancelled = [];
  const session = {
    list: async () => ({ ok: true, value: { items: ids.map(sessionId => ({ sessionId, updatedAt: 1, running: false, blank: false, agentAvailable: true })) } }),
    async *control(signal) { yield { type: 'baseline', value: { projections: {} } }; await stop(signal); },
    async *follow(request, signal) {
      const id = request.address.sessionId;
      opened.push(id);
      try {
        if (delayed.has(id)) await Promise.race([delayed.get(id).promise, stop(signal)]);
        if (signal.aborted) return;
        if (rejected.has(id)) throw new Error('Synthetic missing history');
        yield { type: 'snapshot', header: { version: 4, id, createdAt: 0, isSeeded: false }, cursor: -1,
          records: [], hasMore: false, projections: { asOfSeq: -1, values: {} }, assistantStream: { revision: 0 } };
        await stop(signal);
      } finally { closed.push(id); }
    },
    cancel: async () => { cancelled.push(true); return { ok: true, value: { accepted: true } }; },
  };
  const remote = { session, commands: {}, subagents: {}, directoryPicker: {},
    $mount: async () => async () => {}, $on: () => () => {}, $stream: options => new gateway.RemoteStream(connection, options),
  };
  for (const [key, value] of Object.entries({ connection, remote, fileUpload: {},
    'remote.commands': remote.commands, 'remote.session': session, 'remote.subagents': remote.subagents,
    'remote.directoryPicker': remote.directoryPicker, typert: { contexts: { registerClient: () => () => {} } },
  })) ctx.provide(key, value);
  const controller = ctx.plugin(b.load('@deepseek-ai/dsh-api-session-controller'));
  await controller.await();
  await ctx.sessions.refresh();
  const renderer = b.load('@deepseek-ai/dsh-client-ui-renderer');
  await ctx.plugin(renderer.SlotRegistry).await();
  ctx.slots.register({ name: 'root', children: { 'tool.call.toolview': { kind: 'keyed', scope: 'session' } } }, () => null);
  const panel = store.createSnapshotStore({ selectedPanel: 'settings' });
  const layout = new (b.load('@deepseek-ai/dsh-client-ui-layout').LayoutController)({ selectPanel: value => panel.set({ selectedPanel: value }) }, () => true, panel);
  t.after(() => layout.dispose());
  ctx.provide('layout', layout);
  ctx.provide('workspaces', { list: store.createSnapshotStore({ items: [], archivedSessionIds: [], pinnedSessionIds: [], phase: 'ready', state: 'idle', error: null }) });
  const dictionaries = new Map();
  let language = 'zh';
  ctx.provide('locale', {
    register(namespace, copy) { dictionaries.set(namespace, copy); return () => dictionaries.delete(namespace); },
    bind: namespace => (key, params = {}) => (dictionaries.get(namespace)?.[language]?.[key] ?? key)
      .replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(params, name) ? String(params[name]) : match),
  });
  ctx.provide('shortcuts', { catalog: store.createSnapshotStore([]), register: () => () => {} });
  ctx.provide('contextMenus', { active: store.createSnapshotStore(null), register: () => () => {} });
  ctx.provide('remoteAccess', { source: () => store.createSnapshotStore(false) });
  const sessionStatus = { ...store.createSnapshotStore(new Map()), readingReady: store.createSnapshotStore(false) };
  ctx.provide('uiSession', { sessionStatus });
  ctx.provide('uiSession.sessionStatus', sessionStatus);
  const plugin = ctx.plugin(b.load('@ryuu-64/dsh-session-tools', pluginPath ?? new URL('../../lib/client.js', import.meta.url)));
  await plugin.await();
  const mountWorkspace = async () => {
    const fiber = ctx.plugin(b.load('@deepseek-ai/dsh-client-ui-workspace'), {
      recentViewLimit: store.createSnapshotStore(0),
    });
    await fiber.await();
    return fiber;
  };
  const entry = () => ctx.slots.entriesOfSlot('tool.call.toolview').find(item => item.options.key === 'session_create');
  const click = id => {
    const row = entry();
    const tree = row.component({ block: { kind: 'tool-result', isError: false, meta: { sessionId: id }, content: [] } });
    tree.type({ ...tree.props, useTarget: () => ({}) }).props.summary.props.onClick();
  };
  return { ctx, plugin, controller, mountWorkspace, entry, click, opened, closed, cancelled, layout, panel,
    setLanguage(next) { language = next; } };
}
