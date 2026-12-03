export const purchaseStatuses = {
  delivered: {
    group: 'active',
    label: 'Ждёт подтверждения',
    guidance: 'Продавец отметил товар как переданный. Подтвердите получение, если товар у вас и соответствует заказу.',
  },
  pending: {
    group: 'active',
    label: 'Ожидает передачи',
    guidance: 'Продавец готовит товар. Подтверждение станет доступно после передачи.',
  },
  completed: {
    group: 'completed',
    label: 'Завершён',
    guidance: 'Получение товара подтверждено.',
  },
  cancelled: {
    group: 'cancelled',
    label: 'Отменён',
    guidance: 'Заказ отменён.',
  },
};

function normalize(text) {
  return text.toLowerCase().replaceAll('ё', 'е').replace(/[#№\u2010-\u2015-]+/g, ' ').trim();
}

export function filterPurchases(orders, group, query) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  return orders.filter((order) => {
    if (group !== 'all' && purchaseStatuses[order.status].group !== group) return false;
    const searchText = normalize([order.id, order.id.replace('-', ''), order.title, order.category, order.seller].join(' '));
    return terms.every((term) => searchText.includes(term));
  }).sort((first, second) => second.date.localeCompare(first.date));
}

export function confirmPurchase(orders, id) {
  return orders.map((order) => (
    order.id === id && order.status === 'delivered' ? { ...order, status: 'completed' } : order
  ));
}
