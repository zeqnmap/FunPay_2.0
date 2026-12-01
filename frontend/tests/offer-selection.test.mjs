import assert from 'node:assert/strict';
import test from 'node:test';

class Element extends EventTarget {
  children = [];
  descendants = new Map();
  attributes = new Map();
  classList = { toggle() {} };
  dataset = {};
  value = '';
  scrollCalls = 0;

  setAttribute(name, value) { this.attributes.set(name, value); }
  scrollIntoView() { this.scrollCalls += 1; }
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

test('offer cards show product data and open the same details panel on desktop and mobile', async (t) => {
  const page = new Element();
  for (const selector of ['#offer-template', '#details-template']) {
    page.querySelector(selector).content = { cloneNode: () => new Element() };
  }
  let narrowScreen = false;
  globalThis.matchMedia = () => ({ matches: narrowScreen });
  t.after(() => {
    delete globalThis.document;
    delete globalThis.matchMedia;
  });
  globalThis.document = {
    querySelector: (selector) => page.querySelector(selector),
    createElement: () => new Element(),
  };

  await import('../src/features/marketplace/page.mjs');

  const panel = page.querySelector('#offer-panel');
  const list = page.querySelector('#offers');
  const [first, second] = list.querySelectorAll('.offer');
  const [firstCard] = list.children;
  assert.match(firstCard.querySelector('img').src, /game-covers\/genshin\.webp$/);
  assert.match(firstCard.querySelector('.offer-title').textContent, /AR 60/);
  assert.match(firstCard.querySelector('.offer-price').textContent, /8\s990\s₽/);
  assert.equal(firstCard.querySelector('.offer-meta').textContent, 'Европа · Автовыдача');
  assert.equal(panel.inert, true);
  assert.equal(first.attributes.get('aria-pressed'), 'false');

  first.dispatchEvent(new Event('click'));
  assert.equal(panel.inert, false);
  assert.equal(first.attributes.get('aria-pressed'), 'true');
  const [detailContent] = page.querySelector('#offer-details').children;
  assert.equal(detailContent.querySelector('#offer-title').textContent, firstCard.querySelector('.offer-title').textContent);
  assert.equal(panel.scrollCalls, 0);

  narrowScreen = true;
  second.dispatchEvent(new Event('click'));
  assert.equal(first.attributes.get('aria-pressed'), 'false');
  assert.equal(second.attributes.get('aria-pressed'), 'true');
  assert.equal(panel.inert, false);
  assert.equal(panel.scrollCalls, 1);

  second.dispatchEvent(new Event('click'));
  assert.equal(panel.inert, true);
  assert.equal(page.querySelector('#offer-details').children.length, 1);
  assert.equal(second.attributes.get('aria-pressed'), 'false');
  assert.equal(panel.scrollCalls, 1);

  first.dispatchEvent(new Event('click'));
  const search = page.querySelector('#offer-search');
  search.value = 'несуществующее предложение';
  search.dispatchEvent(new Event('input'));
  assert.equal(panel.inert, true);
  assert.equal(list.children.length, 0);
});
