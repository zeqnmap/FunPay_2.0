import assert from 'node:assert/strict';
import test from 'node:test';
import { sellerListings, filterSellerListings, removeListing, updateListingStatus } from '../../src/account/scripts/listings/seller-listings.mjs';

import { demoListings } from '../../src/account/scripts/listings/demo-data.mjs';
import { filterListings, formatListingPrice, promoteListings } from '../../src/account/scripts/listings/listings.mjs';

test('combines category and case-insensitive search', () => {
  assert.deepEqual(filterListings(demoListings, ' КОД ', 'Цифровые товары').map(({ id }) => id), [3]);
});

test('returns all or no matches when appropriate', () => {
  assert.deepEqual(filterListings(demoListings, '', ''), demoListings);
  assert.deepEqual(filterListings(demoListings, 'Steam', 'Подписки'), []);
});

test('only marks selected listings and preserves the original records', () => {
  const timestamp = '2026-11-27T12:00:00Z';
  const result = promoteListings(demoListings, new Set([1, 3, 999]), timestamp);
  assert.deepEqual(result.filter(({ promotedAt }) => promotedAt === timestamp).map(({ id }) => id), [1, 3]);
  assert.ok(demoListings.every(({ promotedAt }) => promotedAt === undefined));
});

test('empty selection leaves listings unchanged', () => {
  assert.deepEqual(promoteListings(demoListings, new Set(), '2026-11-27T12:00:00Z'), demoListings);
});

test('formats whole and fractional listing prices', () => {
  assert.match(formatListingPrice(499.50), /^499,50\s₽$/);
  assert.match(formatListingPrice(499), /^499\s₽$/);
});

test('filters seller listings by a case-insensitive query and status', () => {
  assert.deepEqual(filterSellerListings(sellerListings, ' XBOX ', 'Xbox', 'Активно').map(({ id }) => id), [3]);
  assert.deepEqual(filterSellerListings(sellerListings, 'steam', 'Steam', 'Продано'), []);
});

test('updates or removes only the targeted listing', () => {
  const updated = updateListingStatus(sellerListings, 2, 'Активно');
  const remaining = removeListing(updated, 4);
  assert.equal(updated.find(({ id }) => id === 2).status, 'Активно');
  assert.equal(sellerListings.find(({ id }) => id === 2).status, 'На модерации');
  assert.equal(remaining.some(({ id }) => id === 4), false);
  assert.equal(remaining.length, sellerListings.length - 1);
});
