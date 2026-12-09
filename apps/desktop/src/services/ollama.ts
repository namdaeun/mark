import { firstLineTitle, nodeTitleLimit } from '../lib/mark';

const endpoint = 'http://127.0.0.1:11434';

export const ollamaModel = 'qwen2.5:3b';

export const ollamaReady = async () => {
  try {
    const response = await fetch(`${endpoint}/api/tags`, { signal: AbortSignal.timeout(800) });
    if (!response.ok) return false;
    const body = (await response.json()) as { models?: { name: string }[] };
    return (
      body.models?.some(model => model.name.split(':')[0] === ollamaModel.split(':')[0]) ?? false
    );
  } catch {
    return false;
  }
};

export const draftTitle = async (content: string, parentTitle?: string) => {
  const fallback = firstLineTitle(content);
  try {
    const response = await fetch(`${endpoint}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        model: ollamaModel,
        stream: false,
        format: 'json',
        messages: [
          {
            role: 'system',
            content:
              '개발 중 남긴 제품 맥락을 지도 노드 제목으로 정리한다. 원문의 규칙을 12자에서 40자 사이 한국어 구로 옮긴다. 한 단어로 줄이지 않는다. 원문에 없는 사실은 만들지 않는다. 부모 제목을 그대로 반복하지 않는다. {"title":"..."} JSON만 반환한다.',
          },
          {
            role: 'user',
            content: `부모 맥락: ${parentTitle?.trim() || '없음'}\n원문:\n${content}`,
          },
        ],
      }),
    });
    if (!response.ok) return { title: fallback, drafted: false };
    const body = (await response.json()) as { message?: { content?: string } };
    const parsed = JSON.parse(body.message?.content ?? '') as { title?: unknown };
    const title =
      typeof parsed.title === 'string'
        ? parsed.title.replace(/\s+/g, ' ').trim().slice(0, nodeTitleLimit)
        : '';
    return title ? { title, drafted: true } : { title: fallback, drafted: false };
  } catch {
    return { title: fallback, drafted: false };
  }
};
