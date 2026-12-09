import type { ComponentPropsWithRef } from 'react';

type Props = ComponentPropsWithRef<'input'>;

export const Input = ({ className, type = 'text', ...props }: Props) => (
  <input
    {...props}
    type={type}
    className={['input', className].filter(Boolean).join(' ') || undefined}
  />
);
