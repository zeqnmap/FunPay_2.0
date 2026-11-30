import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { demoProfile, togglePreference, updateProfile } from '../src/features/account/account.mjs';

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

test('toggles only the selected preference', () => {
  const updated = togglePreference(demoProfile, 'publicProfile');
  assert.equal(updated.preferences.find(({ id }) => id === 'publicProfile').enabled, false);
  assert.equal(updated.preferences.find(({ id }) => id === 'twoFactor').enabled, true);
  assert.equal(demoProfile.preferences.find(({ id }) => id === 'publicProfile').enabled, true);
});
