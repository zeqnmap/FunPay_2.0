import assert from 'node:assert/strict';
import test from 'node:test';

import {
  demoSales, earningsChangePercent, earningsSharePercent, filterSalesListings, nearestEarningsPointIndex,
  removeListing, sumEarnings, updateListingStatus,
} from '../../src/account/scripts/sales/sales.mjs';

test('filters sales listings by a case-insensitive query and status', () => {
  assert.deepEqual(filterSalesListings(demoSales.listings, ' XBOX ', 'Xbox', 'Активно').map(({ id }) => id), [3]);
  assert.deepEqual(filterSalesListings(demoSales.listings, 'steam', 'Steam', 'Продано'), []);
});

test('calculates earnings total without mutating the source values', () => {
  const values = [180, 230, 165];
  assert.equal(sumEarnings(values), 575);
  assert.deepEqual(values, [180, 230, 165]);
});

test('calculates the percentage for an earnings point and handles invalid positions', () => {
  const values = [180, 230, 165];
  assert.equal(earningsSharePercent(values, 1), 40);
  assert.equal(earningsSharePercent(values, -1), 0);
  assert.equal(earningsSharePercent([], 0), 0);
});

test('selects the nearest earnings point along the chart’s horizontal axis', () => {
  const points = [{ x: 9, y: 20 }, { x: 59, y: 100 }, { x: 109, y: 45 }];
  assert.equal(nearestEarningsPointIndex(points, 64), 1);
  assert.equal(nearestEarningsPointIndex(points, 84), 1);
  assert.equal(nearestEarningsPointIndex(points, 85), 2);
  assert.equal(nearestEarningsPointIndex(points, 0), 0);
  assert.equal(nearestEarningsPointIndex(points, 120), 2);
  assert.equal(nearestEarningsPointIndex([], 60), -1);
});

test('compares each bar with the previous amount and handles missing or zero baselines', () => {
  const earnings = [180, 230, 165, 165, 0, 120];

  assert.equal(earningsChangePercent(earnings, 0), null);
  assert.equal(earningsChangePercent(earnings, 1).toFixed(1), '27.8');
  assert.equal(earningsChangePercent(earnings, 2).toFixed(1), '-28.3');
  assert.equal(earningsChangePercent(earnings, 3), 0);
  assert.equal(earningsChangePercent(earnings, 4), -100);
  assert.equal(earningsChangePercent(earnings, 5), null);
  assert.equal(earningsChangePercent(earnings, 6), null);
});

test('updates or removes only the targeted listing', () => {
  const updated = updateListingStatus(demoSales.listings, 2, 'Активно');
  const remaining = removeListing(updated, 4);
  assert.equal(updated.find(({ id }) => id === 2).status, 'Активно');
  assert.equal(demoSales.listings.find(({ id }) => id === 2).status, 'На модерации');
  assert.equal(remaining.some(({ id }) => id === 4), false);
  assert.equal(remaining.length, demoSales.listings.length - 1);
});
