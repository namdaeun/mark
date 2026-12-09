import { useCallback, useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useShell } from '../contexts/ShellContext';
import { useMarkActions, useMarks } from '../contexts/MarksContext';
import { useWorkspace, useWorkspaceDispatch } from '../contexts/WorkspaceContext';
import { useComposing } from '../hooks/useComposing';
import { focusWithoutScroll } from '../lib/focus';
import { Button } from './ui/Button';
import { FeedbackMessage } from './ui/FeedbackMessage';
import { Input } from './ui/Input';

export const SearchPalette = () => {
  const { expanded } = useShell();
  const { searchOpen } = useWorkspace();

  return expanded && searchOpen ? <SearchDialog /> : null;
};

const SearchDialog = () => {
  const [query, setQuery] = useState('');
  const [searchIndex, setSearchIndex] = useState(0);

  const { collapse } = useShell();
  const { marks } = useMarks();
  const { isSaving } = useMarkActions();
  const dispatch = useWorkspaceDispatch();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const ime = useComposing();

  const matches = marks.filter(mark =>
    `${mark.title} ${mark.content} ${mark.source}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  const close = useCallback(() => {
    dialogRef.current?.close();
    dispatch({ type: 'search', open: false });
    focusWithoutScroll(previousFocus.current);
  }, [dispatch]);

  const choose = (id: string) => {
    if (isSaving()) return;

    close();
    dispatch({ type: 'select', id });
    requestAnimationFrame(() => {
      focusWithoutScroll(document.querySelector<HTMLTextAreaElement>('#node-composer textarea'));
    });
  };

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    previousFocus.current = document.activeElement as HTMLElement | null;
    dialog.showModal();
    inputRef.current?.focus();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    document.getElementById(`search-result-${searchIndex}`)?.scrollIntoView({ block: 'nearest' });
  }, [searchIndex, query]);

  return (
    <dialog
      ref={dialogRef}
      className="search-palette"
      aria-label="맥락 검색"
      onCompositionStart={ime.start}
      onCompositionEnd={ime.end}
      onClick={event => {
        if (event.target !== event.currentTarget) return;

        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          collapse();
      }}
      onCancel={event => {
        event.preventDefault();
        if (!ime.active()) close();
      }}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          if (ime.active(event)) event.preventDefault();
        }
      }}
    >
      <div className="palette-input">
        <Search size={16} />
        <Input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label="맥락 검색"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={matches[searchIndex] ? `search-result-${searchIndex}` : undefined}
          placeholder="맥락 검색"
          value={query}
          onChange={event => {
            setQuery(event.target.value);
            setSearchIndex(0);
          }}
          onKeyDown={event => {
            if (ime.active(event)) return;

            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              if (matches.length)
                setSearchIndex(
                  index =>
                    (index + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) %
                    matches.length,
                );
            }
            if (event.key === 'Enter') {
              event.preventDefault();
              if (matches[searchIndex]) choose(matches[searchIndex].id);
            }
          }}
        />
        <Button variant="icon" aria-label="검색 닫기" onClick={close} icon={<X size={15} />} />
      </div>
      <div id="search-results" className="palette-results" role="listbox" aria-label="검색 결과">
        {matches.map((mark, index) => (
          <div
            id={`search-result-${index}`}
            key={mark.id}
            role="option"
            aria-selected={searchIndex === index}
            className={`search-result ${searchIndex === index ? 'active' : ''}`}
            onMouseDown={event => event.preventDefault()}
            onClick={() => choose(mark.id)}
          >
            <strong>{mark.title}</strong>
            <span>{mark.content}</span>
          </div>
        ))}
      </div>
      {!matches.length && (
        <FeedbackMessage variant="status">
          {query.trim() ? '일치하는 맥락이 없어요.' : '아직 저장한 맥락이 없어요.'}
        </FeedbackMessage>
      )}
      <div className="palette-hint">
        <span>↑↓ 이동 · Enter 열기</span>
        <span>Esc 닫기</span>
      </div>
    </dialog>
  );
};
