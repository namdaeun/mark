import { useCallback, useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { ChevronDown } from 'lucide-react';
import { useMarkActions } from '../contexts/MarksContext';
import { ShellContext } from '../contexts/ShellContext';
import { useWorkspace, useWorkspaceDispatch } from '../contexts/WorkspaceContext';
import { useComposing } from '../hooks/useComposing';
import { useFloatingShell } from '../hooks/useFloatingShell';
import { focusWithoutScroll } from '../lib/focus';
import { isSearchShortcut } from '../lib/platform';
import { MarkWidget } from './MarkWidget';
import { MindMap } from './MindMap';
import { SearchPalette } from './SearchPalette';
import { Button } from './ui/Button';

export const FloatingWorkspace = () => {
  const { searchOpen, composerOpen } = useWorkspace();
  const dispatch = useWorkspaceDispatch();
  const { isSaving } = useMarkActions();

  const closeSearch = useCallback(() => dispatch({ type: 'search', open: false }), [dispatch]);

  const shell = useFloatingShell(closeSearch);

  const panelRef = useRef<HTMLElement>(null);
  const widgetRef = useRef<HTMLDivElement>(null);
  const ime = useComposing();

  const handleShortcut = useCallback((event: KeyboardEvent) => {
    if (event.defaultPrevented || ime.active(event)) return;
    if (isSearchShortcut(event)) {
      event.preventDefault();
      if (!isSaving()) dispatch({ type: 'search', open: true });
    } else if (event.key === 'Escape' && !searchOpen) {
      event.preventDefault();
      if (composerOpen) {
        if (isSaving()) return;

        dispatch({ type: 'composer', open: false });
        focusWithoutScroll(panelRef.current?.querySelector<HTMLButtonElement>('.center-node'));
      } else shell.collapse();
    }
  }, [ime, isSaving, dispatch, searchOpen, composerOpen, shell.collapse]);

  useEffect(() => {
    if (!shell.expanded) return;

    document.addEventListener('keydown', handleShortcut);
    return () => document.removeEventListener('keydown', handleShortcut);
  }, [shell.expanded, handleShortcut]);

  return (
    <ShellContext.Provider value={{ expanded: shell.expanded, collapse: shell.collapse }}>
      <div
        className={shell.native ? 'native-panel-surface' : 'desktop-preview'}
        onCompositionStartCapture={ime.start}
        onCompositionEndCapture={ime.end}
        onPointerDown={event => {
          if (
            !shell.native &&
            shell.expanded &&
            !panelRef.current?.contains(event.target as Node) &&
            !widgetRef.current?.contains(event.target as Node)
          )
            shell.collapse();
        }}
      >
        {!shell.native && (
          <div
            ref={widgetRef}
            className="preview-widget"
            style={{ left: shell.position.x, top: shell.position.y }}
          >
            <MarkWidget expanded={shell.expanded} onToggle={shell.toggle} onMove={shell.move} />
          </div>
        )}
        <main
          ref={panelRef}
          className={`floating-panel ${shell.native ? 'native-panel' : 'preview-panel'}`}
          hidden={!shell.expanded}
          inert={!shell.expanded}
          style={
            shell.native
              ? undefined
              : ({
                  ...shell.panelStyle,
                  '--palette-left': `${shell.panelStyle.left + 12}px`,
                  '--palette-top': `${shell.panelStyle.top + 36}px`,
                  '--palette-width': `${shell.panelStyle.width - 24}px`,
                  '--palette-height': `${shell.panelStyle.height - 64}px`,
                } as CSSProperties)
          }
          aria-label="mark 맥락 패널"
        >
          <div className="panel-grip">
            <span aria-hidden="true" />
            <Button
              variant="icon"
              onClick={shell.collapse}
              aria-label="mark 접기"
              title="접기"
               icon={<ChevronDown size={16} />}
            />
          </div>
          <div className="shell">
            <MindMap />
            <SearchPalette />
          </div>
        </main>
      </div>
    </ShellContext.Provider>
  );
};
