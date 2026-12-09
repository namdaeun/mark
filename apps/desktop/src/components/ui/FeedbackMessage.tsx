import type { ComponentPropsWithoutRef } from 'react';

type Props = Omit<ComponentPropsWithoutRef<'p'>, 'role'> & {
  variant: 'error' | 'status';
};

export const FeedbackMessage = ({ variant, className, children, ...props }: Props) => {
  return (
    <p
      {...props}
      className={[variant === 'error' ? 'error' : 'empty-text', className]
        .filter(Boolean)
        .join(' ')}
      role={variant === 'error' ? 'alert' : 'status'}
    >
      {children}
    </p>
  );
};
