import assert from 'node:assert/strict';
import test from 'node:test';

import { imageFileError as avatarFileError } from '../../src/shared/scripts/image-file.mjs';
import { passwordError } from '../../src/account/scripts/settings/model.mjs';

test('validates avatar types and the size boundary', () => {
  const maxBytes = 5 * 1024 * 1024;
  assert.equal(avatarFileError({ type: 'image/png', size: maxBytes }), '');
  assert.equal(avatarFileError({ type: 'image/jpeg', size: 12 }), '');
  assert.equal(avatarFileError({ type: 'image/webp', size: 12 }), '');
  assert.match(avatarFileError({ type: 'image/png', size: maxBytes + 1 }), /5 МБ/);
  assert.match(avatarFileError({ type: 'image/png', size: 0 }), /непустое/);
  assert.match(avatarFileError({ type: 'image/svg+xml', size: 12 }), /JPG, PNG или WebP/);
});

test('accepts a matching demo password and rejects invalid confirmation and length', () => {
  assert.equal(passwordError('demo5678', 'demo5678'), '');
  assert.match(passwordError('demo5678', 'demo1234'), /не совпадают/);
  assert.match(passwordError('small', 'small'), /8 до 80/);
  assert.match(passwordError('x'.repeat(81), 'x'.repeat(81)), /8 до 80/);
});
