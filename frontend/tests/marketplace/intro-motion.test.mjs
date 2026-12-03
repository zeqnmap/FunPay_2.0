import assert from 'node:assert/strict';
import test from 'node:test';

import { catalogPreview, foldProgress, foldStart, introDuration, letterOffset, openingDuration, openingProgress } from '../../src/marketplace/scripts/intro-motion.mjs';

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

test('automatic opening moves from hidden to complete on one timeline', () => {
  assert.equal(openingProgress(0), 0);
  assert.ok(openingProgress(250) > 0);
  assert.ok(openingProgress(750) > openingProgress(250));
  assert.ok(openingProgress(1100) < 1);
  assert.equal(openingProgress(1150), 1);
  assert.equal(openingProgress(2000), 1);
});

test('folding begins while the last letter is still finishing its reveal', () => {
  const progress = openingProgress(foldStart);
  assert.ok(foldStart < openingDuration);
  assert.ok(letterOffset(progress, 11, 12) > 0);
  assert.equal(letterOffset(openingProgress(openingDuration), 11, 12), 0);
});

test('the fold is already in motion when reveal finishes and settles only once', () => {
  assert.equal(foldProgress(foldStart), 0);
  assert.ok(foldProgress(openingDuration - 1) > 0);
  assert.ok(foldProgress(openingDuration + 1) > foldProgress(openingDuration - 1));
  assert.ok(foldProgress(introDuration - 100) < 1);
  assert.equal(foldProgress(introDuration), 1);
});
