export function connectHeaderPopovers() {
  const popovers = [...document.querySelectorAll('.header-popover')];
  if (!popovers.length) return;

  document.addEventListener('click', (event) => {
    for (const popover of popovers) {
      if (!popover.contains(event.target)) popover.open = false;
    }
  });

  for (const popover of popovers) {
    const trigger = popover.querySelector('summary');

    popover.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !popover.open) return;
      popover.open = false;
      trigger.focus({ preventScroll: true });
    });

    popover.addEventListener('click', (event) => {
      const link = event.target.closest('.account-menu-link');
      if (!link || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      popover.open = false;
      if (link.pathname === window.location.pathname) trigger.focus({ preventScroll: true });
    });
  }
}
