import { PreviewCanvas } from './PreviewCanvas';
import { useLayoutEffect, useRef, useState } from 'react';
import { demoSales, filterSalesListings, removeListing, sumEarnings, updateListingStatus } from '../scripts/sales/sales.mjs';
import { formatListingPrice } from '../scripts/listings/listings.mjs';
import { ListingEditor } from './ListingEditor';
import { listingCategories, NewListing } from './NewListing';
import type { ListingDraft } from './NewListing';
import { SalesActivity } from './SalesActivity';
import { SalesAnalytics } from './SalesAnalytics';
import type { SalesPeriod } from './SalesAnalytics';

type Listing = Omit<ListingDraft, 'description'> & { id: number; status: string; description?: string };
const statusTones: Record<string, string> = { Черновик: 'draft', Активно: 'active', 'На модерации': 'pending', Продано: 'sold' };

export function Seller({ mode, seller, balance }: { mode: "sales" | "listings" | null; seller: string; balance: string }) {
  const [period, setPeriod] = useState<SalesPeriod>('week');
  const [listings, setListings] = useState<Listing[]>(demoSales.listings);
  const nextId = useRef(Math.max(...demoSales.listings.map(({ id }) => id), 0) + 1);
  const [query, setQuery] = useState('');
  const [game, setGame] = useState('');
  const [status, setStatus] = useState('');
  const [compose, setCompose] = useState(false);
  const [editedId, setEditedId] = useState<number>();
  const [draftStatus, setDraftStatus] = useState('');
  const [feedback, setFeedback] = useState('');
  const statusFilter = useRef<HTMLSelectElement>(null);
  const table = useRef<HTMLTableSectionElement>(null);
  const restoreFocus = useRef<number>(undefined);
  const filtered: Listing[] = filterSalesListings(listings, query, game, status);
  const editedListing = listings.find(({ id }) => id === editedId);

  useLayoutEffect(() => {
    const id = restoreFocus.current;
    if (id === undefined) return;
    restoreFocus.current = undefined;
    (table.current?.querySelector<HTMLButtonElement>(`[data-action="edit"][data-listing-id="${id}"]`) ?? statusFilter.current)?.focus();
  }, [listings]);

  function addDraft(draft: ListingDraft) {
    const id = nextId.current++;
    setListings((current) => [{ ...draft, id, status: 'Черновик' }, ...current]);
    setQuery('');
    setGame('');
    setStatus('');
    setFeedback('Черновик добавлен в «Мои объявления» до обновления страницы.');
  }

  function edit(listing: Listing) {
    setEditedId(listing.id);
    setDraftStatus(listing.status);
  }

  function saveStatus(value: string) {
    if (!editedListing) return;
    const { id, title } = editedListing;
    restoreFocus.current = id;
    setListings((current) => updateListingStatus(current, id, value));
    setFeedback(`У объявления «${title}» новый статус «${value}».`);
    setEditedId(undefined);
  }

  function remove(listing: Listing) {
    if (!window.confirm(`Удалить «${listing.title}» из демо-витрины?`)) return;
    setListings((current) => removeListing(current, listing.id));
    setFeedback(`Объявление «${listing.title}» удалено из демо-витрины.`);
  }

  function showLog() {
    const { label, earnings } = demoSales.periods[period];
    setFeedback(`За ${label} учтено ${sumEarnings(earnings).toLocaleString('ru-RU')} ₽ демонстрационной выручки.`);
  }

  function listingRow(listing: Listing) {
    return <tr role="row" key={listing.id}>
      <td role="cell">
        <div className="listing-product">
          {listing.cover ? <PreviewCanvas className="listing-thumb" image={listing.cover} aria-hidden="true" width={96} height={40} />
            : <span className="listing-thumb" aria-hidden="true">{listing.game.slice(0, 2).toUpperCase()}</span>}
          <span className="listing-copy"><strong>{listing.title}</strong><small>{listing.detail || listing.game}</small></span>
        </div>
      </td>
      <td role="cell"><span className={`status-chip listing-status status-${statusTones[listing.status]}`}>{listing.status}</span></td>
      <td role="cell" className="sales-price">{formatListingPrice(listing.price)}</td>
      <td role="cell">
        <div className="listing-actions">
          <button type="button" className="row-action row-action-edit" data-action="edit" data-listing-id={listing.id}
            aria-label={`Редактировать: ${listing.title}`} title="Редактировать" onClick={() => edit(listing)}>✎</button>
          <button type="button" className="row-action row-action-delete" data-action="delete" data-listing-id={listing.id}
            aria-label={`Удалить: ${listing.title}`} title="Удалить" onClick={() => remove(listing)}>×</button>
        </div>
      </td>
    </tr>;
  }

  return (
    <main id="sales-view" className="content" data-view={mode ?? undefined} hidden={!mode}>
      <header className="page-heading sales-heading">
        <h1 id="seller-heading">{mode === "listings" ? "Мои объявления" : "Мои продажи"}</h1>
        <button id="new-listing" onClick={() => setCompose(true)} className="button button-primary" type="button" aria-haspopup="dialog">
          <span className="icon-plus" aria-hidden="true">+</span> Новое объявление
        </button>
      </header>
      <p id="sales-feedback" className="feedback sales-feedback" role="status">{feedback}</p>

      <SalesAnalytics active={mode === 'sales'} period={period} setPeriod={setPeriod} balance={balance} onFeedback={setFeedback} />
      <div id="sales-workspace" className="sales-workspace">
        <div className="listing-filters" role="group" aria-label="Фильтры объявлений">
          <label className="listing-search-field">
            <span className="sr-only">Поиск объявлений</span>
            <span className="search-icon" aria-hidden="true"></span>
            <input id="listing-search" value={query} onChange={(event) => setQuery(event.currentTarget.value)} className="sales-field" type="search" placeholder="ПОИСК ОБЪЯВЛЕНИЙ" />
          </label>
          <label className="sales-select">
            <span className="sr-only">Игра или категория</span>
            <select id="listing-game" value={game} onChange={(event) => setGame(event.currentTarget.value)} className="sales-field">
              <option value="">Все игры</option>{listingCategories.map((category) => <option key={category}>{category}</option>)}
            </select>
          </label>
          <label className="sales-select">
            <span className="sr-only">Статус объявления</span>
            <select id="listing-status" ref={statusFilter} value={status} onChange={(event) => setStatus(event.currentTarget.value)} className="sales-field">
              <option value="">Все статусы</option><option>Черновик</option><option>Активно</option><option>На модерации</option><option>Продано</option>
            </select>
          </label>
        </div>
        <section className="panel sales-listings" aria-labelledby="listings-title">
          <div className="panel-heading listing-results">
            <h2 id="listings-title">МОИ ОБЪЯВЛЕНИЯ</h2>
            <span id="listing-count" role="status" aria-label="Найдено объявлений">{filtered.length}</span>
          </div>
          <div className="sales-table-content">
            <table className="sales-table" role="table" aria-labelledby="listings-title">
              <thead role="rowgroup">
                <tr role="row">
                  <th scope="col" role="columnheader">Объявление</th><th scope="col" role="columnheader">Статус</th>
                  <th scope="col" role="columnheader">Цена</th><th scope="col" role="columnheader"><span className="sr-only">Действия</span></th>
                </tr>
              </thead>
              <tbody id="sales-listings" ref={table} role="rowgroup">{filtered.map(listingRow)}</tbody>
            </table>
            <p id="sales-empty" className="sales-empty" hidden={filtered.length > 0}>Нет объявлений, которые подходят этому фильтру.</p>
          </div>
        </section>
        <SalesActivity active={mode === 'sales'} onOpen={showLog} />
      </div>
      <NewListing active={compose} seller={seller} onClose={() => setCompose(false)} onSave={addDraft} />
      <ListingEditor listing={editedListing} status={draftStatus} setStatus={setDraftStatus}
        onClose={() => setEditedId(undefined)} onSave={saveStatus} />
    </main>
  );
}
