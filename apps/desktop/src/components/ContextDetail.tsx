import { useState } from 'react';
import { Check, Copy, Pencil } from 'lucide-react';
import type { Mark } from '../types/mark';
import { copyMark } from '../services/markRepository';
import { Button } from './ui/Button';

type Props = {
  mark: Mark;
  locked: boolean;
  editing: boolean;
  onEdit(): void;
  onError(message: string): void;
};

export const ContextDetail = ({ mark, locked, editing, onEdit, onError }: Props) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await copyMark(mark);
      setCopied(true);
    } catch {
      onError('복사하지 못했어요. 원문을 선택해 복사해주세요.');
    }
  };

  return (
    <section className="context-detail" aria-label="선택한 맥락">
      <div className="detail-toolbar">
        <details>
          <summary>원문 보기</summary>
          <div className="detail-content">
            <p>{mark.content}</p>
            {mark.source && <p className="source">근거: {mark.source}</p>}
            <time dateTime={mark.createdAt}>
              {new Date(mark.createdAt).toLocaleString('ko-KR')}
            </time>
          </div>
        </details>
        <div className="detail-actions">
          <Button
            type="button"
            variant="text"
            disabled={locked || editing}
            onClick={onEdit}
              icon={<Pencil size={12} />}
          >
            수정
          </Button>
          <Button
            variant="text"
            onClick={copy}
            icon={copied ? <Check size={12} /> : <Copy size={12} />}
          >
            <span role="status">{copied ? '복사했어요' : 'Markdown'}</span>
          </Button>
        </div>
      </div>
    </section>
  );
};
