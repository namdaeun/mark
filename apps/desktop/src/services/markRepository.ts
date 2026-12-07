import type { Mark, MarkInput } from '../types/mark';
import { contentLimit, sourceLimit, titleLimit } from '../lib/mark';

const storageKey = 'mark.preview.notes.v1';
const desktop = window.markDesktop;

const validate = (input: MarkInput, items: Mark[], id?: string) => {
  if (
    !input.title.trim() ||
    input.title.length > titleLimit ||
    !input.content.trim() ||
    input.content.length > contentLimit ||
    input.source.length > sourceLimit
  ) {
    throw new Error('내용을 확인해주세요. 최대 20,000자까지 저장할 수 있어요.');
  }
  let ancestor = input.parentId;
  const visited = new Set<string>(id ? [id] : []);
  while (ancestor) {
    if (visited.has(ancestor)) throw new Error('맥락을 자기 자신에게 연결할 수 없어요.');
    visited.add(ancestor);
    const parent = items.find(item => item.id === ancestor);
    if (!parent) throw new Error('연결할 맥락을 찾을 수 없어요.');
    ancestor = parent.parentId;
  }
};

const listPreviewMarks = async (): Promise<Mark[]> => {
  const data = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  if (!Array.isArray(data)) throw new Error('미리보기 저장 데이터를 읽을 수 없어요.');
  return data;
};

const previewRepository = {
  list: listPreviewMarks,
  create: async (input: MarkInput): Promise<Mark> => {
    const items = await listPreviewMarks();
    validate(input, items);
    const item = {
      ...input,
      parentId: input.parentId ?? null,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem(storageKey, JSON.stringify([item, ...items]));
    return item;
  },
  update: async (id: string, input: MarkInput): Promise<Mark> => {
    const items = await listPreviewMarks();
    const existing = items.find(item => item.id === id);
    if (!existing) throw new Error('수정할 맥락을 찾을 수 없어요.');
    validate(input, items, id);
    const item = { ...existing, ...input, parentId: input.parentId ?? null };
    localStorage.setItem(
      storageKey,
      JSON.stringify(items.map(entry => (entry.id === id ? item : entry))),
    );
    return item;
  },
};

export const markRepository = desktop ?? previewRepository;

export const copyMark = async (mark: Mark) => {
  const text = `# ${mark.title}\n\n${mark.content}\n\n근거: ${mark.source || '미등록'}\n기록일: ${mark.createdAt}\n`;
  if (desktop) await desktop.copy(text);
  else await navigator.clipboard.writeText(text);
};
