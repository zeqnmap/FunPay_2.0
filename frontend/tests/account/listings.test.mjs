import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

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

test('exposes an accessible new listing form with product fields and a draft action', async () => {
  const account = await readFile(new URL('../../src/account/index.html', import.meta.url), 'utf8');
  const [, form] = account.match(/<dialog id="new-listing-dialog"[^>]*>([\s\S]*?)<\/dialog>/);
  assert.match(account, /<button id="new-listing"[^>]*aria-haspopup="dialog"/);
  assert.match(form, /name="title"[^>]*required/);
  assert.match(form, /name="game" required/);
  assert.match(form, /name="price"[^>]*min="0.01"[^>]*required/);
  assert.match(form, /name="detail"/);
  assert.match(form, /name="description"[^>]*required/);
  assert.match(form, /name="image" type="file"/);
  assert.match(form, /type="submit"[^>]*>Сохранить черновик/);
  for (const [field, limit] of [['title', 80], ['detail', 120], ['description', 1200]]) {
    assert.match(form, new RegExp(`name="${field}"[^>]*maxlength="${limit}"[^>]*aria-describedby="listing-${field}-count"`));
    assert.match(form, new RegExp(`id="listing-${field}-count"[^>]*>\\s*<span data-listing-count="${field}"`));
  }
});

test('previews the complete buyer card and formats prices like the listing rows', async () => {
  const account = await readFile(new URL('../../src/account/index.html', import.meta.url), 'utf8');
  const preview = account.match(/<article class="offer-detail-card"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(preview);
  for (const field of ['title', 'game', 'price', 'detail', 'description', 'seller']) {
    assert.match(preview, new RegExp(`data-preview-${field}\\b`));
  }
  assert.match(preview, /Предпросмотр изображения товара/);
  assert.doesNotMatch(preview, /<button|<a\b/);
  assert.match(formatListingPrice(499.50), /^499,50\s₽$/);
  assert.match(formatListingPrice(499), /^499\s₽$/);
});
