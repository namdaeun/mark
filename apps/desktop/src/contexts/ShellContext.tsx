import { createContext, useContext } from 'react';

type Shell = {
  expanded: boolean;
  collapse(): void;
};

export const ShellContext = createContext<Shell>({ expanded: true, collapse() {} });

export const useShell = () => useContext(ShellContext);
