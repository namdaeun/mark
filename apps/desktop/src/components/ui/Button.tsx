import type { ComponentPropsWithRef, ReactNode } from 'react';

const variants = {
  icon: 'icon-button',
  text: 'text-button',
} as const;

type Variant = keyof typeof variants;
type Props = ComponentPropsWithRef<'button'> & {
  variant?: Variant;
  icon?: ReactNode;
};

export const Button = ({
  variant,
  icon,
  children,
  className,
  type = 'button',
  ...props
}: Props) => {
  const variantClass = variant && variants[variant];

  return (
    <button
      {...props}
      type={type}
      className={[variantClass, className].filter(Boolean).join(' ') || undefined}
    >
      {icon}
      {children}
    </button>
  );
};
