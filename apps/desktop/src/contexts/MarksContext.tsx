import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Mark, MarkInput } from '../types/mark';
import { markRepository } from '../services/markRepository';
import { useRequiredContext } from '../hooks/useRequiredContext';

type MarksState = { marks: Mark[]; ready: boolean; pending: boolean; loadError: string };
type MarksActions = {
  saveMark(input: MarkInput, id?: string): Promise<Mark | null>;
  isSaving(): boolean;
};
type Props = { children: ReactNode };

const StateContext = createContext<MarksState | null>(null);
const ActionsContext = createContext<MarksActions | null>(null);

export const MarksProvider = ({ children }: Props) => {
  const [marks, setMarks] = useState<Mark[]>([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [pending, setPending] = useState(false);

  const saving = useRef(false);

  const saveMark = useCallback(async (input: MarkInput, id?: string) => {
    if (saving.current) return null;

    saving.current = true;
    setPending(true);
    try {
      const item = id ? await markRepository.update(id, input) : await markRepository.create(input);
      setMarks(items =>
        id ? items.map(mark => (mark.id === item.id ? item : mark)) : [item, ...items],
      );
      return item;
    } finally {
      saving.current = false;
      setPending(false);
    }
  }, []);

  const actions = useMemo(() => ({ saveMark, isSaving: () => saving.current }), [saveMark]);
  const state = useMemo(
    () => ({ marks, ready, pending, loadError }),
    [marks, ready, pending, loadError],
  );

  useEffect(() => {
    let active = true;
    markRepository
      .list()
      .then(items => {
        if (active) setMarks(items);
      })
      .catch(error => {
        if (active) setLoadError((error as Error).message);
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <ActionsContext.Provider value={actions}>
      <StateContext.Provider value={state}>{children}</StateContext.Provider>
    </ActionsContext.Provider>
  );
};

export const useMarks = () => useRequiredContext(StateContext, 'useMarks requires MarksProvider');

export const useMarkActions = () =>
  useRequiredContext(ActionsContext, 'useMarkActions requires MarksProvider');
