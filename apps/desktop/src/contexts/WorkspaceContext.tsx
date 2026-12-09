import { createContext, useReducer } from 'react';
import type { Dispatch, ReactNode } from 'react';
import { useRequiredContext } from '../hooks/useRequiredContext';

type WorkspaceState = {
  selectedId: string | null;
  composerOpen: boolean;
  editing: boolean;
  searchOpen: boolean;
};
type WorkspaceAction =
  | { type: 'select'; id: string | null }
  | { type: 'saved'; id: string }
  | { type: 'composer'; open: boolean }
  | { type: 'edit'; editing: boolean }
  | { type: 'search'; open: boolean };
type Props = { children: ReactNode };

const initialState: WorkspaceState = {
  selectedId: null,
  composerOpen: false,
  editing: false,
  searchOpen: false,
};

const reducer = (state: WorkspaceState, action: WorkspaceAction): WorkspaceState => {
  switch (action.type) {
    case 'select':
      return {
        ...state,
        selectedId: action.id,
        composerOpen: true,
        editing: false,
        searchOpen: false,
      };
    case 'saved':
      return { ...state, selectedId: action.id, composerOpen: false, editing: false };
    case 'composer':
      return { ...state, composerOpen: action.open };
    case 'edit':
      return { ...state, editing: action.editing };
    case 'search':
      return { ...state, searchOpen: action.open };
  }
};

const StateContext = createContext<WorkspaceState | null>(null);
const DispatchContext = createContext<Dispatch<WorkspaceAction> | null>(null);

export const WorkspaceProvider = ({ children }: Props) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  return (
    <DispatchContext.Provider value={dispatch}>
      <StateContext.Provider value={state}>{children}</StateContext.Provider>
    </DispatchContext.Provider>
  );
};

export const useWorkspace = () =>
  useRequiredContext(StateContext, 'useWorkspace requires WorkspaceProvider');

export const useWorkspaceDispatch = () =>
  useRequiredContext(DispatchContext, 'useWorkspaceDispatch requires WorkspaceProvider');
