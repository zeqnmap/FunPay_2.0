import { demoWalletBalance } from '../wallet/demo-data.mjs';

export const demoSales = {
  balance: demoWalletBalance,
  periods: {
    week: { label: '7 дней', total: 28640, orders: 32, change: 24.8, labels: ['18 ноября', '19 ноября', '20 ноября', '21 ноября', '22 ноября', '23 ноября', '24 ноября'], earnings: [180, 230, 165, 315, 280, 410, 520] },
    month: { label: '30 дней', total: 102900, orders: 119, change: 18.6, labels: ['Нед. 1', 'Нед. 2', 'Нед. 3', 'Нед. 4', 'Нед. 5', 'Нед. 6', 'Сейчас'], earnings: [1180, 1640, 1390, 2210, 2450, 2780, 3300] },
    quarter: { label: '90 дней', total: 271400, orders: 304, change: 31.2, labels: ['Авг.', 'Сен.', 'Окт.', 'Нед. 1', 'Нед. 2', 'Нед. 3', 'Сейчас'], earnings: [6400, 7900, 7600, 9300, 10300, 11700, 13200] },
  },
  listings: [
    { id: 1, title: 'Подарочная карта Steam', game: 'Steam', detail: 'Цифровой код · мгновенная выдача', status: 'Активно', price: 950, tone: 'steam' },
    { id: 2, title: 'Discord Nitro на месяц', game: 'Discord', detail: 'Подписка · активация в аккаунте', status: 'На модерации', price: 790, tone: 'discord' },
    { id: 3, title: 'Цифровой код Xbox', game: 'Xbox', detail: 'Код на 1 250 ₽ · RU регион', status: 'Активно', price: 1250, tone: 'xbox' },
    { id: 4, title: 'Настройка игрового сервера', game: 'Услуги', detail: 'Консультация и настройка сервера', status: 'Продано', price: 1800, tone: 'server' },
    { id: 5, title: 'Подписка PlayStation Plus', game: 'PlayStation', detail: '12 месяцев · EU регион', status: 'Активно', price: 4990, tone: 'playstation' },
  ],
};

export function filterSalesListings(listings, query, game, status) {
  const normalizedQuery = query.trim().toLocaleLowerCase('ru');
  return listings.filter((listing) => (
    (!game || listing.game === game)
    &&
    (!status || listing.status === status)
    && `${listing.title} ${listing.game} ${listing.detail}`.toLocaleLowerCase('ru').includes(normalizedQuery)
  ));
}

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

export function updateListingStatus(listings, listingId, status) {
  return listings.map((listing) => (
    listing.id === listingId ? { ...listing, status } : listing
  ));
}

export function removeListing(listings, listingId) {
  return listings.filter(({ id }) => id !== listingId);
}
