import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { dealSuccessRate, demoProfile, togglePreference, updateProfile } from '../src/features/account/account.mjs';

test('links the marketplace account menu to the profile and returns purchases to the catalog', async () => {
  const [home, account] = await Promise.all(
    ['index.html', 'account/index.html'].map((path) => readFile(new URL(`../src/${path}`, import.meta.url), 'utf8')),
  );

  assert.match(home, /<a class="account-menu-link" href="\/account\/">\s*Личный кабинет\s*<span class="account-menu-arrow"[^>]*><\/span>\s*<\/a>/);
  assert.match(home, /id="tab-purchases"[^>]*aria-controls="market-catalog">Покупки<\/button>/);
  assert.match(account, /<a href="\/#market-catalog">Покупки<\/a>/);
  assert.match(account, /<h1>Настройки профиля<\/h1>/);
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
  assert.equal(updated.preferences.find(({ id }) => id === 'twoFactor').enabled, true);
  assert.equal(demoProfile.preferences.find(({ id }) => id === 'publicProfile').enabled, true);
});
