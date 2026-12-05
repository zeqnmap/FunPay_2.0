import assert from 'node:assert/strict';
import test from 'node:test';

import { sellerOrders } from '../../src/account/scripts/sales/orders.mjs';
import { demoLedger } from '../../src/account/scripts/wallet/demo-data.mjs';

test('matches each wallet credit for a sale to a completed seller order', () => {
  const saleCredits = demoLedger.filter(({ type }) => type === 'sale');
  assert.ok(saleCredits.length > 0);
  for (const credit of saleCredits) {
    const sale = sellerOrders.find(({ id }) => id === credit.orderId);
    assert.equal(sale.status, 'completed');
    assert.equal(sale.price, credit.amount);
    assert.equal(sale.date, credit.timestamp);
  }
});
