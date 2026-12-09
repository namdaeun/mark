import type { ComponentPropsWithRef } from 'react';

type Props = Omit<ComponentPropsWithRef<'button'>, 'aria-label'> & {
  'aria-label': string;
};

export const IconButton = ({ className, type = 'button', children, ...props }: Props) => {
  return (
    <button
      {...props}
      type={type}
      className={['icon-button', className].filter(Boolean).join(' ')}
    >
      {children}
    </button>
  );
};
