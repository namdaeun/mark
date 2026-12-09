import { useRef } from 'react';
import type { PointerEvent } from 'react';
import type { ShellBridge } from '../types/shell';
import { useFloatingShell } from '../hooks/useFloatingShell';
import { Button } from './ui/Button';

type Point = { x: number; y: number };
type Props = {
  expanded?: boolean;
  onToggle(): void;
  onMove?(delta: Point): void;
  native?: ShellBridge;
};

export const MarkWidget = ({ expanded = false, onToggle, onMove, native }: Props) => {
  const gesture = useRef<{ start: Point; last: Point; dragged: boolean } | null>(null);
  const suppressClick = useRef(false);

  const down = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;

    const point = { x: event.screenX, y: event.screenY };

    gesture.current = { start: point, last: point, dragged: false };
    suppressClick.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    native?.beginDrag();
  };

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const current = gesture.current;

    if (!current) return;

    const point = { x: event.screenX, y: event.screenY };

    if (Math.hypot(point.x - current.start.x, point.y - current.start.y) >= 4)
      current.dragged = true;
    if (current.dragged) {
      native?.drag();
      onMove?.({ x: point.x - current.last.x, y: point.y - current.last.y });
    }
    current.last = point;
  };

  const finish = (event: PointerEvent<HTMLButtonElement>) => {
    if (!gesture.current) return;

    suppressClick.current = gesture.current.dragged || event.type === 'pointercancel';
    gesture.current = null;
    native?.endDrag();

    const bounds = event.currentTarget.getBoundingClientRect();

    native?.setPointerInside(
      event.clientX >= bounds.left &&
        event.clientX <= bounds.right &&
        event.clientY >= bounds.top &&
        event.clientY <= bounds.bottom,
    );

    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  };

  return (
    <Button
      className="mark-widget"
      type="button"
      aria-label="mark 맥락 열기"
      aria-expanded={expanded}
      title="클릭해서 열기 · 드래그해서 이동"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={finish}
      onPointerCancel={finish}
      onLostPointerCapture={() => {
        if (gesture.current) {
          gesture.current = null;
          native?.endDrag();
        }
      }}
      onMouseEnter={() => native?.setPointerInside(true)}
      onMouseMove={() => native?.setPointerInside(true)}
      onMouseLeave={() => {
        if (!gesture.current) native?.setPointerInside(false);
      }}
      onContextMenu={event => {
        if (native) {
          event.preventDefault();
          native.menu();
        }
      }}
      onClick={event => {
        if (suppressClick.current && event.detail !== 0) {
          suppressClick.current = false;
          return;
        }
        onToggle();
      }}
    >
      <img src="/brand/mark-wordmark.png" alt="" draggable={false} />
    </Button>
  );
};

export const NativeMarkWidget = () => {
  const shell = useFloatingShell();

  return (
    <div className="native-widget-surface">
      <MarkWidget native={shell.native} expanded={shell.expanded} onToggle={shell.toggle} />
    </div>
  );
};
