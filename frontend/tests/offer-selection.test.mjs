import assert from 'node:assert/strict';
import test from 'node:test';

class Element extends EventTarget {
  children = [];
  descendants = new Map();
  attributes = new Map();
  classList = { toggle() {} };
  dataset = {};
  value = '';

  setAttribute(name, value) { this.attributes.set(name, value); }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  querySelector(selector) {
    if (!this.descendants.has(selector)) this.descendants.set(selector, new Element());
    return this.descendants.get(selector);
  }
  querySelectorAll(selector) {
    assert.equal(selector, '.offer');
    return this.children.map((child) => child.querySelector('button'));
  }
}

test('the product panel starts closed, toggles on click, and closes when the selection is filtered out', async (t) => {
  const page = new Element();
  for (const selector of ['#offer-template', '#details-template']) {
    page.querySelector(selector).content = { cloneNode: () => new Element() };
  }
  t.after(() => { delete globalThis.document; });
  globalThis.document = {
    querySelector: (selector) => page.querySelector(selector),
    createElement: () => new Element(),
  };

  await import('../src/features/marketplace/page.mjs');

  const panel = page.querySelector('#offer-panel');
  const list = page.querySelector('#offers');
  const [first, second] = list.querySelectorAll('.offer');
  assert.equal(panel.inert, true);
  assert.equal(first.attributes.get('aria-pressed'), 'false');

  first.dispatchEvent(new Event('click'));
  assert.equal(panel.inert, false);
  assert.equal(first.attributes.get('aria-pressed'), 'true');

  second.dispatchEvent(new Event('click'));
  assert.equal(first.attributes.get('aria-pressed'), 'false');
  assert.equal(second.attributes.get('aria-pressed'), 'true');
  assert.equal(panel.inert, false);

  second.dispatchEvent(new Event('click'));
  assert.equal(panel.inert, true);
  assert.equal(page.querySelector('#offer-details').children.length, 1);
  assert.equal(second.attributes.get('aria-pressed'), 'false');

  first.dispatchEvent(new Event('click'));
  const search = page.querySelector('#offer-search');
  search.value = 'несуществующее предложение';
  search.dispatchEvent(new Event('input'));
  assert.equal(panel.inert, true);
  assert.equal(list.children.length, 0);
});
