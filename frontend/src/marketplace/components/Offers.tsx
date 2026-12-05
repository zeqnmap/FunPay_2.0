import { useState } from 'react';
import { deliveryTypes, formatOfferPrice, receiptMethods, regions } from '../scripts/catalog.mjs';
import { offers } from '../scripts/demo-data.mjs';
import { gameCovers, games } from '../../shared/scripts/games.mjs';

export type Offer = (typeof offers)[number];

const regionNames: Record<string, string> = regions;
const deliveryNames: Record<string, string> = deliveryTypes;
const gameNames = new Map(games.map(({ id, title }) => [id, title]));

export function OfferRow({ offer, selected, onSelect }: { offer: Offer; selected: boolean; onSelect: () => void }) {
  return <li>
    <button className="offer" type="button" aria-pressed={selected} aria-controls="offer-panel" onClick={onSelect}>
      <span className="offer-art" data-composition={offer.id % 3} aria-hidden="true">
        <img src={gameCovers.get(offer.game)} alt="" loading="lazy" decoding="async" />
        <span className="offer-mark">{offer.mark}</span>
      </span>
      <span className="offer-type">{offer.type}</span>
      <span className="offer-price">{formatOfferPrice(offer.price)}</span>
      <strong className="offer-title">{offer.title}</strong>
      <small className="offer-meta">{regionNames[offer.region]} · {deliveryNames[offer.delivery]}</small>
      <span className="offer-action">Купить</span>
    </button>
  </li>;
}

export function OfferDetails({ offer }: { offer: Offer }) {
  const [notice, setNotice] = useState('');
  return <>
    <div className="detail-cover"><img src={gameCovers.get(offer.game)} alt="" decoding="async" /></div>
    <div className="detail-body">
      <header className="detail-heading">
        <p id="offer-context" className="detail-context">{gameNames.get(offer.game)}</p>
        <h2 id="offer-title" className="detail-title">{offer.detailTitle ?? offer.title}</h2>
      </header>
      <div className="detail-purchase">
        <div className="detail-price"><span>Стоимость</span><strong>{formatOfferPrice(offer.price)}</strong></div>
        <button className="buy" type="button" onClick={() => setNotice('Это демонстрация. Заказ не создан.')}>Купить</button>
        <p className="purchase-feedback" role="status">{notice}</p>
      </div>
      <dl className="detail-facts">
        <div><dt>Регион</dt><dd className="detail-region">{regionNames[offer.region]}</dd></div>
        <div><dt>Выдача</dt><dd className="detail-delivery">{deliveryNames[offer.delivery]}</dd></div>
        <div><dt>Способ получения</dt><dd className="detail-receipt">{receiptMethods.get(offer.receiptMethod) ?? 'Уточнить у продавца'}</dd></div>
      </dl>
      <section className="detail-description" aria-labelledby="offer-description-title">
        <h3 id="offer-description-title" className="detail-description-title">О предложении</h3>
        <p>{offer.description}</p>
      </section>
      <div className="detail-seller">
        <span className="detail-seller-icon" aria-hidden="true">{offer.seller.slice(0, 1).toUpperCase()}</span>
        <div><span>Продавец</span><strong>{offer.seller}</strong></div>
      </div>
    </div>
  </>;
}
