import { useContext } from 'react';
import type { Context } from 'react';

export const useRequiredContext = <Value>(context: Context<Value | null>, message: string) => {
  const value = useContext(context);
  if (value == null) throw new Error(message);
  return value;
};
