import { games, offers } from './demo-data.mjs';
import { filterOffers } from './catalog.mjs';

const gameSearch = document.querySelector('#game-search');
const gameList = document.querySelector('#game-list');
const offerSearch = document.querySelector('#offer-search');
const region = document.querySelector('#region');
const delivery = document.querySelector('#delivery');
const sort = document.querySelector('#sort');
const offerList = document.querySelector('#offers');
const offerCount = document.querySelector('#offer-count');
const noOffers = document.querySelector('#no-offers');
const details = document.querySelector('#offer-details');
const offerTemplate = document.querySelector('#offer-template');
const detailsTemplate = document.querySelector('#details-template');
const market = document.querySelector('#market-catalog');
const drawer = document.querySelector('.catalog-drawer');
const catalogToggle = drawer.querySelector('.catalog-toggle');
const gamesPanel = drawer.querySelector('#games-panel');

function setCatalogExpanded(expanded) {
  catalogToggle.setAttribute('aria-expanded', String(expanded));
  gamesPanel.inert = !expanded;
  market.classList.toggle('catalog-expanded', expanded);
}

catalogToggle.addEventListener('click', () => {
  setCatalogExpanded(catalogToggle.getAttribute('aria-expanded') === 'false');
});

drawer.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || gamesPanel.inert) return;

  event.preventDefault();
  setCatalogExpanded(false);
  catalogToggle.focus();
});


const currency = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', maximumFractionDigits: 0,
});
const regions = { EU: 'Европа', ASIA: 'Азия', GLOBAL: 'Весь мир' };
const deliveryTypes = { auto: 'Автовыдача', manual: 'Ручная выдача' };
const allGames = [{ id: '', title: 'Все игры', mark: '＋' }, ...games];
const gameNames = new Map(games.map(({ id, title }) => [id, title]));

let activeGame = games[0].id;
let selectedId = null;

function renderGames() {
  const query = gameSearch.value.trim().toLocaleLowerCase('ru');
  const visible = allGames.filter(({ title }) => title.toLocaleLowerCase('ru').includes(query));
  gameList.replaceChildren(...visible.map(({ id, title, mark }) => {
    const button = document.createElement('button');
    const tile = document.createElement('span');
    tile.className = 'game-mark';
    tile.textContent = mark;
    tile.setAttribute('aria-hidden', 'true');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(id === activeGame));
    const label = document.createElement('span');
    label.className = 'game-name';
    label.textContent = title;
    button.append(tile, label);
    button.addEventListener('click', () => {
      activeGame = id;
      for (const item of gameList.children) {
        item.setAttribute('aria-pressed', String(item === button));
      }
      renderOffers();
    });
    return button;
  }));
  if (!visible.length) gameList.textContent = 'Игра не найдена.';
}

function renderDetails(offer) {
  if (!offer) {
    const empty = document.createElement('p');
    empty.className = 'details-empty muted';
    empty.textContent = 'Здесь появится выбранное предложение.';
    details.replaceChildren(empty);
    return;
  }

  const content = detailsTemplate.content.cloneNode(true);
  const artwork = content.querySelector('.detail-art');
  artwork.dataset.composition = String(offer.id % 3);
  artwork.querySelector('.detail-mark').textContent = offer.mark;
  content.querySelector('.detail-meta').textContent = `${gameNames.get(offer.game)} · ${offer.type}`;
  content.querySelector('h3').textContent = offer.title;
  content.querySelector('.price-block strong').textContent = currency.format(offer.price);
  content.querySelector('.description').textContent = offer.description;

  const specs = content.querySelector('.specs');
  for (const [label, value] of [
    ['Продавец', offer.seller],
    ['Регион', regions[offer.region]],
    ['Получение', deliveryTypes[offer.delivery]],
  ]) {
    const term = document.createElement('dt');
    const definition = document.createElement('dd');
    term.textContent = label;
    definition.textContent = value;
    specs.append(term, definition);
  }

  const feedback = content.querySelector('.purchase-feedback');
  content.querySelector('.buy').addEventListener('click', () => {
    feedback.textContent = 'Это демонстрация. Заказ не создан.';
  });
  details.replaceChildren(content);
}

function renderOffers() {
  const visible = filterOffers(offers, {
    game: activeGame,
    query: offerSearch.value,
    region: region.value,
    delivery: delivery.value,
    sort: sort.value,
  });
  const selected = visible.find(({ id }) => id === selectedId) ?? visible[0];
  selectedId = selected?.id ?? null;
  offerCount.textContent = String(visible.length);
  noOffers.hidden = visible.length > 0;

  offerList.replaceChildren(...visible.map((offer) => {
    const row = offerTemplate.content.cloneNode(true);
    const button = row.querySelector('button');
    button.setAttribute('aria-pressed', String(offer.id === selectedId));
    row.querySelector('.tile').textContent = offer.mark;
    row.querySelector('strong').textContent = offer.title;
    row.querySelector('small').textContent = `${offer.type} · ${regions[offer.region]} · ${deliveryTypes[offer.delivery]}`;
    row.querySelector('.offer-price').textContent = currency.format(offer.price);
    button.addEventListener('click', () => {
      selectedId = offer.id;
      for (const item of offerList.querySelectorAll('.offer')) {
        item.setAttribute('aria-pressed', String(item === button));
      }
      renderDetails(offer);
    });
    return row;
  }));
  renderDetails(selected);
}

gameSearch.addEventListener('input', renderGames);
offerSearch.addEventListener('input', renderOffers);
for (const filter of [region, delivery, sort]) filter.addEventListener('change', renderOffers);

renderGames();
renderOffers();
