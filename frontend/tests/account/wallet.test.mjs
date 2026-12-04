import assert from 'node:assert/strict';
import test from 'node:test';

import { demoPurchases } from '../../src/account/scripts/purchases/demo-data.mjs';
import { demoSales } from '../../src/account/scripts/sales/sales.mjs';
import { demoLedger, demoWalletBalance } from '../../src/account/scripts/wallet/demo-data.mjs';
import { buildLedger, filterLedger, groupLedgerByDay, ledgerCsv, summarizeLedger } from '../../src/account/scripts/wallet/ledger.mjs';

test('keeps the wallet balance consistent with the overview and with each posted operation', () => {
  assert.equal(demoWalletBalance, 8460);
  assert.equal(demoWalletBalance, demoSales.balance);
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
