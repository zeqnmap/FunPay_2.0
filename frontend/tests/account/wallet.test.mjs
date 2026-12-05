import assert from 'node:assert/strict';
import test from 'node:test';

import { demoPurchases } from '../../src/account/scripts/purchases/demo-data.mjs';
import { earningsChangePercent, earningsSharePercent, nearestEarningsPointIndex, sumEarnings } from '../../src/account/scripts/wallet/analytics.mjs';
import { demoLedger, demoWalletBalance } from '../../src/account/scripts/wallet/demo-data.mjs';
import { buildLedger, filterLedger, groupLedgerByDay, ledgerCsv, summarizeLedger } from '../../src/account/scripts/wallet/ledger.mjs';

test('keeps the wallet balance consistent with each posted operation', () => {
  assert.equal(demoWalletBalance, 8460);
  assert.equal(demoWalletBalance, demoLedger[0].balance);
  for (let index = 0; index < demoLedger.length - 1; index++) {
    assert.equal(demoLedger[index].balance, demoLedger[index + 1].balance + demoLedger[index].amount);
  }

  const entries = [
    { timestamp: '2026-12-02T10:00:00+03:00', amount: -200 },
    { timestamp: '2026-12-01T10:00:00+03:00', amount: 100 },
  ];
  assert.deepEqual(buildLedger(entries, 1000).map(({ balance }) => balance), [900, 1100]);
  assert.equal(entries[0].balance, undefined);
});

test('links all purchase debits and the refund to the matching order', () => {
  for (const purchase of demoPurchases) {
    const debit = demoLedger.find(({ type, orderId }) => type === 'purchase' && orderId === purchase.id);
    assert.equal(debit.amount, -purchase.price);
    assert.equal(debit.title, purchase.title);
    assert.equal(debit.counterparty, purchase.seller);
  }
  const cancelled = demoPurchases.find(({ status }) => status === 'cancelled');
  const refund = demoLedger.find(({ type }) => type === 'refund');
  assert.equal(refund.orderId, cancelled.id);
  assert.equal(refund.amount, cancelled.price);
});

test('combines month, operation type and order number while keeping daily groups coherent', () => {
  const criteria = { period: '2026-12', type: 'purchase', query: '№ FP–1048' };
  const ids = (filters) => filterLedger(demoLedger, { ...criteria, ...filters }).map(({ id }) => id);
  assert.deepEqual(ids({}), ['W-2291']);
  assert.deepEqual(ids({ period: '2026-11' }), []);
  assert.deepEqual(ids({ type: 'income', query: '' }), ['W-2290', 'W-2288']);
  assert.deepEqual(ids({ period: 'all', query: 'pixelmarket' }), ['W-2291', 'W-2284']);
  const days = groupLedgerByDay(filterLedger(demoLedger, { period: '2026-12', type: 'all', query: '' }));
  assert.deepEqual([...days].map(([day, entries]) => [day, entries.length]), [
    ['2026-12-03', 2], ['2026-12-02', 2], ['2026-12-01', 1],
  ]);
  assert.deepEqual(summarizeLedger(demoLedger, '2026-12'), { income: 3250, outgoing: 3439 });
});

test('exports only the requested operations and safely escapes spreadsheet text', () => {
  const [operation] = demoLedger;
  const csv = ledgerCsv([{ ...operation, title: ' =1+1', counterparty: 'Продавец "A"' }]);
  assert.equal(csv.charCodeAt(0), 0xFEFF);
  assert.match(csv, /"W-2291";"Покупка";"' =1\+1";"Продавец ""A""";"FP-1048";-1490;8460$/);
  assert.doesNotMatch(csv, /W-2290/);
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
