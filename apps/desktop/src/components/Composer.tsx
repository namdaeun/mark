import { FeedbackMessage } from './ui/FeedbackMessage';
import { IconButton } from './ui/IconButton';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowUp, Check, X } from 'lucide-react';
import { useMarkActions, useMarks } from '../contexts/MarksContext';
import { useWorkspace, useWorkspaceDispatch } from '../contexts/WorkspaceContext';
import { useDraft } from '../contexts/DraftsContext';
import { ContextDetail } from './ContextDetail';
import { useShell } from '../contexts/ShellContext';
import { useComposing } from '../hooks/useComposing';
import { focusWithoutScroll } from '../lib/focus';
import { contentLimit } from '../lib/mark';
import { draftTitle, ollamaReady } from '../services/ollama';

type Props = {
  top: number;
  onHeight(height: number): void;
  onClose(): void;
};

export const Composer = ({ top, onHeight, onClose }: Props) => {
  const [error, setError] = useState('');
  const [drafting, setDrafting] = useState(false);
  const [ollama, setOllama] = useState(false);

  const { expanded } = useShell();
  const { marks, ready, pending } = useMarks();
  const { saveMark, isSaving } = useMarkActions();
  const { selectedId, editing } = useWorkspace();
  const dispatch = useWorkspaceDispatch();

  const selected = marks.find(mark => mark.id === selectedId);
  const draftKey = editing && selected ? `edit:${selected.id}` : `add:${selectedId ?? 'root'}`;

  const { prompt, setPrompt, clearDraft } = useDraft(draftKey, editing ? selected?.content : '');

  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const ime = useComposing();

  const busy = pending || drafting;

  const save = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!ready || !prompt.trim() || isSaving() || drafting) return;

    setError('');
    setDrafting(true);
    try {
      const parentId = editing ? (selected?.parentId ?? null) : (selected?.id ?? null);
      const parentTitle = marks.find(mark => mark.id === parentId)?.title;
      const { title } = await draftTitle(prompt, parentTitle);
      const item = await saveMark(
        {
          title,
          content: prompt,
          source: editing ? (selected?.source ?? '') : '',
          parentId,
        },
        editing ? selected?.id : undefined,
      );
      if (!item) return;

      clearDraft();
      dispatch({ type: 'saved', id: item.id });
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setDrafting(false);
    }
  };

  const cancelEdit = () => {
    clearDraft();
    setError('');
    dispatch({ type: 'edit', editing: false });
  };

  useEffect(() => {
    const node = formRef.current;

    if (!node) return;

    const measure = () => onHeight(node.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [onHeight]);

  useEffect(() => {
    let active = true;
    void ollamaReady().then(ready => {
      if (active) setOllama(ready);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (expanded && !document.querySelector('dialog[open]') && !busy)
      focusWithoutScroll(inputRef.current);
  }, [editing, busy, expanded]);

  return (
    <form
      id="node-composer"
      ref={formRef}
      className={`composer ${editing ? 'editing' : ''}`}
      style={{ left: 20, top }}
      onSubmit={save}
    >
      <div className="composer-target">
        <span>{editing ? '이 맥락 수정' : selected ? '이 맥락에 연결하기' : '새 맥락 남기기'}</span>
        {editing && (
          <button type="button" className="cancel-edit" disabled={busy} onClick={cancelEdit}>
            취소
          </button>
        )}
        <IconButton
          className="close-composer"
          disabled={busy}
          aria-label="입력 닫기 · 초안 유지"
          onClick={onClose}
        >
          <X size={14} />
        </IconButton>
      </div>
      {selected && (
        <ContextDetail
          key={`${selected.id}:${selected.content}`}
          mark={selected}
          locked={busy}
          editing={editing}
          onError={setError}
          onEdit={() => {
            setError('');
            dispatch({ type: 'edit', editing: true });
          }}
        />
      )}
      <div className="prompt-box">
        <textarea
          ref={inputRef}
          aria-label={editing ? '맥락 원문 수정' : selected ? '연결할 맥락 입력' : '새 맥락 입력'}
          disabled={busy}
          maxLength={contentLimit}
          rows={2}
          value={prompt}
          onChange={event => setPrompt(event.target.value)}
          placeholder={editing ? '맥락을 수정해보세요' : '다음 맥락을 마킹해보세요'}
          onCompositionStart={ime.start}
          onCompositionEnd={ime.end}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.shiftKey && !ime.active(event)) {
              event.preventDefault();
              void save();
            }
          }}
        />
        <button
          className="send-button"
          type="submit"
          disabled={busy || !ready || !prompt.trim()}
          aria-label={editing ? '수정 저장' : '맥락 저장'}
        >
          {busy ? (
            <span className="saving-dot">…</span>
          ) : editing ? (
            <Check size={17} />
          ) : (
            <ArrowUp size={18} />
          )}
        </button>
      </div>
      {error && (
        <FeedbackMessage variant="error">
          {error}
        </FeedbackMessage>
      )}
      <div className="composer-note">
        <span>{ollama ? '원문 저장 · 제목은 Ollama' : '원문 저장 · 첫 줄이 제목'}</span>
        <span>Shift + Enter 줄바꿈</span>
      </div>
    </form>
  );
};
