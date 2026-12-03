import assert from 'node:assert/strict';
import test from 'node:test';

import { demoPurchases } from '../../src/account/scripts/purchases/demo-data.mjs';
import { confirmPurchase, filterPurchases } from '../../src/account/scripts/purchases/purchases.mjs';

test('sorts purchases newest first without changing the source order', () => {
  const oldestFirst = [...demoPurchases].reverse();
  assert.deepEqual(filterPurchases(oldestFirst, 'all', ''), demoPurchases);
  assert.equal(oldestFirst[0].id, 'FP-1028');
});

test('combines status filters with searches by title, seller and order number', () => {
  const resultIds = (group, query) => filterPurchases(demoPurchases, group, query).map(({ id }) => id);
  assert.deepEqual(resultIds('active', ''), ['FP-1048', 'FP-1045']);
  assert.deepEqual(resultIds('completed', 'PIXELMARKET Dota'), ['FP-1034']);
  assert.deepEqual(resultIds('active', ' №FP–1048 '), ['FP-1048']);
  assert.deepEqual(resultIds('active', 'fp1048'), ['FP-1048']);
  assert.deepEqual(resultIds('cancelled', '1048'), []);
  assert.deepEqual(resultIds('all', ' '), demoPurchases.map(({ id }) => id));
});

test('confirms only the selected delivered order and updates the filtered history', () => {
  const confirmed = confirmPurchase(demoPurchases, 'FP-1048');
  assert.equal(demoPurchases[0].status, 'delivered');
  assert.equal(confirmed[0].status, 'completed');
  assert.equal(confirmed[1], demoPurchases[1]);
  assert.deepEqual(filterPurchases(confirmed, 'active', '').map(({ id }) => id), ['FP-1045']);
  assert.equal(filterPurchases(confirmed, 'completed', '1048')[0], confirmed[0]);
  assert.deepEqual(confirmPurchase(confirmed, 'FP-1048'), confirmed);
  assert.deepEqual(confirmPurchase(demoPurchases, 'FP-1045'), demoPurchases);
  assert.deepEqual(confirmPurchase(demoPurchases, 'FP-1028'), demoPurchases);
  assert.deepEqual(confirmPurchase(demoPurchases, 'FP-0000'), demoPurchases);
});
