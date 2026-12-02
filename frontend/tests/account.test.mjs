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
  assert.match(account, /<h1 id="seller-heading">Панель продавца<\/h1>/);
  assert.match(account, /href="#listings" class="sidebar-link"/);
  assert.doesNotMatch(account, /id="listings"/);
});

test('opening listings from the account shows the table at the top without sales analytics', async (t) => {
  const elements = new Map();
  const get = (selector) => {
    if (!elements.has(selector)) {
      elements.set(selector, Object.assign(new EventTarget(), {
        dataset: {},
        children: [],
        attributes: new Map(),
        classList: { toggle() {} },
        value: '',
        setAttribute(name, value) { this.attributes.set(name, value); },
        removeAttribute(name) { this.attributes.delete(name); },
        replaceChildren() {},
      }));
    }
    return elements.get(selector);
  };
  get('#listing-search').value = 'нет такого объявления';
  const scrolls = [];
  globalThis.document = { querySelector: get, querySelectorAll: () => [] };
  globalThis.window = Object.assign(new EventTarget(), {
    location: { hash: '#profile' },
    scrollTo: (options) => scrolls.push(options.top),
  });
  t.after(() => {
    delete globalThis.document;
    delete globalThis.window;
  });

  await import('../src/features/account/page.mjs');
  assert.equal(get('#profile').hidden, false);

  window.location.hash = '#listings';
  window.dispatchEvent(new Event('hashchange'));
  assert.equal(get('#profile').hidden, true);
  assert.equal(get('#sales-view').hidden, false);
  assert.equal(get('#sales-view').dataset.view, 'listings');
  assert.equal(get('#seller-heading').textContent, 'Мои объявления');
  assert.equal(get('#sales-overview').hidden, true);
  assert.equal(get('#sales-activity').hidden, true);
  assert.equal(get('#sales-empty').hidden, false);
  assert.equal(get('#nav-sales').attributes.has('aria-current'), false);
  assert.deepEqual(scrolls, [0]);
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
