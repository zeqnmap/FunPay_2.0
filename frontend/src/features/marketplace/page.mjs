import { deliveryTypes, filterOffers, formatOfferPrice, regions } from './catalog.mjs';
import { gameCovers, offers } from './demo-data.mjs';
import { connectGameSelection } from './game-selection.mjs';
import { populateOfferDetails } from './offer-details.mjs';

const offerSearch = document.querySelector('#offer-search');
const offerList = document.querySelector('#offers');
const offerCount = document.querySelector('#offer-count');
const noOffers = document.querySelector('#no-offers');
const details = document.querySelector('#offer-details');
const detailsPanel = document.querySelector('#offer-panel');
const offerTemplate = document.querySelector('#offer-template');
const detailsTemplate = document.querySelector('#details-template');
const market = document.querySelector('#market-catalog');
let selectedId = null;
const gameSelection = connectGameSelection(market, renderOffers);

function renderDetails(offer) {
  const expanded = Boolean(offer);
  detailsPanel.inert = !expanded;
  market.classList.toggle('offer-expanded', expanded);
  if (!offer) return;

  const content = detailsTemplate.content.cloneNode(true);
  populateOfferDetails(content, offer);
  details.replaceChildren(content);
}

function renderOffers() {
  const visible = filterOffers(offers, {
    game: gameSelection.activeGame,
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
    card.querySelector('.offer-price').textContent = formatOfferPrice(offer.price);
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

offerSearch.addEventListener('input', renderOffers);

renderOffers();
