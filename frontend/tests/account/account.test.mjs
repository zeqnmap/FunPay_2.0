import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { dealSuccessRate, demoProfile, togglePreference, updateProfile } from '../../src/account/scripts/account.mjs';

test('links the marketplace to the shared account overview and its sections', async () => {
  const [home, account] = await Promise.all(
    ['marketplace/index.html', 'account/index.html'].map((path) => readFile(new URL(`../../src/${path}`, import.meta.url), 'utf8')),
  );

  assert.match(home, /<a class="account-menu-link" href="\/account\/">\s*Личный кабинет\s*<span class="account-menu-arrow"[^>]*><\/span>\s*<\/a>/);
  const accountMenu = home.match(/<nav class="account-menu"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.deepEqual([...accountMenu.matchAll(/href="([^"]+)"/g)].map((match) => match[1]), [
    '/account/', '/account/#profile', '/account/#purchases', '/account/#wallet', '/account/#settings', '/account/#support',
  ]);
  const cabinetMenu = account.match(/<nav class="account-menu"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.equal(cabinetMenu, accountMenu.replace('href="/account/"', 'href="#overview"').replaceAll('href="/account/#', 'href="#'));
  assert.match(home, /<a href="\/account\/">Кабинет<\/a>/);
  assert.match(home, /id="market-catalog"/);
  assert.match(account, /<a href="\/#market-catalog">Покупки<\/a>/);
  assert.match(account, /<a href="#overview" aria-current="page">Кабинет<\/a>/);
  assert.match(account, /<h1>Профиль<\/h1>/);
  assert.match(account, /<main id="settings-view"[^>]*>\s*<header class="page-heading"><h1>Настройки<\/h1>/);
  const settingsView = account.match(/<main id="settings-view"[^>]*>([\s\S]*?)<\/main>/)[1];
  assert.doesNotMatch(settingsView, /id="avatar-(?:choose|file|remove)"/);
  assert.match(account, /<fieldset id="profile-fields"[^>]*>[\s\S]*?id="avatar-file"[^>]*>[\s\S]*?<\/fieldset>/);
  const profileView = account.match(/<main id="profile-view"[^>]*>([\s\S]*?)<\/main>/)[1];
  assert.deepEqual(
    [...profileView.matchAll(/href="#settings" data-settings-editor="([^"]+)"/g)].map((match) => match[1]),
    ['settings-email', 'settings-password', 'settings-phone'],
  );
  const sidebar = account.match(/<aside class="sidebar"[^>]*>([\s\S]*?)<\/aside>/)[1];
  assert.match(sidebar, /aria-label="Быстрый доступ">\s*<a href="#settings"[^>]*>[^\n]*Настройки<\/a>/);
  assert.doesNotMatch(sidebar, /href="#games"|Кабинет продавца|24 завершённые сделки/);
  assert.match(account, /<span data-deal-count>/);
  assert.match(account, /data-deal-rate data-level="low"/);
  assert.match(account, /class="account-menu-link" href="#overview"/);
  assert.match(account, /<h1>Личный кабинет<\/h1>/);
  const overview = account.match(/<main id="overview-view"[^>]*>([\s\S]*?)<\/main>/)[1];
  for (const destination of ['/#market-catalog', '#purchases', '#listings', '#sales', '#wallet', '#profile']) {
    assert.ok(overview.includes(`href="${destination}"`), `Missing overview link to ${destination}`);
  }
  assert.match(account, /<h1>Мои покупки<\/h1>/);
  assert.match(account, /<main id="wallet-view" class="content" hidden>\s*<header class="page-heading">\s*<h1>Баланс<\/h1>/);
  assert.match(account, /<h1 id="seller-heading">Мои продажи<\/h1>/);
  assert.match(account, /id="sales-feedback"[^>]*><\/p>\s*<section id="sales-overview"/);
  assert.match(account, /aria-label="Продавцу">\s*<a href="#sales" class="sidebar-link">/);
  assert.match(account, /href="#listings" class="sidebar-link"/);
  assert.doesNotMatch(account, /id="(?:overview|profile|purchases|sales|listings|wallet)"/);
});

test('opens the shared overview and switches account sections without scrolling on repeat clicks', async (t) => {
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
  const statistic = get('sales statistic');
  globalThis.document = {
    querySelector: get,
    querySelectorAll: (selector) => selector === '[data-sales-only]' ? [statistic] : [],
    createElement: () => get(`created-${created++}`),
  };
  globalThis.window = Object.assign(new EventTarget(), {
    location: { hash: '' },
    scrollTo: (options) => scrolls.push(options.top),
  });
  t.after(() => {
    delete globalThis.document;
    delete globalThis.window;
  });

  await import('../../src/account/scripts/page.mjs');
  const current = (hash) => get(`.sidebar-link[href="${hash}"]`).attributes.has('aria-current');
  const show = (hash) => {
    window.location.hash = hash;
    window.dispatchEvent(new Event('hashchange'));
  };
  assert.equal(get('#overview-view').hidden, false);
  assert.match(get('#overview-balance').textContent, /8\s460\s₽/);
  assert.equal(get('#profile-view').hidden, true);
  assert.equal(current('#overview'), true);
  show('#overview');
  assert.deepEqual(scrolls, []);

  show('#purchases');
  assert.equal(get('#purchases-view').hidden, false);
  assert.equal(current('#purchases'), true);
  assert.equal(get('#overview-view').hidden, true);
  assert.equal(get('#sales-view').hidden, true);

  show('#sales');
  assert.equal(get('#profile-view').hidden, true);
  assert.equal(get('#sales-view').hidden, false);
  assert.equal(get('#purchases-view').hidden, true);
  assert.equal(get('#seller-heading').textContent, 'Мои продажи');
  assert.equal(get('#sales-overview').hidden, false);
  assert.equal(statistic.hidden, false);
  assert.equal(current('#sales'), true);
  assert.equal(current('#profile'), false);
  show('#sales');
  assert.deepEqual(scrolls, [0, 0]);

  show('#listings');
  assert.equal(get('#profile-view').hidden, true);
  assert.equal(get('#sales-view').hidden, false);
  assert.equal(get('#sales-view').dataset.view, 'listings');
  assert.equal(get('#seller-heading').textContent, 'Мои объявления');
  assert.equal(get('#sales-overview').hidden, true);
  assert.equal(get('#sales-activity').hidden, true);
  assert.equal(get('#sales-empty').hidden, false);
  assert.equal(current('#listings'), true);
  assert.equal(current('#sales'), false);

  show('#wallet');
  assert.equal(current('#wallet'), true);
  assert.equal(get('#wallet-view').hidden, false);
  assert.equal(get('#sales-view').hidden, true);
  assert.match(get('#sales-balance').textContent, /8\s460\s₽/);
  assert.equal(get('#sales-balance').textContent, get('#overview-balance').textContent);

  show('#profile');
  assert.equal(get('#profile-view').hidden, false);
  assert.equal(get('#wallet-view').hidden, true);
  assert.equal(get('[data-deal-count]').textContent, '24/100');
  assert.equal(get('[data-deal-rate]').textContent, '24%');
  assert.equal(get('[data-deal-rate]').dataset.level, 'low');
  assert.equal(get('#sales-view').hidden, true);
  assert.equal(current('#profile'), true);
  assert.equal(current('#listings'), false);
  show('#profile');
  assert.deepEqual(scrolls, [0, 0, 0, 0, 0]);

  show('#settings');
  assert.equal(get('#settings-view').hidden, false);
  assert.equal(get('#profile-view').hidden, true);
  assert.equal(current('#settings'), true);
  assert.equal(current('#profile'), false);
});

test('updates profile fields without changing the source profile', () => {
  const updated = updateProfile(demoProfile, { name: 'Мария Ковалева', handle: '@maria.games' });
  assert.equal(updated.name, 'Мария Ковалева');
  assert.equal(updated.handle, '@maria.games');
  assert.equal(demoProfile.name, 'Алексей Шевцов');
});

test('calculates the deal success rate and uses inclusive thresholds at 40 and 80 percent', () => {
  assert.deepEqual(dealSuccessRate(demoProfile.deals), { percent: 24, level: 'low' });
  assert.deepEqual(dealSuccessRate({ successful: 0, total: 100 }), { percent: 0, level: 'low' });
  assert.deepEqual(dealSuccessRate({ successful: 399, total: 1000 }), { percent: 39, level: 'low' });
  assert.deepEqual(dealSuccessRate({ successful: 40, total: 100 }), { percent: 40, level: 'medium' });
  assert.deepEqual(dealSuccessRate({ successful: 799, total: 1000 }), { percent: 79, level: 'medium' });
  assert.deepEqual(dealSuccessRate({ successful: 80, total: 100 }), { percent: 80, level: 'high' });
  assert.deepEqual(dealSuccessRate({ successful: 100, total: 100 }), { percent: 100, level: 'high' });
  assert.deepEqual(dealSuccessRate({ successful: 0, total: 0 }), { percent: 0, level: 'low' });
});

test('toggles only the selected preference', () => {
  const updated = togglePreference(demoProfile, 'publicProfile');
  assert.equal(updated.preferences.find(({ id }) => id === 'publicProfile').enabled, false);
  assert.equal(updated.preferences.find(({ id }) => id === 'emailNotifications').enabled, true);
  assert.equal(demoProfile.preferences.find(({ id }) => id === 'publicProfile').enabled, true);
});
