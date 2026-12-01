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
