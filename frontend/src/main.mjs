import { demoListings } from './features/listings/demo-data.mjs';
import { filterListings, promoteListings } from './features/listings/listings.mjs';

const search = document.querySelector('#search');
const category = document.querySelector('#category');
const selectAll = document.querySelector('#select-all');
const promote = document.querySelector('#promote');
const rows = document.querySelector('#rows');
const empty = document.querySelector('#empty');
const feedback = document.querySelector('#feedback');
const resultCount = document.querySelector('#result-count');
const priceFormat = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', maximumFractionDigits: 0,
});

let listings = demoListings;
const selected = new Set();
const matching = () => filterListings(listings, search.value, category.value);

function updateSelection(visible) {
  selectAll.disabled = visible.length === 0;
  selectAll.checked = visible.length > 0 && selected.size === visible.length;
  selectAll.indeterminate = selected.size > 0 && !selectAll.checked;
  promote.disabled = selected.size === 0;
  promote.textContent = selected.size ? `Поднять выбранные (${selected.size})` : 'Поднять выбранные';
}

function render() {
  const visible = matching();
  resultCount.textContent = visible.length;
  empty.hidden = visible.length > 0;
  rows.replaceChildren(...visible.map((listing) => {
    const row = document.createElement('tr');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = selected.has(listing.id);
    checkbox.setAttribute('aria-label', `Выбрать: ${listing.title}`);
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) selected.add(listing.id);
      else selected.delete(listing.id);
      updateSelection(visible);
    });
    row.insertCell().append(checkbox);
    for (const value of [listing.title, listing.category, priceFormat.format(listing.price),
      listing.promotedAt ? 'Поднято' : '—']) {
      row.insertCell().textContent = value;
    }
    return row;
  }));
  updateSelection(visible);
}

function resetFiltersSelection() {
  selected.clear();
  feedback.textContent = '';
  render();
}

search.addEventListener('input', resetFiltersSelection);
category.addEventListener('change', resetFiltersSelection);
selectAll.addEventListener('change', () => {
  selected.clear();
  if (selectAll.checked) matching().forEach(({ id }) => selected.add(id));
  render();
});
promote.addEventListener('click', () => {
  if (selected.size === 0) return;
  listings = promoteListings(listings, selected, new Date().toISOString());
  feedback.textContent = `Объявлений поднято в демо: ${selected.size}.`;
  selected.clear();
  render();
  selectAll.focus();
});

render();
