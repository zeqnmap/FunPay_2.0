const autoScrollSpeed = 26;
const manualPauseDuration = 3000;

export function centerCarouselPosition(position, cycleWidth) {
  const start = cycleWidth / 2;
  const offset = (position - start) % cycleWidth;
  return start + (offset + cycleWidth) % cycleWidth;
}

export function connectGameCarousel(carousel) {
  const track = carousel.querySelector('.game-cards');
  const cards = [...track.children];
  const cycleSize = cards.length / 3;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let step = 0;
  let visibleCount = 0;
  let firstTabStop = -1;
  let tabStopCount = 0;
  let arrowTarget = null;
  let autoScrollPosition = 0;
  let autoScrollFraction = 0;
  let pauseUntil = 0;
  let activePointer = null;
  let inView = false;
  let frame = null;
  let previousFrame = null;

  function pauseAutoplay() {
    pauseUntil = performance.now() + manualPauseDuration;
    previousFrame = null;
    autoScrollFraction = 0;
  }

  function advance(timestamp) {
    frame = requestAnimationFrame(advance);
    const keyboardFocus = track.matches(':has(.game-card:focus-visible)');
    if (!step || activePointer !== null || timestamp < pauseUntil || keyboardFocus) {
      previousFrame = null;
      return;
    }

    if (previousFrame !== null) {
      const elapsed = Math.min(timestamp - previousFrame, 50);
      const next = track.scrollLeft + autoScrollFraction + autoScrollSpeed * elapsed / 1000;
      track.scrollLeft = next;
      autoScrollPosition = track.scrollLeft;
      autoScrollFraction = next - autoScrollPosition;
    }
    previousFrame = timestamp;
  }

  function updateAutoplay() {
    if (inView && !reducedMotion.matches) {
      frame ??= requestAnimationFrame(advance);
    } else if (frame !== null) {
      cancelAnimationFrame(frame);
      frame = null;
      previousFrame = null;
    }
  }

  function updateTabStops() {
    const first = Math.round(track.scrollLeft / step);
    if (first === firstTabStop && visibleCount === tabStopCount) return;

    firstTabStop = first;
    tabStopCount = visibleCount;
    cards.forEach((card, index) => {
      const visible = index >= first && index < first + visibleCount;
      card.tabIndex = visible ? 0 : -1;
      card.setAttribute('aria-hidden', String(!visible && document.activeElement !== card));
    });
  }

  function centerPosition() {
    const current = track.scrollLeft;
    const cycleWidth = step * cycleSize;
    const centered = centerCarouselPosition(current, cycleWidth);
    const shift = Math.round((centered - current) / step);
    if (shift === 0) return;

    // A whole-cycle jump leaves the same artwork in view.
    const focused = cards.indexOf(document.activeElement);
    track.scrollLeft = centered;
    if (focused !== -1) cards[focused + shift]?.focus({ preventScroll: true });
  }

  function syncScroll() {
    if (step === 0) return;

    const cycleWidth = step * cycleSize;
    if (track.scrollLeft < cycleWidth / 4 || track.scrollLeft > cycleWidth * 1.75) {
      centerPosition();
      arrowTarget = null;
    }
    updateTabStops();
  }

  function move(direction) {
    pauseAutoplay();
    if (step === 0) return;
    if (arrowTarget === null) centerPosition();

    const current = arrowTarget ?? Math.round(track.scrollLeft / step);
    const target = current + direction;
    const left = centerCarouselPosition(target * step, step * cycleSize);
    const crossesCycle = Math.abs(left - target * step) > step / 2;
    if (crossesCycle) {
      track.scrollLeft = left - direction * step;
    }
    arrowTarget = Math.round(left / step);
    track.scrollTo({ left, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }

  function measure() {
    const first = cards[0].getBoundingClientRect();
    const next = cards[1].getBoundingClientRect();
    const width = next.left - first.left;
    if (width <= 0) return;

    const position = step > 0 ? track.scrollLeft / step : cycleSize;
    visibleCount = Math.round((track.clientWidth + width - first.width) / width);
    step = width;
    arrowTarget = null;
    track.scrollLeft = position * step;
    syncScroll();
    autoScrollPosition = track.scrollLeft;
    autoScrollFraction = 0;
  }

  track.addEventListener('scroll', () => {
    // Native wheel and touch momentum keep the pause active until scrolling ends.
    if (track.scrollLeft !== autoScrollPosition) pauseAutoplay();
    syncScroll();
    autoScrollPosition = track.scrollLeft;
  }, { passive: true });
  track.addEventListener('scrollend', () => { arrowTarget = null; });
  track.addEventListener('wheel', (event) => {
    if (!event.deltaX && !event.shiftKey) return;
    arrowTarget = null;
    pauseAutoplay();
  }, { passive: true });
  track.addEventListener('pointerdown', (event) => {
    activePointer = event.pointerId;
    arrowTarget = null;
    pauseAutoplay();
  }, { passive: true });
  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, (event) => {
      if (event.pointerId !== activePointer) return;
      activePointer = null;
      pauseAutoplay();
    }, { passive: true });
  }
  carousel.querySelector('.carousel-prev').addEventListener('click', () => move(-1));
  carousel.querySelector('.carousel-next').addEventListener('click', () => move(1));
  reducedMotion.addEventListener('change', updateAutoplay);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updateAutoplay();
  }).observe(track);
  new ResizeObserver(measure).observe(track);
  measure();
}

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
  new ResizeObserver(syncHeaderHeight).observe(topbar);
  syncHeaderHeight();
}
