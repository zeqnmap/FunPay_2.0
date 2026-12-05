import { formatListingPrice } from '../scripts/listings/listings.mjs';
import { sellerOrders } from '../scripts/sales/orders.mjs';

const date = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeZone: 'Europe/Minsk' });

export function Sales({ active }: { active: boolean }) {
  return (
    <main id="sales-view" className="content" hidden={!active}>
      <header className="page-heading"><h1>Мои продажи</h1></header>
      <section className="panel" aria-labelledby="seller-orders-title">
        <div className="panel-heading">
          <h2 id="seller-orders-title">Заказы покупателей</h2>
          <p className="seller-sales-note">Демонстрационные продажи</p>
        </div>
        <ul className="seller-sales" role="list">
          {sellerOrders.map((order) => (
            <li className="seller-sale" key={order.id}>
              <div className="seller-sale-product"><strong>{order.title}</strong><small>{order.id}</small></div>
              <time dateTime={order.date}>{date.format(new Date(order.date))}</time>
              <span className="status-chip" data-sale-status={order.status}>
                {order.status === 'completed' ? 'Завершён' : 'Новый заказ'}
              </span>
              <strong className="seller-sale-price">{formatListingPrice(order.price)}</strong>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
