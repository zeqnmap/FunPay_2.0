import { deliveryTypes, formatOfferPrice, receiptMethods, regions } from './catalog.mjs';
import { gameCovers, games } from './demo-data.mjs';

const gameNames = new Map(games.map(({ id, title }) => [id, title]));

export function populateOfferDetails(content, offer) {
  const gameName = gameNames.get(offer.game);
  content.querySelector('.detail-cover img').src = gameCovers.get(offer.game);
  content.querySelector('#offer-context').textContent = gameName;
  content.querySelector('#offer-title').textContent = offer.detailTitle ?? offer.title;
  content.querySelector('.detail-price strong').textContent = formatOfferPrice(offer.price);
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
}
