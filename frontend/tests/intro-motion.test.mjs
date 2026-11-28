import assert from 'node:assert/strict';
import test from 'node:test';

import { catalogPreview, letterOffset } from '../src/features/marketplace/intro-motion.mjs';

test('all letters start above the mask and end on the same baseline', () => {
  for (let index = 0; index < 12; index += 1) {
    assert.ok(letterOffset(0, index, 12) >= 100);
    assert.equal(letterOffset(1, index, 12), 0);
  }
});

test('the reveal staggers letters in reading order and follows scroll in both directions', () => {
  const middle = letterOffset(0.5, 4, 12);
  assert.ok(letterOffset(0.5, 0, 12) < middle);
  assert.ok(middle < letterOffset(0.5, 11, 12));
  assert.ok(letterOffset(0.4, 4, 12) > middle);
  assert.ok(letterOffset(0.6, 4, 12) < middle);
});

test('the catalog starts opening with the first letter and finishes with the last', () => {
  const initial = catalogPreview(0, 300);
  const early = catalogPreview(0.1, 300);

  assert.deepEqual(initial, { offset: 300, opacity: 0.46 });
  assert.ok(early.offset < initial.offset);
  assert.ok(early.opacity > initial.opacity);
  assert.ok(letterOffset(0.1, 0, 12) < letterOffset(0, 0, 12));
  assert.ok(letterOffset(0.9, 11, 12) > 0);
  assert.deepEqual(catalogPreview(1, 300), { offset: 0, opacity: 1 });
});
