import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Button } from './ui/Button';

type Props = Omit<ComponentPropsWithRef<'button'>, 'children'> & {
  label: string;
  description?: ReactNode;
};

export const MapNode = ({ label, description, className, type = 'button', ...props }: Props) => {
  return (
    <Button
      {...props}
      type={type}
      className={['map-node', className].filter(Boolean).join(' ')}
    >
      <span>{label}</span>
      {description && <small>{description}</small>}
    </Button>
  );
};
