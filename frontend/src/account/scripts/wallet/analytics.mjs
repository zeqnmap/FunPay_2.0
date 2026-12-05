export const analyticsPeriods = {
  week: { label: '7 дней', total: 28640, orders: 32, change: 24.8, labels: ['18 ноября', '19 ноября', '20 ноября', '21 ноября', '22 ноября', '23 ноября', '24 ноября'], earnings: [180, 230, 165, 315, 280, 410, 520] },
  month: { label: '30 дней', total: 102900, orders: 119, change: 18.6, labels: ['Нед. 1', 'Нед. 2', 'Нед. 3', 'Нед. 4', 'Нед. 5', 'Нед. 6', 'Сейчас'], earnings: [1180, 1640, 1390, 2210, 2450, 2780, 3300] },
  quarter: { label: '90 дней', total: 271400, orders: 304, change: 31.2, labels: ['Авг.', 'Сен.', 'Окт.', 'Нед. 1', 'Нед. 2', 'Нед. 3', 'Сейчас'], earnings: [6400, 7900, 7600, 9300, 10300, 11700, 13200] },
};

export function sumEarnings(values) {
  return values.reduce((total, value) => total + value, 0);
}

export function earningsSharePercent(values, index) {
  const total = sumEarnings(values);
  if (!Number.isInteger(index) || index < 0 || index >= values.length || total === 0) return 0;
  return (values[index] / total) * 100;
}

export function earningsChangePercent(values, index) {
  if (!Number.isInteger(index) || index < 1 || index >= values.length || values[index - 1] === 0) return null;

  const previous = values[index - 1];
  return ((values[index] - previous) / previous) * 100;
}

export function nearestEarningsPointIndex(points, x) {
  if (points.length === 0) return -1;

  let nearest = 0;
  for (let index = 1; index < points.length; index += 1) {
    if (Math.abs(points[index].x - x) < Math.abs(points[nearest].x - x)) {
      nearest = index;
    }
  }
  return nearest;
}
