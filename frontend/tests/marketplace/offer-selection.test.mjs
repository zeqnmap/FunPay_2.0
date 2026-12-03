import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

class Element extends EventTarget {
  children = [];
  descendants = new Map();
  attributes = new Map();
  classList = { toggle() {} };
  dataset = {};
  value = '';
  scrollCalls = 0;
  animations = [];

  setAttribute(name, value) { this.attributes.set(name, value); }
  scrollIntoView() { this.scrollCalls += 1; }
  animate(keyframes, options) {
    this.animations.push({ keyframes, options });
    return { cancel() {} };
  }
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
  let reducedMotion = false;
  globalThis.matchMedia = (query) => ({ matches: query === '(prefers-reduced-motion: reduce)' ? reducedMotion : narrowScreen });
  t.after(() => {
    delete globalThis.document;
    delete globalThis.matchMedia;
  });
  globalThis.document = {
    querySelector: (selector) => page.querySelector(selector),
    createElement: () => new Element(),
  };

  await import('../../src/marketplace/scripts/page.mjs');

  const panel = page.querySelector('#offer-panel');
  const list = page.querySelector('#offers');
  const [first, second, third, service] = list.querySelectorAll('.offer');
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
  assert.equal(detailContent.querySelector('#offer-title').textContent, 'Игровой аккаунт');
  assert.equal(detailContent.querySelector('#offer-context').textContent, 'Genshin Impact');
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

  third.dispatchEvent(new Event('click'));
  const [accountDetails] = page.querySelector('#offer-details').children;
  assert.equal(accountDetails.querySelector('#offer-title').textContent, 'Игровой аккаунт');
  assert.doesNotMatch(accountDetails.querySelector('.detail-description p').textContent, /геро|ранг|5★/iu);
  assert.match(accountDetails.querySelector('.detail-cover img').src, /game-covers\/genshin\.webp$/);
  assert.match(accountDetails.querySelector('.detail-price strong').textContent, /3\s490\s₽/);
  assert.equal(accountDetails.querySelector('.detail-region').textContent, 'Азия');
  assert.equal(accountDetails.querySelector('.detail-delivery').textContent, 'Автовыдача');
  assert.equal(accountDetails.querySelector('.detail-receipt').textContent, 'Вход в аккаунт');
  accountDetails.querySelector('.buy').dispatchEvent(new Event('click'));
  assert.match(accountDetails.querySelector('.purchase-feedback').textContent, /демонстрация/);

  service.dispatchEvent(new Event('click'));
  const [serviceDetails] = page.querySelector('#offer-details').children;
  assert.equal(serviceDetails.querySelector('#offer-title').textContent, 'Помощь с Витой Бездной');
  assert.equal(serviceDetails.querySelector('.detail-receipt').textContent, 'Совместная сессия');

  const gameCards = page.querySelector('#game-cards').children;
  for (const [game, label] of [['valorant', 'Valorant'], ['cs2', 'Counter-Strike 2'], ['fortnite', 'Fortnite']]) {
    const gameCard = gameCards.find(({ dataset }) => dataset.game === game);
    gameCard.dispatchEvent(new Event('click'));
    assert.equal(gameCard.animations.length, 1);
    assert.deepEqual(gameCard.animations[0].keyframes.map(({ transform }) => transform), [
      'translateY(0)', 'translateY(-20%)', 'translateY(0)',
    ]);
    const [offer] = list.querySelectorAll('.offer');
    offer.dispatchEvent(new Event('click'));
    const [details] = page.querySelector('#offer-details').children;
    assert.equal(details.querySelector('#offer-context').textContent, label);
    assert.equal(details.querySelector('#offer-title').textContent, list.children[0].querySelector('.offer-title').textContent);
  }

  const [, giftCard] = list.querySelectorAll('.offer');
  giftCard.dispatchEvent(new Event('click'));
  const [giftDetails] = page.querySelector('#offer-details').children;
  assert.equal(giftDetails.querySelector('#offer-title').textContent, 'Подарочная карта Fortnite');
  assert.equal(giftDetails.querySelector('.detail-receipt').textContent, 'Подарочная карта');
  assert.equal(giftDetails.querySelector('.detail-delivery').textContent, 'Автовыдача');

  const html = await readFile(new URL('../../src/marketplace/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /detail-highlights/);
  assert.match(html, /<dt>Способ получения<\/dt><dd class="detail-receipt">/);
  const search = page.querySelector('#offer-search');
  search.value = 'несуществующее предложение';
  search.dispatchEvent(new Event('input'));
  assert.equal(panel.inert, true);
  assert.equal(list.children.length, 0);

  const fortnite = gameCards.find(({ dataset }) => dataset.game === 'fortnite');
  fortnite.dispatchEvent(new Event('click'));
  assert.equal(fortnite.animations.length, 1);
  reducedMotion = true;
  fortnite.dispatchEvent(new Event('click'));
  assert.equal(fortnite.animations.length, 1);
  assert.equal(fortnite.attributes.get('aria-pressed'), 'true');
});
