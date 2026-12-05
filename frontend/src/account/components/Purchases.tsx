import { useRef, useState } from 'react';
import { gameCovers } from '../../marketplace/scripts/games.mjs';
import type { Purchase } from '../accountTypes';
import { confirmPurchase, filterPurchases, purchaseStatuses } from '../scripts/purchases/purchases.mjs';
import { AccountDialog } from './AccountDialog';

type SearchState = { query: string; group: string };
type Props = {
  active: boolean;
  orders: Purchase[];
  setOrders: (orders: Purchase[]) => void;
  searchState: SearchState;
  setSearchState: (search: SearchState) => void;
};

const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const calendar = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeZone: 'UTC' });
const formatDate = (date: string) => calendar.format(new Date(date));

export function Purchases({ active, orders, setOrders, searchState, setSearchState }: Props) {
  const { query, group } = searchState;
  const [selectedId, setSelectedId] = useState<string>();
  const [feedback, setFeedback] = useState('');
  const openedFromAttention = useRef(false);
  const openOrderId = useRef<string>(undefined);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const attentionButton = useRef<HTMLButtonElement>(null);
  const historyHeading = useRef<HTMLHeadingElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const visible: Purchase[] = filterPurchases(orders, group, query);
  const awaiting = orders.filter(({ status }) => status === 'delivered');
  const first = awaiting[0];
  const attentionSummary = first
    ? `${first.title} · ${first.id}${awaiting.length > 1 ? ` (+${awaiting.length - 1})` : ''}`
    : '';
  const selected = orders.find(({ id }) => id === selectedId);
  const status = selected && purchaseStatuses[selected.status];

  function reset() {
    setSearchState({ group: 'all', query: '' });
    search.current?.focus();
  }

  function open(order: Purchase, fromAttention = false) {
    openedFromAttention.current = fromAttention;
    openOrderId.current = order.id;
    setSelectedId(order.id);
    setFeedback('');
  }

  function dismiss() {
    openOrderId.current = undefined;
    if (openedFromAttention.current && first?.id === selectedId) attentionButton.current?.focus();
    else {
      const row = list.current?.querySelector<HTMLButtonElement>(`[data-order-id="${CSS.escape(selectedId ?? '')}"]`);
      (row ?? historyHeading.current)?.focus();
    }
    setSelectedId(undefined);
  }

  function confirm() {
    if (selected?.status !== 'delivered') return;
    setOrders(confirmPurchase(orders, selected.id));
    closeButton.current?.focus();
    setFeedback('Получение подтверждено в демо. Заказ перенесён в завершённые.');
  }

  async function copy() {
    if (!selected) return;
    let message = 'Номер скопирован.';
    try {
      await navigator.clipboard.writeText(selected.id);
    } catch {
      message = `Не удалось скопировать. Номер заказа — ${selected.id}.`;
    }
    if (openOrderId.current === selected.id) setFeedback(message);
  }

  function orderRow(order: Purchase) {
    return (
      <li className="purchase-row" key={order.id}>
        <img className="purchase-cover" src={gameCovers.get(order.cover)} alt="" width={58} height={58} />
        <div className="purchase-product">
          <p className="purchase-category">{order.category}</p>
          <h3 className="purchase-product-title">{order.title}</h3>
          <p className="purchase-meta"><span className="purchase-id">{order.id}</span><span className="purchase-seller">{order.seller}</span></p>
        </div>
        <div className="purchase-state">
          <span className="purchase-status" data-status={order.status}>{purchaseStatuses[order.status].label}</span>
          <time className="purchase-date" dateTime={order.date}>{formatDate(order.date)}</time>
        </div>
        <strong className="purchase-price">{money.format(order.price)}</strong>
        <button className="button button-quiet button-small purchase-details" type="button" data-order-id={order.id}
                aria-label={`Детали заказа ${order.id}: ${order.title}`} onClick={() => open(order)}>
          Детали <span aria-hidden="true">→</span>
        </button>
      </li>
    );
  }

  return (
    <main id="purchases-view" className="content" hidden={!active}>
      <header className="page-heading">
        <h1>Мои покупки</h1>
        <a className="button button-quiet" href="/#market-catalog">В каталог <span aria-hidden="true">↗</span></a>
      </header>

      <section id="purchase-attention" className="panel purchase-attention" aria-labelledby="purchase-attention-title" hidden={!awaiting.length}>
        <span className="sidebar-mark" aria-hidden="true"><span className="icon icon-bell"></span></span>
        <div className="purchase-attention-copy">
          <h2 id="purchase-attention-title">Проверьте получение заказа</h2>
          <p id="purchase-attention-summary">{attentionSummary}</p>
        </div>
        <button id="review-purchase" data-order-id={awaiting[0]?.id} ref={attentionButton} onClick={() => open(awaiting[0], true)} type="button" className="button button-primary">Проверить заказ</button>
      </section>

      <section className="panel purchases-history" aria-labelledby="purchases-history-title">
        <div className="purchases-toolbar">
          <div className="purchases-history-heading">
            <h2 id="purchases-history-title" ref={historyHeading} tabIndex={-1}>История заказов</h2>
            <p id="purchases-count" role="status">Показано {visible.length} из {orders.length}</p>
            <p className="purchases-demo">Демонстрационные заказы</p>
          </div>
          <label className="purchases-search">
            <span className="sr-only">Поиск по названию, продавцу или номеру заказа</span>
            <span className="search-icon" aria-hidden="true"></span>
            <input id="purchases-search" ref={search} value={query} onChange={(event) => setSearchState({ group, query: event.currentTarget.value })} type="search" placeholder="Товар, продавец или № заказа" />
          </label>
          <div id="purchase-filters" className="purchase-filters" role="group" aria-label="Статус заказа">
            <button type="button" data-purchase-filter="all" aria-pressed={group === "all"} onClick={() => setSearchState({ query, group: "all" })}>Все</button>
            <button type="button" data-purchase-filter="active" aria-pressed={group === "active"} onClick={() => setSearchState({ query, group: "active" })}>В работе</button>
            <button type="button" data-purchase-filter="completed" aria-pressed={group === "completed"} onClick={() => setSearchState({ query, group: "completed" })}>Завершены</button>
            <button type="button" data-purchase-filter="cancelled" aria-pressed={group === "cancelled"} onClick={() => setSearchState({ query, group: "cancelled" })}>Отменены</button>
          </div>
        </div>
        <ul id="purchase-list" ref={list} className="purchase-list" role="list" hidden={!visible.length}>{visible.map(orderRow)}</ul>
        <div id="purchases-empty" className="purchases-empty" hidden={visible.length > 0}>
          <h3 id="purchases-empty-title">{orders.length ? "Заказы не найдены" : "Покупок пока нет"}</h3>
          <p id="purchases-empty-message">{orders.length ? "Измените запрос или выберите другой статус." : "Оформленные заказы появятся здесь."}</p>
          <button id="reset-purchase-filters" hidden={!orders.length} onClick={reset} className="button button-quiet" type="button">Сбросить фильтры</button>
          <a id="purchases-empty-catalog" className="button button-quiet" href="/#market-catalog" hidden={orders.length > 0}>Перейти в каталог</a>
        </div>
      </section>


      <AccountDialog active={Boolean(selected)} onDismiss={dismiss} initialFocus=".close-button" id="purchase-dialog" className="profile-dialog purchase-dialog" aria-labelledby="purchase-dialog-title">
        <div className="purchase-dialog-body">
          <header className="purchase-dialog-header">
            <div>
              <p id="purchase-dialog-id">{selected?.id}</p>
              <h2 id="purchase-dialog-title">{selected?.title}</h2>
            </div>
            <form method="dialog">
              <button className="button button-quiet close-button" ref={closeButton} aria-label="Закрыть детали заказа" autoFocus>×</button>
            </form>
          </header>
          <div className="purchase-dialog-status">
            <span id="purchase-dialog-status" className="purchase-status" data-status={selected?.status}>{status?.label}</span>
            <p id="purchase-dialog-guidance">{status?.guidance}</p>
          </div>
          <dl className="purchase-facts">
            <div><dt>Продавец</dt><dd id="purchase-dialog-seller">{selected?.seller}</dd></div>
            <div><dt>Оформлен</dt><dd id="purchase-dialog-date">{selected && formatDate(selected.date)}</dd></div>
            <div><dt>Сумма заказа</dt><dd id="purchase-dialog-price">{selected && money.format(selected.price)}</dd></div>
          </dl>
          <div className="purchase-dialog-actions">
            <button id="confirm-purchase" className="button button-primary" type="button" hidden={selected?.status !== "delivered"} onClick={confirm}>Подтвердить получение</button>
            <button id="copy-purchase-id" onClick={copy} className="button button-quiet" type="button">Скопировать номер</button>
          </div>
          <p id="purchase-feedback" className="feedback" role="status">{feedback}</p>
        </div>
      </AccountDialog>
    </main>
  );
}
