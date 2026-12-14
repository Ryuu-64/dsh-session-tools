import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as slotsModule from '@deepseek-ai/dsh-client-ui-slots';
import { bundles } from './client-rc2.mjs';

const SlotCore = slotsModule.SlotCore ?? bundles().load('@deepseek-ai/dsh-client-ui-slots/client').SlotCore;

/** Real bundle registration, SlotCore and React with a scripted catalog and row primitive. */
export async function sessionCard(t, { path = new URL('../../lib/client.js', import.meta.url), open } = {}) {
  let client;
  const errors = [];
  const opened = [];
  vm.runInNewContext(await readFile(path, 'utf8'), {
    console: { error: (...args) => errors.push(args) },
    window: { __ModuleLoader__: { load(definition) {
      assert.equal(definition.id, '@ryuu-64/dsh-session-tools');
      client = definition.factory(name => {
        if (name === 'react') return React;
        if (name === '@deepseek-ai/dsh-client-ui-primitives') return {
          DisclosureRow: ({ title, collapsedContent, open: expanded, children }) =>
            React.createElement('div', null, title, collapsedContent, expanded && children),
          IconCodeOutlineRegular: () => null,
          IconNewChatOutlineRegular: () => null,
          IconInspectOutlineRegular: () => React.createElement('svg'),
          Button: ({ children, size, variant, ...props }) => React.createElement('button', props, children),
        };
        assert.fail(`unexpected browser dependency: ${name}`);
      });
    } } },
  });
  const slots = new SlotCore();
  t.after(slots.register({ name: 'root', children: { 'tool.call.toolview': { kind: 'keyed', scope: 'session' } } }, () => null));
  client.apply({
    inject: () => undefined,
    slots: {
      inject(name, register) {
        if (!slots.spec(name)) return;
        const result = register();
        if (typeof result === 'function') t.after(result);
        else for (const dispose of result) t.after(dispose);
      },
      register: (options, component) => slots.register(options, component),
    },
    sessions: { open: open ?? (id => opened.push(id)) },
  });
  const entry = slots.entriesOfSlot('tool.call.toolview').find(row => row.options.key === 'session_create');
  const group = slots.entriesOfSlot('tool.call.toolview').find(row => row.options.key === 'session_create_group');
  assert.ok(entry);
  return {
    opened, errors,
    render(block, extra = {}) {
      const tree = entry.component({ block, useDisclosure: () => ({ expanded: true }), ...extra });
      const row = tree.type({ ...tree.props, useTarget: () => ({}) });
      const button = row.props.summary?.type === 'button' ? row.props.summary : undefined;
      return { button, html: renderToStaticMarkup(row) };
    },
    renderGroup(block, extra = {}) {
      const tree = group.component({ block, ...extra });
      return renderToStaticMarkup(React.createElement(tree.type, { ...tree.props, useTarget: () => ({}) }));
    },
  };
}

/**
 * Both supported rootResult contracts: event.data.meta belongs on the ToolResultNode,
 * never on its tool-result content block. This is a shape adapter, not the
 * official conversation projector or a full browser replay.
 * 0.2: https://github.com/deepseek-ai/deepseek-harness/blob/639ed015397290b3745d163aafe02ffee4aa3f84/packages/client/ui-chat/src/client/conversation-nodes/tool.ts
 * https://github.com/deepseek-ai/deepseek-harness/blob/fb2c4b9e698e30edb738bca4cf0618587db7d203/packages/client/ui-chat/src/client/conversation-nodes/tool.ts
 */
export function resultNode(event) {
  const result = toolResult(event);
  return {
    kind: 'tool-result', seq: event.seq, time: event.time,
    callId: String(event.data.message.source.callId), call: null, callTime: null,
    content: result.content, isError: result.isError === true,
    meta: event.data.meta, subCalls: [],
  };
}

/** The public tool-result representation moved from a content block to a role in 0.2. */
export function toolResult(event) {
  const message = event.data.message;
  return message.role === 'tool' ? message : message.content[0];
}
