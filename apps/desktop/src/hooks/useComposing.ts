import { useCallback, useMemo, useRef } from 'react';

type ImeEvent = {
  isComposing?: boolean;
  keyCode?: number;
  nativeEvent?: { isComposing?: boolean };
};

export const useComposing = () => {
  const composing = useRef(false);

  const start = useCallback(() => {
    composing.current = true;
  }, []);

  const end = useCallback(() => {
    composing.current = false;
  }, []);

  const active = useCallback(
    (event?: ImeEvent) =>
      composing.current ||
      Boolean(event?.isComposing || event?.nativeEvent?.isComposing || event?.keyCode === 229),
    [],
  );

  return useMemo(() => ({ start, end, active }), [start, end, active]);
};
