export const sellerListings = [
  { id: 1, title: 'Подарочная карта Steam', game: 'Steam', detail: 'Цифровой код · мгновенная выдача', status: 'Активно', price: 950, tone: 'steam' },
  { id: 2, title: 'Discord Nitro на месяц', game: 'Discord', detail: 'Подписка · активация в аккаунте', status: 'На модерации', price: 790, tone: 'discord' },
  { id: 3, title: 'Цифровой код Xbox', game: 'Xbox', detail: 'Код на 1 250 ₽ · RU регион', status: 'Активно', price: 1250, tone: 'xbox' },
  { id: 4, title: 'Настройка игрового сервера', game: 'Услуги', detail: 'Консультация и настройка сервера', status: 'Продано', price: 1800, tone: 'server' },
  { id: 5, title: 'Подписка PlayStation Plus', game: 'PlayStation', detail: '12 месяцев · EU регион', status: 'Активно', price: 4990, tone: 'playstation' },
];

export function filterSellerListings(listings, query, game, status) {
  const normalizedQuery = query.trim().toLocaleLowerCase('ru');
  return listings.filter((listing) => (
    (!game || listing.game === game)
    &&
    (!status || listing.status === status)
    && `${listing.title} ${listing.game} ${listing.detail}`.toLocaleLowerCase('ru').includes(normalizedQuery)
  ));
}

export function updateListingStatus(listings, listingId, status) {
  return listings.map((listing) => (
    listing.id === listingId ? { ...listing, status } : listing
  ));
}

export function removeListing(listings, listingId) {
  return listings.filter(({ id }) => id !== listingId);
}
