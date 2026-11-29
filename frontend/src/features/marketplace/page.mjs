import { games, offers } from './demo-data.mjs';
import { filterOffers, visibleGameCards } from './catalog.mjs';

const gameSearch = document.querySelector('#game-search');
const gameList = document.querySelector('#game-list');
const offerSearch = document.querySelector('#offer-search');
const gameCards = document.querySelector('#game-cards');
const offerList = document.querySelector('#offers');
const offerCount = document.querySelector('#offer-count');
const noOffers = document.querySelector('#no-offers');
const details = document.querySelector('#offer-details');
const detailsPanel = document.querySelector('#offer-panel');
const offerTemplate = document.querySelector('#offer-template');
const detailsTemplate = document.querySelector('#details-template');
const market = document.querySelector('#market-catalog');
const catalogToggle = market.querySelector('.catalog-toggle');
const gamesPanel = market.querySelector('#games-panel');
const catalogClose = gamesPanel.querySelector('.catalog-close');

function setCatalogExpanded(expanded) {
  catalogToggle.setAttribute('aria-expanded', String(expanded));
  gamesPanel.inert = !expanded;
  market.classList.toggle('catalog-expanded', expanded);
  syncGameCards();

  const nextControl = expanded ? catalogClose : catalogToggle;
  nextControl.focus({ preventScroll: true });
}

catalogToggle.addEventListener('click', () => setCatalogExpanded(gamesPanel.inert));
catalogClose.addEventListener('click', () => setCatalogExpanded(false));

market.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || gamesPanel.inert) return;

  event.preventDefault();
  setCatalogExpanded(false);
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

function selectGame(id) {
  activeGame = id;
  for (const button of gameList.children) {
    button.setAttribute('aria-pressed', String(button.dataset.game === activeGame));
  }
  renderOffers();
}

function syncGameCards() {
  const visible = visibleGameCards(games, {
    catalogOpen: gamesPanel.inert === false,
    offerOpen: !detailsPanel.inert,
    activeGame,
  });

  for (const slot of gameCards.children) {
    const shown = visible.has(slot.dataset.game);
    slot.inert = !shown;
    slot.classList.toggle('is-collapsed', !shown);
    slot.children[0].setAttribute('aria-pressed', String(slot.dataset.game === activeGame));
  }
}

function renderGameCards() {
  const orderedGames = [
    ...games.filter(({ cardSide }) => cardSide === 'left'),
    ...games.filter(({ cardSide }) => !cardSide),
    ...games.filter(({ cardSide }) => cardSide === 'right'),
  ];
  gameCards.replaceChildren(...orderedGames.map(({ id, title, cardSide }) => {
    const slot = document.createElement('div');
    slot.className = 'game-card-slot';
    slot.dataset.game = id;
    if (cardSide) slot.dataset.side = cardSide;

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'game-card';
    card.setAttribute('aria-pressed', String(id === activeGame));

    const cover = document.createElement('img');
    cover.className = 'game-card-cover';
    cover.alt = '';
    cover.decoding = 'async';
    cover.src = new URL(`../../images/game-covers/${id}.webp`, import.meta.url).href;

    const label = document.createElement('span');
    label.className = 'game-card-name';
    label.textContent = title;
    card.append(cover, label);
    card.addEventListener('click', () => selectGame(id === activeGame ? '' : id));
    slot.append(card);
    return slot;
  }));
}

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
    button.dataset.game = id;
    button.setAttribute('aria-pressed', String(id === activeGame));
    const label = document.createElement('span');
    label.className = 'game-name';
    label.textContent = title;
    button.append(tile, label);
    button.addEventListener('click', () => selectGame(id));
    return button;
  }));
  if (!visible.length) gameList.textContent = 'Игра не найдена.';
}

function renderDetails(offer) {
  const expanded = Boolean(offer);
  detailsPanel.inert = !expanded;
  market.classList.toggle('offer-expanded', expanded);
  syncGameCards();
  if (!offer) return;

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
  });
  const selected = visible.find(({ id }) => id === selectedId);
  selectedId = selected?.id ?? null;
  offerCount.textContent = String(visible.length);
  noOffers.hidden = visible.length > 0;

  offerList.replaceChildren(...visible.map((offer) => {
    const row = offerTemplate.content.cloneNode(true);
    const button = row.querySelector('button');
    button.setAttribute('aria-pressed', String(offer.id === selectedId));
    button.setAttribute('aria-controls', 'offer-panel');
    row.querySelector('.tile').textContent = offer.mark;
    row.querySelector('strong').textContent = offer.title;
    row.querySelector('small').textContent = `${offer.type} · ${regions[offer.region]} · ${deliveryTypes[offer.delivery]}`;
    row.querySelector('.offer-price').textContent = currency.format(offer.price);
    button.addEventListener('click', () => {
      selectedId = selectedId === offer.id ? null : offer.id;
      for (const item of offerList.querySelectorAll('.offer')) {
        item.setAttribute('aria-pressed', String(selectedId !== null && item === button));
      }
      renderDetails(selectedId === null ? null : offer);
    });
    return row;
  }));
  renderDetails(selected);
}

gameSearch.addEventListener('input', renderGames);
offerSearch.addEventListener('input', renderOffers);

renderGames();
renderGameCards();
renderOffers();
