import assert from 'node:assert/strict';
import test from 'node:test';

import { filterOffers, visibleGameCards } from '../src/features/marketplace/catalog.mjs';
import { games, offers } from '../src/features/marketplace/demo-data.mjs';

test('combines game, text, region and delivery', () => {
  const result = filterOffers(offers, { game: 'genshin', query: ' АККАУНТ ', region: 'EU', delivery: 'auto' });
  assert.deepEqual(result.map(({ id }) => id), [1]);
});

test('an unsupported filter combination gives an empty list', () => {
  assert.deepEqual(filterOffers(offers, { game: 'cs2', query: '', delivery: 'auto' }), []);
});

test('sorts in both directions without changing the source order', () => {
  const filters = { game: 'genshin', query: '' };
  assert.deepEqual(filterOffers(offers, { ...filters, sort: 'price-asc' }).map(({ id }) => id), [5, 4, 3, 2, 1]);
  assert.deepEqual(filterOffers(offers, { ...filters, sort: 'price-desc' }).map(({ id }) => id), [1, 2, 3, 4, 5]);
  assert.deepEqual(offers.slice(0, 5).map(({ id }) => id), [1, 2, 3, 4, 5]);
});

test('each closed panel reveals its adjacent game card', () => {
  const bothOpen = visibleGameCards(games, { catalogOpen: true, offerOpen: true });
  const leftClosed = visibleGameCards(games, { catalogOpen: false, offerOpen: true });
  const rightClosed = visibleGameCards(games, { catalogOpen: true, offerOpen: false });
  const bothClosed = visibleGameCards(games, { catalogOpen: false, offerOpen: false });

  assert.equal(bothOpen.size, 5);
  assert.deepEqual([...leftClosed.difference(bothOpen)], ['minecraft']);
  assert.deepEqual([...rightClosed.difference(bothOpen)], ['fortnite']);
  assert.equal(bothClosed.size, 7);
});

test('opening both panels keeps a selected extra game within the five visible cards', () => {
  const visible = visibleGameCards(games, { catalogOpen: true, offerOpen: true, activeGame: 'fortnite' });
  assert.equal(visible.size, 5);
  assert.ok(visible.has('fortnite'));
  assert.ok(visible.has('genshin'));
  assert.ok(!visible.has('minecraft'));
});
