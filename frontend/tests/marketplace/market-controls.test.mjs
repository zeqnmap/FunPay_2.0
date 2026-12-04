import assert from 'node:assert/strict';
import test from 'node:test';

import { connectGameCarousel } from '../../src/marketplace/scripts/game-carousel.mjs';
import { connectScrollToolbar } from '../../src/marketplace/scripts/scroll-toolbar.mjs';
import { games } from '../../src/marketplace/scripts/games.mjs';

function carouselFixture(t, prefersReducedMotion) {
  let resize;
  let intersection;
  globalThis.ResizeObserver = class {
    constructor(callback) { resize = callback; }
    observe() {}
  };
  globalThis.IntersectionObserver = class {
    constructor(callback) { intersection = callback; }
    observe() {}
  };
  globalThis.document = { activeElement: null };
  globalThis.window = new EventTarget();
  const motion = Object.assign(new EventTarget(), { matches: prefersReducedMotion });
  globalThis.matchMedia = () => motion;
  t.after(() => {
    delete globalThis.ResizeObserver;
    delete globalThis.IntersectionObserver;
    delete globalThis.document;
    delete globalThis.window;
    delete globalThis.matchMedia;
  });

  // Use three copies, just as the marketplace renders them.
  let step = 100;
  const track = Object.assign(new EventTarget(), {
    scrollLeft: 0,
    clientWidth: 690,
    matches: () => false,
    children: [...games, ...games, ...games].map(({ id }, index) => ({
      id,
      getBoundingClientRect: () => ({ left: index * step, width: step - 10 }),
    })),
    scrollTo({ left }) {
      this.scrollLeft = left;
      this.dispatchEvent(new Event('scroll'));
      this.dispatchEvent(new Event('scrollend'));
    },
  });
  const previous = new EventTarget();
  const next = new EventTarget();
  const controls = new Map([
    ['.game-cards', track], ['.carousel-prev', previous], ['.carousel-next', next],
  ]);

  let visibleRange;
  connectGameCarousel({ querySelector: (selector) => controls.get(selector) }, (range) => { visibleRange = range; });
  return {
    track, previous, next, motion,
    show: (isIntersecting) => intersection([{ isIntersecting }]),
    visibleGames: () => track.children.slice(visibleRange.first, visibleRange.first + visibleRange.count).map(({ id }) => id),
    resize(newStep, width) {
      step = newStep;
      track.clientWidth = width;
      resize();
    },
  };
}

test('game carousel loops across Fortnite and Genshin in both directions', (t) => {
  const { track, previous, next, visibleGames, resize } = carouselFixture(t, true);
  assert.deepEqual(visibleGames(), games.map(({ id }) => id));

  previous.dispatchEvent(new Event('click'));
  assert.deepEqual(visibleGames().slice(0, 2), ['fortnite', 'genshin']);
  next.dispatchEvent(new Event('click'));
  assert.equal(visibleGames()[0], 'genshin');

  for (let index = 0; index < games.length * 3; index += 1) {
    next.dispatchEvent(new Event('click'));
    assert.equal(visibleGames()[0], games[(index + 1) % games.length].id);
  }

  track.scrollLeft = 100;
  track.dispatchEvent(new Event('scroll'));
  assert.equal(track.scrollLeft, 800);
  assert.equal(visibleGames()[0], 'star-rail');

  track.scrollLeft = 1400;
  track.dispatchEvent(new Event('scroll'));
  assert.equal(track.scrollLeft, 700);
  assert.equal(visibleGames()[0], 'genshin');

  resize(120, 350);
  assert.deepEqual(visibleGames(), ['genshin', 'star-rail', 'valorant']);
});

test('autoplay advances right and resumes three seconds after the last manual movement', (t) => {
  let now = 0;
  let frame;
  globalThis.requestAnimationFrame = (callback) => {
    frame = callback;
    return 1;
  };
  globalThis.cancelAnimationFrame = () => { frame = null; };
  t.mock.method(performance, 'now', () => now);
  t.after(() => {
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  });

  const { track, previous, motion, show } = carouselFixture(t, false);
  const advance = (timestamp) => {
    now = timestamp;
    const previousPosition = track.scrollLeft;
    frame(now);
    if (track.scrollLeft !== previousPosition) track.dispatchEvent(new Event('scroll'));
  };

  assert.equal(frame, undefined);
  show(true);
  advance(0);
  advance(50);
  advance(100);
  assert.ok(track.scrollLeft > 702);

  previous.dispatchEvent(new Event('click'));
  assert.equal(track.scrollLeft, 600);
  advance(2000);
  assert.equal(track.scrollLeft, 600);

  track.scrollLeft = 580;
  track.dispatchEvent(new Event('scroll'));
  advance(4999);
  assert.equal(track.scrollLeft, 580);
  advance(5000);
  advance(5050);
  assert.ok(track.scrollLeft > 580);

  track.scrollLeft = 1224.5;
  track.dispatchEvent(new Event('scroll'));
  advance(8050);
  advance(8100);
  const wrappedPosition = track.scrollLeft;
  assert.ok(wrappedPosition > 525 && wrappedPosition < 527);
  advance(8150);
  assert.ok(track.scrollLeft > wrappedPosition);

  motion.matches = true;
  motion.dispatchEvent(new Event('change'));
  assert.equal(frame, null);
});

test('scrolling up reveals the pinned search bar on the first frame', (t) => {
  const view = Object.assign(new EventTarget(), { scrollY: 0 });
  let frame;
  let resizeHeader;
  globalThis.ResizeObserver = class {
    constructor(callback) { resizeHeader = callback; }
    observe() {}
  };
  globalThis.window = view;
  globalThis.requestAnimationFrame = (callback) => {
    frame = callback;
    return 1;
  };
  t.after(() => {
    delete globalThis.window;
    delete globalThis.requestAnimationFrame;
    delete globalThis.ResizeObserver;
  });

  let headerHeight = 68;
  const toolbarStyles = new Map();
  const toolbar = {
    parentElement: { getBoundingClientRect: () => ({ top: 110 - view.scrollY }) },
    getBoundingClientRect: () => ({ top: Math.max(110 - view.scrollY, headerHeight + 8) }),
    classList: { toggle: (name, value) => classes.set(name, value) },
    style: { setProperty: (name, value) => toolbarStyles.set(name, value) },
  };
  const topbar = { getBoundingClientRect: () => ({ height: headerHeight }) };
  const classes = new Map();
  const scrollTo = (scrollY) => {
    view.scrollY = scrollY;
    view.dispatchEvent(new Event('scroll'));
    frame();
  };

  connectScrollToolbar(toolbar, topbar);
  frame();
  assert.equal(toolbarStyles.get('--toolbar-header-height'), '68px');
  assert.equal(classes.get('toolbar-hidden'), false);
  scrollTo(20);
  assert.equal(classes.get('toolbar-hidden'), false);
  scrollTo(1000);
  assert.equal(classes.get('toolbar-hidden'), true);
  scrollTo(999);
  assert.equal(classes.get('toolbar-hidden'), false);
  scrollTo(1001);
  assert.equal(classes.get('toolbar-hidden'), true);
  scrollTo(0);
  assert.equal(classes.get('toolbar-hidden'), false);

  headerHeight = 116;
  resizeHeader();
  frame();
  assert.equal(toolbarStyles.get('--toolbar-header-height'), '116px');
});
