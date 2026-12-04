export const operationTypes = {
  purchase: { label: 'Покупка', icon: 'icon-bag' },
  topup: { label: 'Пополнение', icon: 'icon-plus' },
  sale: { label: 'Выручка', icon: 'icon-chart' },
  refund: { label: 'Возврат', icon: 'icon-refund' },
  withdrawal: { label: 'Вывод средств', icon: 'icon-transfer' },
};

export function buildLedger(operations, openingBalance) {
  let balance = openingBalance;
  return [...operations].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp)).map((operation) => {
    balance += operation.amount;
    return { ...operation, balance };
  }).reverse();
}

const withinPeriod = (operation, period) => period === 'all' || operation.timestamp.startsWith(period);

export function summarizeLedger(ledger, period) {
  return ledger.filter((operation) => withinPeriod(operation, period)).reduce((totals, operation) => {
    totals.income += Math.max(0, operation.amount);
    totals.outgoing += Math.max(0, -operation.amount);
    return totals;
  }, { income: 0, outgoing: 0 });
}

function normalize(text) {
  return text.toLowerCase().replaceAll('ё', 'е').replace(/[#№\u2010-\u2015-]+/g, ' ').trim();
}

export function filterLedger(ledger, { period, type, query }) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return ledger.filter((operation) => {
    if (!withinPeriod(operation, period)) return false;
    const matchesType = type === 'all' || type === operation.type || (type === 'income' && operation.amount > 0);
    if (!matchesType) return false;
    const orderId = operation.orderId ?? '';
    const fields = [operation.title, operation.counterparty, operation.id, operation.id.replace('-', ''),
      orderId, orderId.replace('-', ''), operationTypes[operation.type].label];
    return words.every((word) => normalize(fields.join(' ')).includes(word));
  });
}

export function groupLedgerByDay(operations) {
  const groups = new Map();
  for (const operation of operations) {
    const day = operation.timestamp.slice(0, 10);
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day).push(operation);
  }
  return groups;
}

function csvText(value) {
  const safe = /^[=+\-@]/.test(value.trimStart()) || /^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function ledgerCsv(operations) {
  const headings = 'Дата и время;Номер операции;Тип;Описание;Контрагент;Номер заказа;Сумма, ₽;Баланс после операции, ₽';
  const lines = operations.map((operation) => [
    operation.timestamp, operation.id, operationTypes[operation.type].label, operation.title,
    operation.counterparty, operation.orderId ?? '',
  ].map(csvText).concat(operation.amount, operation.balance).join(';'));
  return '\uFEFF' + [headings, ...lines].join('\r\n');
}
