import assert from 'node:assert/strict';
import test from 'node:test';

import { catalogReveal, letterOffset } from '../src/features/marketplace/intro-motion.mjs';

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

test('the catalog fades in while the final letters are still descending', () => {
  assert.equal(catalogReveal(0.65), 0);
  assert.ok(catalogReveal(0.8) > 0.2);
  assert.ok(catalogReveal(0.9) < catalogReveal(0.95));
  assert.ok(letterOffset(0.9, 11, 12) > 0);
  assert.equal(catalogReveal(1), 1);
});
