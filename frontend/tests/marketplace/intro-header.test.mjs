import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { introDuration } from '../../src/marketplace/scripts/intro-motion.mjs';

function element(children = {}) {
  const classes = new Set();
  return {
    classList: { add: classes.add.bind(classes), remove: classes.delete.bind(classes), contains: classes.has.bind(classes) },
    style: Object.assign({ setProperty(name, value) { this[name] = value; } }, {
      removeProperty(name) { delete this[name]; },
    }),
    querySelector: (selector) => children[selector],
    setAttribute() {},
    append() {},
    replaceChildren() {},
  };
}

test('a fresh page load animates the title in the header and unlocks its controls when finished', async () => {
  const html = await readFile(new URL('../../src/marketplace/index.html', import.meta.url), 'utf8');
  assert.match(html, /<a class="marketplace-home" href="#"[^>]*>\s*<h1 class="intro-title">Marketplace<\/h1>/);

  const title = Object.assign(element(), {
    textContent: 'Marketplace', offsetWidth: 135, offsetHeight: 32, offsetLeft: 18, offsetTop: 18,
  });
  const header = Object.assign(element({ '.intro-title': title }), { clientWidth: 1000 });
  const controls = [element(), element()];
  const topbar = Object.assign(element({ '.topbar-inner': header }), {
    offsetHeight: 68,
    querySelectorAll: () => controls,
  });
  const catalog = Object.assign(element(), { offsetTop: 36 });
  const marketplace = Object.assign(element({ '.intro-space': element(), '#market-catalog': catalog }), {
    getBoundingClientRect: () => ({ top: 68 }),
  });
  const page = { '.marketplace': marketplace, '.topbar': topbar };
  const callbacks = [];

  Object.assign(globalThis, {
    document: { querySelector: (selector) => page[selector], createElement: () => element() },
    window: Object.assign(new EventTarget(), { innerHeight: 800, scrollY: 0, location: { hash: '' } }),
    matchMedia: () => Object.assign(new EventTarget(), { matches: true }),
    requestAnimationFrame: (callback) => callbacks.push(callback),
  });

  await import('../../src/marketplace/scripts/intro.mjs');
  assert.ok(topbar.classList.contains('header-intro'));
  assert.ok(title.style.transform.startsWith('translate('));
  assert.ok(controls.every((control) => control.inert));

  callbacks.shift()(0);
  callbacks.shift()(introDuration);

  assert.equal(topbar.classList.contains('header-intro'), false);
  assert.equal(title.style.transform, undefined);
  assert.ok(controls.every((control) => !control.inert));
});
