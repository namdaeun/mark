const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

function validate(input, partial = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new Error('맥락 내용을 입력해주세요.');
  const result = {};
  for (const [key, max] of Object.entries({ title: 160, content: 20000, source: 2000 })) {
    if (partial && !Object.hasOwn(input, key)) continue;
    if (typeof input[key] !== 'string' || input[key].length > max)
      throw new Error(`${key} 입력을 확인해주세요.`);
    result[key] = key === 'content' ? input[key] : input[key].trim();
    if (key !== 'source' && !result[key].trim()) throw new Error('제목과 내용을 입력해주세요.');
  }
  if (Object.hasOwn(input, 'parentId')) {
    if (input.parentId !== null && (typeof input.parentId !== 'string' || !input.parentId.trim()))
      throw new Error('연결할 맥락을 확인해주세요.');
    result.parentId = input.parentId;
  } else if (!partial) result.parentId = null;
  return result;
}

function checkParent(items, id, parentId) {
  const byId = new Map(items.map(item => [item.id, item]));
  const visited = new Set([id]);
  let current = parentId;
  while (current != null) {
    if (visited.has(current))
      throw new Error('맥락을 자기 자신이나 하위 맥락에 연결할 수 없습니다.');
    visited.add(current);
    const parent = byId.get(current);
    if (!parent) throw new Error('연결할 맥락을 찾을 수 없습니다.');
    current = parent.parentId;
  }
}

function createStore(file) {
  let queue = Promise.resolve();
  async function read() {
    try {
      const data = JSON.parse(await fs.readFile(file, 'utf8'));
      if (
        !Array.isArray(data) ||
        data.some(
          item =>
            !item ||
            typeof item.id !== 'string' ||
            !item.id ||
            typeof item.title !== 'string' ||
            typeof item.content !== 'string' ||
            typeof item.source !== 'string' ||
            typeof item.createdAt !== 'string' ||
            (item.updatedAt !== undefined && typeof item.updatedAt !== 'string') ||
            (item.parentId !== undefined &&
              item.parentId !== null &&
              (typeof item.parentId !== 'string' || !item.parentId.trim())),
        )
      )
        throw new Error('Invalid data');
      if (new Set(data.map(item => item.id)).size !== data.length) throw new Error('Duplicate IDs');
      for (const item of data) checkParent(data, item.id, item.parentId);
      return data.map(item => ({ ...item, parentId: item.parentId ?? null }));
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw new Error('저장 파일을 읽을 수 없습니다. 기존 파일은 변경하지 않았습니다.');
    }
  }
  async function write(items) {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const temporary = `${file}.${randomUUID()}.tmp`;
    try {
      await fs.writeFile(temporary, JSON.stringify(items, null, 2), { mode: 0o600 });
      await fs.rename(temporary, file);
    } finally {
      await fs.rm(temporary, { force: true });
    }
  }
  function enqueue(operation) {
    const task = queue.then(operation);
    queue = task.catch(() => {});
    return task;
  }
  return {
    list: () => queue.then(read),
    create(input) {
      const value = validate(input);
      return enqueue(async () => {
        const items = await read();
        const mark = { id: randomUUID(), ...value, createdAt: new Date().toISOString() };
        checkParent(items, mark.id, mark.parentId);
        await write([mark, ...items]);
        return mark;
      });
    },
    update(id, input) {
      if (typeof id !== 'string' || !id.trim()) throw new Error('수정할 맥락을 확인해주세요.');
      const value = validate(input, true);
      return enqueue(async () => {
        const items = await read();
        const index = items.findIndex(item => item.id === id);
        if (index === -1) throw new Error('수정할 맥락을 찾을 수 없습니다.');
        const mark = { ...items[index], ...value, updatedAt: new Date().toISOString() };
        checkParent(items, id, mark.parentId);
        items[index] = mark;
        await write(items);
        return mark;
      });
    },
  };
}
module.exports = { createStore, validate };
