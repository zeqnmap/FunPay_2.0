import { games, offers } from './demo-data.mjs';
import { filterOffers, receiptMethods } from './catalog.mjs';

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
const gameCovers = new Map(games.map(({ id }) => [
  id, new URL(`../../images/game-covers/${id}.webp`, import.meta.url).href,
]));

let activeGame = games[0].id;
let selectedId = null;

function selectGame(id) {
  activeGame = id;
  for (const button of gameList.children) {
    button.setAttribute('aria-pressed', String(button.dataset.game === activeGame));
  }
  for (const card of gameCards.children) {
    card.setAttribute('aria-pressed', String(card.dataset.game === activeGame));
  }
  renderOffers();
}

function renderGameCards() {
  gameCards.replaceChildren(...[...games, ...games, ...games].map(({ id, title }) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'game-card';
    card.dataset.game = id;
    card.setAttribute('aria-pressed', String(id === activeGame));

    const cover = document.createElement('img');
    cover.className = 'game-card-cover';
    cover.alt = '';
    cover.decoding = 'async';
    cover.src = gameCovers.get(id);

    const label = document.createElement('span');
    label.className = 'game-card-name';
    label.textContent = title;
    card.append(cover, label);
    card.addEventListener('click', () => selectGame(id === activeGame ? '' : id));
    return card;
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
  if (!offer) return;

  const content = detailsTemplate.content.cloneNode(true);
  const gameName = gameNames.get(offer.game);
  content.querySelector('.detail-cover img').src = gameCovers.get(offer.game);
  content.querySelector('#offer-context').textContent = gameName;
  content.querySelector('#offer-title').textContent = offer.detailTitle ?? offer.title;
  content.querySelector('.detail-price strong').textContent = currency.format(offer.price);
  content.querySelector('.detail-description p').textContent = offer.description;
  content.querySelector('.detail-region').textContent = regions[offer.region];
  content.querySelector('.detail-delivery').textContent = deliveryTypes[offer.delivery];
  content.querySelector('.detail-receipt').textContent = receiptMethods.get(offer.receiptMethod) ?? 'Уточнить у продавца';
  content.querySelector('.detail-seller strong').textContent = offer.seller;
  content.querySelector('.detail-seller-icon').textContent = offer.seller.slice(0, 1).toUpperCase();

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
    const card = offerTemplate.content.cloneNode(true);
    const button = card.querySelector('button');
    button.setAttribute('aria-pressed', String(offer.id === selectedId));
    card.querySelector('.offer-art').dataset.composition = String(offer.id % 3);
    card.querySelector('img').src = gameCovers.get(offer.game);
    card.querySelector('.offer-mark').textContent = offer.mark;
    card.querySelector('.offer-type').textContent = offer.type;
    card.querySelector('.offer-title').textContent = offer.title;
    card.querySelector('.offer-meta').textContent = `${regions[offer.region]} · ${deliveryTypes[offer.delivery]}`;
    card.querySelector('.offer-price').textContent = currency.format(offer.price);
    button.addEventListener('click', () => {
      selectedId = selectedId === offer.id ? null : offer.id;
      for (const item of offerList.querySelectorAll('.offer')) {
        item.setAttribute('aria-pressed', String(selectedId !== null && item === button));
      }
      renderDetails(selectedId === null ? null : offer);
      if (selectedId !== null && matchMedia('(max-width: 900px)').matches) {
        detailsPanel.scrollIntoView({ block: 'start' });
      }
    });
    return card;
  }));
  renderDetails(selected);
}

gameSearch.addEventListener('input', renderGames);
offerSearch.addEventListener('input', renderOffers);

renderGames();
renderGameCards();
renderOffers();
