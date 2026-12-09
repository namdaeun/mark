import { useCallback, useEffect, useState } from 'react';
import '../types/shell';

type Point = { x: number; y: number };

const native = window.markShell;

export const useFloatingShell = (onCollapse?: () => void) => {
  const [expanded, setExpanded] = useState(false);
  const [size, setSize] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));
  const [position, setPosition] = useState(() => ({
    x: Math.max(8, window.innerWidth - 140),
    y: Math.max(8, window.innerHeight - 90),
  }));

  const receiveVisibility = useCallback(
    (visible: boolean) => {
      setExpanded(visible);
      if (!visible) onCollapse?.();
    },
    [onCollapse],
  );

  const collapse = useCallback(() => {
    receiveVisibility(false);
    if (native) void native.collapse();
  }, [receiveVisibility]);

  const toggle = useCallback(() => {
    if (native) void native.toggle();
    else receiveVisibility(!expanded);
  }, [expanded, receiveVisibility]);

  const move = useCallback((delta: Point) => {
    setPosition(value => ({
      x: Math.max(0, Math.min(value.x + delta.x, window.innerWidth - 112)),
      y: Math.max(0, Math.min(value.y + delta.y, window.innerHeight - 56)),
    }));
  }, []);

  const panelWidth = Math.min(400, size.width - 16);
  const panelHeight = Math.min(620, size.height - 80);
  const panelLeft = Math.max(
    8,
    Math.min(position.x - panelWidth + 112, size.width - panelWidth - 8),
  );
  const panelTop =
    position.y >= panelHeight + 12
      ? position.y - panelHeight - 12
      : Math.min(position.y + 68, size.height - panelHeight - 8);

  useEffect(() => {
    if (!native) return;

    let active = true;
    let receivedEvent = false;
    const unsubscribe = native.onPanelVisibility(visible => {
      receivedEvent = true;
      if (active) receiveVisibility(visible);
    });
    void native
      .getPanelVisible()
      .then(visible => {
        if (active && !receivedEvent) receiveVisibility(visible);
      })
      .catch(() => {});
    return () => {
      active = false;
      unsubscribe();
    };
  }, [receiveVisibility]);

  useEffect(() => {
    if (native) return;

    const resize = () => {
      setSize({ width: window.innerWidth, height: window.innerHeight });
      setPosition(value => ({
        x: Math.max(0, Math.min(value.x, window.innerWidth - 112)),
        y: Math.max(0, Math.min(value.y, window.innerHeight - 56)),
      }));
    };
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  return {
    expanded,
    collapse,
    toggle,
    move,
    position,
    native,
    panelStyle: {
      width: panelWidth,
      height: Math.max(200, panelHeight),
      left: panelLeft,
      top: Math.max(8, panelTop),
    },
  };
};
