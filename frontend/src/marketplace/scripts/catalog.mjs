/**
 * @template {{ game: string, region: string, delivery: string, title: string, price: number }} Offer
 * @param {readonly Offer[]} offers
 * @param {{ game?: string, query: string, region?: string, delivery?: string, sort?: string }} filters
 */
export function filterOffers(offers, { game, query, region, delivery, sort }) {
  const search = query.trim().toLocaleLowerCase('ru');
  const visible = offers.filter((offer) =>
    (!game || offer.game === game)
    && (!region || offer.region === region)
    && (!delivery || offer.delivery === delivery)
    && offer.title.toLocaleLowerCase('ru').includes(search)
  );
  if (sort === 'price-asc') visible.sort((left, right) => left.price - right.price);
  if (sort === 'price-desc') visible.sort((left, right) => right.price - left.price);
  return visible;
}

export const receiptMethods = new Map([
  ['without-login', 'Без входа в аккаунт'],
  ['account-login', 'Вход в аккаунт'],
  ['gift-card', 'Подарочная карта'],
  ['session', 'Совместная сессия'],
]);

const currency = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', maximumFractionDigits: 0,
});
export const regions = { EU: 'Европа', ASIA: 'Азия', GLOBAL: 'Весь мир' };
export const deliveryTypes = { auto: 'Автовыдача', manual: 'Ручная выдача' };

/** @param {number} price */
export function formatOfferPrice(price) {
  return currency.format(price);
}
