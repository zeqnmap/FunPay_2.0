const listingPrice = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', trailingZeroDisplay: 'stripIfInteger' });

export function formatListingPrice(price) {
  return listingPrice.format(price);
}

export function filterListings(listings, query, category) {
  const search = query.trim().toLocaleLowerCase('ru');
  return listings.filter((listing) =>
    (!category || listing.category === category)
    && listing.title.toLocaleLowerCase('ru').includes(search)
  );
}

export function promoteListings(listings, selectedIds, promotedAt) {
  return listings.map((listing) =>
    selectedIds.has(listing.id) ? { ...listing, promotedAt } : listing
  );
}
