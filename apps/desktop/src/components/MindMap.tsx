import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useMarkActions, useMarks } from '../contexts/MarksContext';
import { useWorkspace, useWorkspaceDispatch } from '../contexts/WorkspaceContext';
import { Composer } from './Composer';
import { MapToolbar } from './MapToolbar';
import { useShell } from '../contexts/ShellContext';
import { focusWithoutScroll } from '../lib/focus';
import { MapNode } from './MapNode';
import { FeedbackMessage } from './ui/FeedbackMessage';
import { Button } from './ui/Button';

export const MindMap = () => {
  const [zoom, setZoom] = useState(1);
  const [composerHeight, setComposerHeight] = useState(170);

  const { expanded } = useShell();
  const { marks, ready, pending, loadError } = useMarks();
  const { isSaving } = useMarkActions();
  const { selectedId, composerOpen } = useWorkspace();
  const dispatch = useWorkspaceDispatch();

  const viewportRef = useRef<HTMLDivElement>(null);
  const centerRef = useRef<HTMLButtonElement>(null);

  const selected = marks.find(mark => mark.id === selectedId);
  const parent = marks.find(mark => mark.id === selected?.parentId);
  const children = marks.filter(mark => (mark.parentId ?? null) === (selected?.id ?? null));
  const rootY = selected ? 92 : 24;
  const composerY = rootY + 64;
  const childY = composerOpen ? composerY + composerHeight + 36 : rootY + 104;
  const canvasHeight = Math.max(220, childY + Math.ceil(children.length / 2) * 80 + 16);

  const closeComposer = useCallback(() => {
    if (isSaving()) return;

    dispatch({ type: 'composer', open: false });
    focusWithoutScroll(centerRef.current);
  }, [dispatch, isSaving]);

  useEffect(() => {
    if (!expanded || document.querySelector('dialog[open]')) return;

    viewportRef.current?.scrollTo({
      top: composerOpen ? Math.max(0, rootY * zoom - 12) : 0,
      left: 0,
    });
    if (!composerOpen && selectedId) focusWithoutScroll(centerRef.current);
  }, [composerOpen, selectedId, rootY, zoom, expanded]);

  return (
    <>
      <MapToolbar zoom={zoom} onZoom={setZoom} />
      {loadError && (
        <FeedbackMessage variant="error" className="global-error">
          {loadError}
        </FeedbackMessage>
      )}
      <div
        className="map-viewport"
        ref={viewportRef}
        tabIndex={0}
        role="region"
        aria-label="맥락 지도. 스크롤해서 연결한 맥락을 탐색하세요."
      >
        {!ready ? (
          <FeedbackMessage variant="status">
            불러오는 중이에요.
          </FeedbackMessage>
        ) : (
          <div className="map-size" style={{ width: 340 * zoom, height: canvasHeight * zoom }}>
            <div
              className="map-canvas"
              style={{ width: 340, height: canvasHeight, transform: `scale(${zoom})` }}
            >
              <svg
                key={`edges:${selectedId ?? 'root'}`}
                className="map-edges"
                width="340"
                height={canvasHeight}
                aria-hidden="true"
              >
                {selected && (
                  <path
                    pathLength={parent ? 1 : undefined}
                    className={!parent ? 'collection-edge' : ''}
                    d={`M170 54 V${rootY}`}
                  />
                )}
                {children.map((child, index) => {
                  const x = index % 2 === 0 ? 82 : 258;
                  const y = childY + Math.floor(index / 2) * 80;
                  return (
                    <path
                      key={child.id}
                      pathLength={selected ? 1 : undefined}
                      className={!selected ? 'collection-edge' : ''}
                      d={`M170 ${rootY + 52} V${y - 16} Q170 ${y - 8} ${x < 170 ? 162 : 178} ${y - 8} H${x} V${y}`}
                    />
                  );
                })}
              </svg>
              {selected && (
                <Button
                    icon={<ArrowLeft size={12} />}
                  className="map-parent"
                  disabled={pending}
                  style={{ left: 100, top: 16 }}
                  title={parent?.title ?? '나의 맥락 · 모음'}
                  onClick={() => dispatch({ type: 'select', id: parent?.id ?? null })}
                >
                  <span>{parent?.title ?? '나의 맥락 · 모음'}</span>
                </Button>
              )}
              <MapNode
                key={`center:${selectedId ?? 'root'}`}
                ref={centerRef}
                className={`center-node ${selected ? '' : 'collection-node'}`}
                disabled={pending}
                aria-current="true"
                aria-expanded={composerOpen}
                aria-controls="node-composer"
                style={{ left: 100, top: rootY }}
                title={selected?.title ?? '나의 맥락 · 모음'}
                onClick={() =>
                  composerOpen ? closeComposer() : dispatch({ type: 'composer', open: true })
                }
                label={selected?.title ?? '나의 맥락'}
                description={!selected ? '맥락 모음' : undefined}
              />
              {children.map((child, index) => (
                <MapNode
                  key={child.id}
                  disabled={pending}
                  title={child.title}
                  style={{
                    left: index % 2 === 0 ? 12 : 188,
                    top: childY + Math.floor(index / 2) * 80,
                  }}
                  onClick={() => dispatch({ type: 'select', id: child.id })}
                  label={child.title}
                />
              ))}
              {composerOpen && (
                <Composer
                  key={selectedId ?? 'root'}
                  top={composerY}
                  onHeight={setComposerHeight}
                  onClose={closeComposer}
                />
              )}
              {!composerOpen && (
                <p className="map-hint" style={{ top: rootY + 59 }}>
                  클릭해서 맥락 남기기
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
};
