import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Exercise the private tree functions in the shipped CJS factory without
// exposing extra Cordis plugin exports or requiring a DOM in node:test.
const code = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8');
let sidebar;
vm.runInNewContext(code.replace('return module.exports;', 'return { sidebarParents, childIndex, descendants, foldSummary };'), {
  window: { __ModuleLoader__: { load({ factory }) { sidebar = factory(() => ({})); } } },
});

function fixture() {
  const byId = {
    root: {}, middle: { parentId: 'root' }, grand: { parentId: 'middle' },
    child: { parentId: 'root' }, cross: { parentId: 'root' }, pinned: { parentId: 'root' },
    agent: { parentId: 'root', origin: 'subagent' }, loose: { parentId: 'root' },
  };
  const catalog = { byId, ids: Object.keys(byId) };
  const workspace = { archivedSessionIds: [], pinnedSessionIds: ['pinned'],
    items: [{ workspaceId: 'other', sessionIds: ['cross'] }] };
  const detached = new Set(['loose']);
  const parents = () => sidebar.sidebarParents(catalog, workspace, detached);
  const tree = () => Array.from(sidebar.descendants('root', sidebar.childIndex(parents(), detached)));
  return { workspace, catalog, parents, tree, detached };
}

test('bulk actions use the nested tree, excluding pinned, detached, foreign and agent rows', () => {
  const { workspace, tree, detached } = fixture();
  assert.deepEqual(tree(), ['middle', 'child', 'grand']);
  workspace.pinnedSessionIds.push('root');
  assert.deepEqual(tree(), ['middle', 'child', 'grand']);
  detached.add('middle');
  assert.deepEqual(tree(), ['child']);
  detached.delete('middle');
  assert.deepEqual(tree(), ['middle', 'child', 'grand']);
});

test('archiving an intermediate node skips only eligible ancestors and leaves provenance intact', () => {
  const { workspace, parents, catalog, detached } = fixture();
  workspace.archivedSessionIds.push('middle');
  assert.equal(parents().get('grand'), 'root');
  assert.equal(catalog.byId.grand.parentId, 'middle');
  detached.add('middle');
  assert.equal(parents().get('grand'), undefined);
  detached.clear();
  workspace.archivedSessionIds.pop();
  assert.equal(parents().get('grand'), 'middle');
  catalog.byId.root.parentId = 'middle';
  workspace.archivedSessionIds.push('root', 'middle');
  assert.equal(parents().get('grand'), undefined);
});

test('folded summary counts each descendant once and highlights pending input first', () => {
  const { catalog } = fixture();
  catalog.byId.child.running = true;
  const statuses = new Map([
    ['middle', { running: true, pendingInteraction: { kind: 'approval' } }],
    ['grand', { completionFailed: true, completionUnread: true }],
    ['loose', { completionUnread: true }],
  ]);
  const counts = sidebar.foldSummary(['middle', 'grand', 'child', 'loose'], catalog, statuses);
  assert.equal(counts[0][0], 'pending');
  assert.deepEqual(Object.fromEntries(counts), { pending: 1, failed: 1, running: 1, unread: 1, total: 4 });
  // Reading a failed turn clears both native completion flags.
  statuses.delete('grand');
  const read = sidebar.foldSummary(['grand'], catalog, statuses, new Set(['grand']));
  assert.equal(read[0][0], 'failed');
  const cycle = new Map([['a', ['b']], ['b', ['a', 'b']]]);
  assert.deepEqual(Array.from(sidebar.descendants('a', cycle)), ['b']);
});
