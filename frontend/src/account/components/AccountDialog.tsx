import { useContext, useEffectEvent, useLayoutEffect, useRef } from 'react';
import type { ComponentProps } from 'react';
import { AccountSectionContext } from '../AccountSectionContext';

type Props = Omit<ComponentProps<'dialog'>, 'open' | 'onClose'> & {
  active: boolean;
  onDismiss: () => void;
  initialFocus?: string;
};

export function AccountDialog({ active, onDismiss, initialFocus, children, ...props }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const section = useContext(AccountSectionContext);
  const previousSection = useRef(section);
  const dismissOnNavigation = useEffectEvent(onDismiss);

  useLayoutEffect(() => {
    const dialog = ref.current;
    const sectionChanged = previousSection.current !== section;
    previousSection.current = section;
    if (!dialog) return;

    if (active && sectionChanged) {
      dialog.close();
      dismissOnNavigation();
      return;
    }

    if (active && !dialog.open) {
      dialog.showModal();
      if (initialFocus) dialog.querySelector<HTMLElement>(initialFocus)?.focus();
    } else if (!active && dialog.open) {
      dialog.close();
    }
  }, [active, initialFocus, section]);

  return <dialog {...props} ref={ref} onClose={(event) => {
    if (active && !event.currentTarget.open) onDismiss();
  }}>{children}</dialog>;
}
