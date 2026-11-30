import assert from 'node:assert/strict';
import test from 'node:test';

import { demoProfile, togglePreference, updateProfile } from '../src/features/account/account.mjs';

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
