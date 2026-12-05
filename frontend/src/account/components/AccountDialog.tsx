import { useLayoutEffect, useRef } from 'react';
import type { ComponentProps } from 'react';

type Props = Omit<ComponentProps<'dialog'>, 'open' | 'onClose'> & {
  active: boolean;
  onDismiss: () => void;
  initialFocus?: string;
};

export function AccountDialog({ active, onDismiss, initialFocus, children, ...props }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (active && dialog && !dialog.open) {
      dialog.showModal();
      if (initialFocus) dialog.querySelector<HTMLElement>(initialFocus)?.focus();
    } else if (!active && dialog?.open) {
      dialog.close();
    }
  }, [active, initialFocus]);

  return <dialog {...props} ref={ref} onClose={(event) => {
    if (active && !event.currentTarget.open) onDismiss();
  }}>{children}</dialog>;
}
