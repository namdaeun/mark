const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createStore } = require('./store.cjs');
async function setup(t) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'mark-test-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  return path.join(dir, 'marks.json');
}
test('notes persist across store instances and concurrent writes do not lose records', async t => {
  const file = await setup(t);
  const store = createStore(file);
  assert.deepEqual(await store.list(), []);
  await Promise.all(
    Array.from({ length: 10 }, (_, i) =>
      store.create({ title: `Rule ${i}`, content: 'A product decision', source: 'src/auth.ts' }),
    ),
  );
  const saved = await createStore(file).list();
  assert.equal(saved.length, 10);
  assert.equal(new Set(saved.map(m => m.id)).size, 10);
});
test('invalid notes are rejected without modifying existing notes', async t => {
  const store = createStore(await setup(t));
  await store.create({ title: 'Valid', content: 'Rule', source: '' });
  assert.throws(() => store.create({ title: ' ', content: 'Rule', source: '' }));
  assert.throws(() => store.create({ title: 'x', content: 'x'.repeat(20001), source: '' }));
  assert.equal((await store.list()).length, 1);
});
test('corrupt storage is preserved rather than silently reset', async t => {
  const file = await setup(t);
  await fs.writeFile(file, 'broken data');
  const store = createStore(file);
  await assert.rejects(store.list());
  await assert.rejects(store.create({ title: 'x', content: 'y', source: '' }));
  assert.equal(await fs.readFile(file, 'utf8'), 'broken data');
});

test('legacy notes load as roots and links persist across restarts', async t => {
  const file = await setup(t);
  const legacy = {
    id: 'legacy',
    title: 'Original',
    content: 'Decision',
    source: 'old.ts',
    createdAt: '2020-01-01T00:00:00.000Z',
  };
  await fs.writeFile(file, JSON.stringify([legacy]));
  const store = createStore(file);
  assert.deepEqual(await store.list(), [{ ...legacy, parentId: null }]);
  const child = await store.create({
    title: 'Child',
    content: 'Reason',
    source: '',
    parentId: legacy.id,
  });
  const restored = await createStore(file).list();
  assert.equal(restored.find(item => item.id === child.id).parentId, legacy.id);
  assert.equal(restored.find(item => item.id === legacy.id).createdAt, legacy.createdAt);
});

test('edits preserve identity, creation time and unrelated fields, and can unlink', async t => {
  const file = await setup(t);
  const store = createStore(file);
  const parent = await store.create({ title: 'Parent', content: 'Context', source: '' });
  const original = await store.create({
    title: 'Child',
    content: 'Original body',
    source: 'src/a.ts',
    parentId: parent.id,
  });
  const edited = await store.update(original.id, {
    title: ' Revised ',
    id: 'replacement',
    createdAt: 'replacement',
  });
  assert.equal(edited.id, original.id);
  assert.equal(edited.createdAt, original.createdAt);
  assert.equal(edited.title, 'Revised');
  assert.equal(edited.content, original.content);
  assert.equal(edited.source, original.source);
  assert.equal(edited.parentId, parent.id);
  assert.ok(Number.isFinite(Date.parse(edited.updatedAt)));
  await store.update(original.id, { parentId: null, content: 'Revised body', source: '' });
  const saved = (await createStore(file).list()).find(item => item.id === original.id);
  assert.equal(saved.parentId, null);
  assert.equal(saved.content, 'Revised body');
  assert.equal(saved.source, '');
});

test('missing IDs, invalid types, dangling parents and cycles leave stored notes intact', async t => {
  const file = await setup(t);
  const store = createStore(file);
  const root = await store.create({ title: 'Root', content: 'Context', source: '' });
  const child = await store.create({
    title: 'Child',
    content: 'Context',
    source: '',
    parentId: root.id,
  });
  const grandchild = await store.create({
    title: 'Grandchild',
    content: 'Context',
    source: '',
    parentId: child.id,
  });
  const before = await fs.readFile(file, 'utf8');
  await assert.rejects(store.update('missing', { title: 'Unknown' }));
  await assert.rejects(store.update(root.id, { parentId: root.id }));
  await assert.rejects(store.update(root.id, { parentId: grandchild.id }));
  await assert.rejects(store.update(root.id, { parentId: 'missing' }));
  await assert.rejects(
    store.create({ title: 'Dangling', content: 'Context', source: '', parentId: 'missing' }),
  );
  for (const id of [null, undefined, 1, '']) assert.throws(() => store.update(id, { title: 'x' }));
  for (const input of [
    null,
    [],
    { title: 5 },
    { content: ' ' },
    { source: null },
    { parentId: 3 },
    { parentId: '' },
    { parentId: undefined },
  ])
    assert.throws(() => store.update(root.id, input));
  assert.equal(await fs.readFile(file, 'utf8'), before);
  await store.update(root.id, { title: 'Queue recovered' });
  assert.equal((await store.list()).find(item => item.id === root.id).title, 'Queue recovered');
});

test('mixed concurrent edits and creates retain every change and prevent race-created cycles', async t => {
  const file = await setup(t);
  const store = createStore(file);
  const first = await store.create({ title: 'First', content: 'Original', source: '' });
  const second = await store.create({ title: 'Second', content: 'Original', source: '' });
  await Promise.all([
    store.update(first.id, { title: 'Edited title' }),
    store.update(first.id, { content: 'Edited body' }),
    ...Array.from({ length: 10 }, (_, i) =>
      store.create({ title: `Child ${i}`, content: 'Context', source: '', parentId: first.id }),
    ),
  ]);
  const saved = await createStore(file).list();
  assert.equal(saved.length, 12);
  assert.equal(saved.find(item => item.id === first.id).title, 'Edited title');
  assert.equal(saved.find(item => item.id === first.id).content, 'Edited body');
  const results = await Promise.allSettled([
    store.update(first.id, { parentId: second.id }),
    store.update(second.id, { parentId: first.id }),
  ]);
  assert.deepEqual(
    results.map(result => result.status),
    ['fulfilled', 'rejected'],
  );
  assert.equal((await store.list()).find(item => item.id === second.id).parentId, null);
});

test('updates preserve corrupt files including invalid stored links', async t => {
  const file = await setup(t);
  for (const contents of [
    'broken data',
    JSON.stringify([
      { id: 'a', title: 'A', content: 'B', source: '', createdAt: 'today', parentId: 'missing' },
    ]),
  ]) {
    await fs.writeFile(file, contents);
    const store = createStore(file);
    await assert.rejects(store.update('a', { title: 'Edit' }));
    await assert.rejects(store.create({ title: 'New', content: 'Context', source: '' }));
    assert.equal(await fs.readFile(file, 'utf8'), contents);
  }
});

test('content whitespace survives creating, editing and reopening while blank content is rejected', async t => {
  const file = await setup(t);
  const store = createStore(file);
  const content = '\n  function example() {\n    return true;\n  }\n\n';
  const created = await store.create({ title: '  Code  ', content, source: '  src/a.ts  ' });
  assert.equal(created.content, content);
  assert.equal(created.title, 'Code');
  assert.equal(created.source, 'src/a.ts');
  assert.equal((await createStore(file).list())[0].content, content);
  const editedContent = '\t  revised code\n\n';
  await store.update(created.id, { content: editedContent });
  assert.equal((await createStore(file).list())[0].content, editedContent);
  assert.throws(() => store.create({ title: 'Blank', content: ' \n\t ', source: '' }));
  assert.throws(() => store.update(created.id, { content: ' \n\t ' }));
});
