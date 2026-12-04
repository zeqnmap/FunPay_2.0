import assert from 'node:assert/strict';
import test from 'node:test';

import { filterOffers, receiptMethods } from '../../src/marketplace/scripts/catalog.mjs';
import { offers } from '../../src/marketplace/scripts/demo-data.mjs';
import { games } from '../../src/marketplace/scripts/games.mjs';

test('combines game, text, region and delivery', () => {
  const result = filterOffers(offers, { game: 'genshin', query: ' АККАУНТ ', region: 'EU', delivery: 'auto' });
  assert.deepEqual(result.map(({ id }) => id), [1]);
});

test('an unsupported filter combination gives an empty list', () => {
  assert.deepEqual(filterOffers(offers, { game: 'cs2', query: 'гранатам', delivery: 'auto' }), []);
});

test('sorts in both directions without changing the source order', () => {
  const filters = { game: 'genshin', query: 'героев 5★' };
  assert.deepEqual(filterOffers(offers, { ...filters, sort: 'price-asc' }).map(({ id }) => id), [3, 2, 1]);
  assert.deepEqual(filterOffers(offers, { ...filters, sort: 'price-desc' }).map(({ id }) => id), [1, 2, 3]);
  assert.deepEqual(filterOffers(offers, filters).map(({ id }) => id), [1, 2, 3]);
});

test('every game has 18 distinct demo offers and IDs are unique across games', () => {
  assert.equal(offers.length, games.length * 18);
  assert.equal(new Set(offers.map(({ id }) => id)).size, offers.length);

  for (const { id } of games) {
    const gameOffers = filterOffers(offers, { game: id, query: '' });
    assert.equal(gameOffers.length, 18, id);
    assert.equal(new Set(gameOffers.map(({ title }) => title)).size, 18, id);
  }
});

test('every demo offer has a receipt method and all supported options are represented', () => {
  const methods = new Set(offers.map(({ receiptMethod }) => receiptMethod));
  assert.deepEqual(methods, new Set(receiptMethods.keys()));
});
