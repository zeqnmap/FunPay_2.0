import { demoPurchases } from '../purchases/demo-data.mjs';
import { sellerOrders } from '../sales/orders.mjs';
import { buildLedger } from './ledger.mjs';

const openingBalance = 7429;
const purchases = [
  { id: 'W-2291', orderId: 'FP-1048', time: '11:25' },
  { id: 'W-2289', orderId: 'FP-1045', time: '19:42' },
  { id: 'W-2286', orderId: 'FP-1039', time: '16:18' },
  { id: 'W-2284', orderId: 'FP-1034', time: '14:10' },
  { id: 'W-2282', orderId: 'FP-1028', time: '11:38' },
].map(({ id, orderId, time }) => {
  const { date, title, seller, price } = demoPurchases.find((order) => order.id === orderId);
  return { id, orderId, timestamp: `${date}T${time}:00+03:00`, title, counterparty: seller, type: 'purchase', amount: -price };
});
const [refundedPurchase] = purchases.filter(({ orderId }) => orderId === 'FP-1028');
const sales = sellerOrders.filter(({ walletOperationId }) => walletOperationId)
  .map(({ id, walletOperationId, date, price, title }) => ({
    id: walletOperationId, orderId: id, timestamp: date, title, counterparty: 'Marketplace', type: 'sale', amount: price,
  }));

export const demoLedger = buildLedger([
  ...purchases,
  { id: 'W-2290', timestamp: '2026-12-03T09:10:00+03:00', title: 'Пополнение кошелька', counterparty: 'Банковская карта', type: 'topup', amount: 2000 },
  ...sales,
  { id: 'W-2287', timestamp: '2026-12-01T10:42:00+03:00', title: 'Вывод на карту', counterparty: 'Банковская карта', type: 'withdrawal', amount: -1500 },
  { id: 'W-2285', timestamp: '2026-11-28T12:40:00+03:00', title: 'Пополнение кошелька', counterparty: 'Банковская карта', type: 'topup', amount: 5000 },
  { ...refundedPurchase, id: 'W-2283', timestamp: '2026-11-25T18:05:00+03:00', type: 'refund', amount: -refundedPurchase.amount },
  { id: 'W-2281', timestamp: '2026-11-23T12:15:00+03:00', title: 'Вывод на карту', counterparty: 'Банковская карта', type: 'withdrawal', amount: -1000 },
], openingBalance);

export const demoWalletBalance = demoLedger[0]?.balance ?? openingBalance;
