import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { demoProfile, togglePreference, updateProfile } from '../src/features/account/account.mjs';

test('links the marketplace, profile and sales on the same origin', async () => {
  const [home, account] = await Promise.all(
    ['index.html', 'account/index.html'].map((path) => readFile(new URL(`../src/${path}`, import.meta.url), 'utf8')),
  );

  assert.match(home, /<a class="account-menu-link" href="\/account\/">\s*Личный кабинет\s*<span class="account-menu-arrow"[^>]*><\/span>\s*<\/a>/);
  assert.match(home, /<a href="\/account\/#sales">Панель продавца<\/a>/);
  assert.match(home, /id="market-catalog"/);
  assert.match(account, /<a href="\/#market-catalog">Покупки<\/a>/);
  assert.match(account, /id="nav-sales" href="\/account\/#sales">Панель продавца<\/a>/);
  assert.match(account, /<h1>Настройки профиля<\/h1>/);
  assert.match(account, /class="account-menu-link" href="#profile"/);
  assert.match(account, /<h1 id="seller-heading">Панель продавца<\/h1>/);
  assert.match(account, /aria-label="Продавцу">\s*<a href="#sales" class="sidebar-link">/);
  assert.match(account, /href="#listings" class="sidebar-link"/);
  assert.doesNotMatch(account, /id="(?:profile|sales|listings)"/);
});

test('switches between profile, seller dashboard and listings in one account', async (t) => {
  const elements = new Map();
  const get = (selector) => {
    if (!elements.has(selector)) {
      elements.set(selector, Object.assign(new EventTarget(), {
        dataset: {},
        children: [],
        attributes: new Map(),
        classList: { toggle() {} },
        style: {},
        value: '',
        setAttribute(name, value) { this.attributes.set(name, value); },
        removeAttribute(name) { this.attributes.delete(name); },
        replaceChildren() {},
      }));
    }
    return elements.get(selector);
  };
  get('#listing-search').value = 'нет такого объявления';
  get('#sales-period').value = 'week';
  const drawingMethods = ['scale', 'beginPath', 'moveTo', 'lineTo', 'stroke', 'closePath', 'fill'];
  const chartContext = Object.fromEntries(drawingMethods.map((method) => [method, () => {}]));
  chartContext.createLinearGradient = () => ({ addColorStop() {} });
  get('#earnings-chart').getBoundingClientRect = () => ({ width: 300, height: 100 });
  get('#earnings-chart').getContext = () => chartContext;
  const scrolls = [];
  let created = 0;
  globalThis.document = { querySelector: get, querySelectorAll: () => [], createElement: () => get(`created-${created++}`) };
  globalThis.window = Object.assign(new EventTarget(), {
    location: { hash: '' },
    scrollTo: (options) => scrolls.push(options.top),
  });
  t.after(() => {
    delete globalThis.document;
    delete globalThis.window;
  });

  await import('../src/features/account/page.mjs');
  const current = (hash) => get(`.sidebar-link[href="${hash}"]`).attributes.has('aria-current');
  const show = (hash) => {
    window.location.hash = hash;
    window.dispatchEvent(new Event('hashchange'));
  };
  assert.equal(get('#profile-view').hidden, false);
  assert.equal(current('#profile'), true);
  show('#profile');
  assert.deepEqual(scrolls, []);

  show('#sales');
  assert.equal(get('#profile-view').hidden, true);
  assert.equal(get('#sales-view').hidden, false);
  assert.equal(get('#seller-heading').textContent, 'Панель продавца');
  assert.equal(get('#sales-overview').hidden, false);
  assert.equal(current('#sales'), true);
  assert.equal(current('#profile'), false);
  show('#sales');
  assert.deepEqual(scrolls, [0]);

  show('#listings');
  assert.equal(get('#profile-view').hidden, true);
  assert.equal(get('#sales-view').hidden, false);
  assert.equal(get('#sales-view').dataset.view, 'listings');
  assert.equal(get('#seller-heading').textContent, 'Мои объявления');
  assert.equal(get('#sales-overview').hidden, true);
  assert.equal(get('#sales-activity').hidden, true);
  assert.equal(get('#sales-empty').hidden, false);
  assert.equal(get('#nav-sales').attributes.has('aria-current'), false);
  assert.equal(current('#listings'), true);
  assert.equal(current('#sales'), false);

  show('#profile');
  assert.equal(get('#profile-view').hidden, false);
  assert.equal(get('#sales-view').hidden, true);
  assert.equal(current('#profile'), true);
  assert.equal(current('#listings'), false);
  show('#profile');
  assert.deepEqual(scrolls, [0, 0, 0]);
});

test('updates profile fields without changing the source profile', () => {
  const updated = updateProfile(demoProfile, { name: 'Мария Ковалева', handle: '@maria.games' });
  assert.equal(updated.name, 'Мария Ковалева');
  assert.equal(updated.handle, '@maria.games');
  assert.equal(demoProfile.name, 'Алексей Шевцов');
});

test('toggles only the selected preference', () => {
  const updated = togglePreference(demoProfile, 'publicProfile');
  assert.equal(updated.preferences.find(({ id }) => id === 'publicProfile').enabled, false);
  assert.equal(updated.preferences.find(({ id }) => id === 'twoFactor').enabled, true);
  assert.equal(demoProfile.preferences.find(({ id }) => id === 'publicProfile').enabled, true);
});
