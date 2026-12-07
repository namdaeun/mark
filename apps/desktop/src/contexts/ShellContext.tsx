import { createContext, useContext } from 'react';

export const ShellContext = createContext({ expanded: true, collapse: () => {} });
export const useShell = () => useContext(ShellContext);
