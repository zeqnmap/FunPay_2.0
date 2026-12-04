export function connectScrollToolbar(toolbar, topbar) {
  let previousY = Math.max(0, window.scrollY);
  let hidden = false;
  let frame = null;

  function update() {
    frame = null;
    const currentY = Math.max(0, window.scrollY);
    const pinned = currentY > 0
      && toolbar.getBoundingClientRect().top > toolbar.parentElement.getBoundingClientRect().top;

    if (!pinned || currentY < previousY) hidden = false;
    else if (currentY > previousY) hidden = true;

    toolbar.classList.toggle('toolbar-hidden', hidden);
    previousY = currentY;
  }

  function scheduleUpdate() {
    if (frame === null) frame = requestAnimationFrame(update);
  }

  function syncHeaderHeight() {
    const { height } = topbar.getBoundingClientRect();
    toolbar.style.setProperty('--toolbar-header-height', `${height}px`);
    scheduleUpdate();
  }

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', syncHeaderHeight);
  const dimensions = new ResizeObserver(syncHeaderHeight);
  dimensions.observe(topbar);
  syncHeaderHeight();

  return () => {
    window.removeEventListener('scroll', scheduleUpdate);
    window.removeEventListener('resize', syncHeaderHeight);
    dimensions.disconnect();
    if (frame !== null) cancelAnimationFrame(frame);
  };
}
