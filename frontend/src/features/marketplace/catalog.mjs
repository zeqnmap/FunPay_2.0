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

export function visibleGameCards(games, { catalogOpen, offerOpen, activeGame }) {
  const visible = new Set();
  for (const { id, cardSide } of games) {
    if (!cardSide || (cardSide === 'left' && !catalogOpen) || (cardSide === 'right' && !offerOpen)) {
      visible.add(id);
    }
  }

  const active = games.find(({ id }) => id === activeGame);
  if (active && !visible.has(active.id)) {
    const replacement = games.findLast(({ id, cardSide }) => !cardSide && visible.has(id));
    if (replacement) visible.delete(replacement.id);
    visible.add(active.id);
  }
  return visible;
}
