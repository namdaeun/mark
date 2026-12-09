import { createContext, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { useRequiredContext } from '../hooks/useRequiredContext';

type Drafts = Record<string, string>;
type DraftState = {
  drafts: Drafts;
  setDrafts: Dispatch<SetStateAction<Drafts>>;
};
type Props = { children: ReactNode };

const DraftsContext = createContext<DraftState | null>(null);

// Kept above the conditional composer so closing or navigating never discards a draft.
export const DraftsProvider = ({ children }: Props) => {
  const [drafts, setDrafts] = useState<Drafts>({});

  return <DraftsContext.Provider value={{ drafts, setDrafts }}>{children}</DraftsContext.Provider>;
};

export const useDraft = (key: string, fallback = '') => {
  const context = useRequiredContext(DraftsContext, 'useDraft requires DraftsProvider');

  return {
    prompt: context.drafts[key] ?? fallback,
    setPrompt: (value: string) => context.setDrafts(current => ({ ...current, [key]: value })),
    clearDraft: () =>
      context.setDrafts(current => {
        const next = { ...current };
        delete next[key];
        return next;
      }),
  };
};
