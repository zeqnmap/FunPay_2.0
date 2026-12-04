import { gameCovers } from '../../../marketplace/scripts/games.mjs';
import { demoPurchases } from './demo-data.mjs';
import { confirmPurchase, filterPurchases, purchaseStatuses } from './purchases.mjs';

const list = document.querySelector('#purchase-list');
const rowTemplate = document.querySelector('#purchase-row');
const filters = document.querySelector('#purchase-filters');
const search = document.querySelector('#purchases-search');
const count = document.querySelector('#purchases-count');
const empty = document.querySelector('#purchases-empty');
const emptyTitle = document.querySelector('#purchases-empty-title');
const emptyMessage = document.querySelector('#purchases-empty-message');
const resetFilters = document.querySelector('#reset-purchase-filters');
const emptyCatalog = document.querySelector('#purchases-empty-catalog');
const attention = document.querySelector('#purchase-attention');
const attentionSummary = document.querySelector('#purchase-attention-summary');
const reviewPurchase = document.querySelector('#review-purchase');
const historyHeading = document.querySelector('#purchases-history-title');
const dialog = document.querySelector('#purchase-dialog');
const dialogClose = dialog.querySelector('.close-button');
const dialogStatus = document.querySelector('#purchase-dialog-status');
const confirmButton = document.querySelector('#confirm-purchase');
const copyButton = document.querySelector('#copy-purchase-id');
const feedback = document.querySelector('#purchase-feedback');
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const calendar = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeZone: 'UTC' });

let orders = demoPurchases;
let group = 'all';
let openId;
let openingControl;

function fillStatus(element, order) {
  element.textContent = purchaseStatuses[order.status].label;
  element.dataset.status = order.status;
}

function createOrderRow(order) {
  const row = rowTemplate.content.firstElementChild.cloneNode(true);
  row.querySelector('.purchase-cover').src = gameCovers.get(order.cover);
  row.querySelector('.purchase-category').textContent = order.category;
  row.querySelector('.purchase-product-title').textContent = order.title;
  row.querySelector('.purchase-id').textContent = order.id;
  row.querySelector('.purchase-seller').textContent = order.seller;
  fillStatus(row.querySelector('.purchase-status'), order);
  const date = row.querySelector('.purchase-date');
  date.dateTime = order.date;
  date.textContent = calendar.format(new Date(order.date));
  row.querySelector('.purchase-price').textContent = money.format(order.price);
  const details = row.querySelector('.purchase-details');
  details.dataset.orderId = order.id;
  details.setAttribute('aria-label', `Детали заказа ${order.id}: ${order.title}`);
  return row;
}

function render() {
  const visible = filterPurchases(orders, group, search.value);
  for (const button of filters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.purchaseFilter === group));
  }

  count.textContent = `Показано ${visible.length} из ${orders.length}`;
  list.replaceChildren(...visible.map(createOrderRow));
  list.hidden = visible.length === 0;
  empty.hidden = visible.length > 0;
  emptyTitle.textContent = orders.length ? 'Заказы не найдены' : 'Покупок пока нет';
  emptyMessage.textContent = orders.length
    ? 'Измените запрос или выберите другой статус.'
    : 'Оформленные заказы появятся здесь.';
  resetFilters.hidden = orders.length === 0;
  emptyCatalog.hidden = orders.length > 0;

  const awaiting = orders.filter((order) => order.status === 'delivered');
  attention.hidden = awaiting.length === 0;
  if (awaiting.length > 0) {
    reviewPurchase.dataset.orderId = awaiting[0].id;
    attentionSummary.textContent = awaiting.length === 1
      ? `${awaiting[0].title} · ${awaiting[0].id}`
      : `${awaiting[0].title} · ${awaiting[0].id} (+${awaiting.length - 1})`;
  }
}

function renderDialog(order) {
  dialog.querySelector('#purchase-dialog-id').textContent = order.id;
  dialog.querySelector('#purchase-dialog-title').textContent = order.title;
  fillStatus(dialogStatus, order);
  dialog.querySelector('#purchase-dialog-guidance').textContent = purchaseStatuses[order.status].guidance;
  dialog.querySelector('#purchase-dialog-seller').textContent = order.seller;
  dialog.querySelector('#purchase-dialog-date').textContent = calendar.format(new Date(order.date));
  dialog.querySelector('#purchase-dialog-price').textContent = money.format(order.price);
  confirmButton.hidden = order.status !== 'delivered';
}

function showDetails(control) {
  const order = orders.find(({ id }) => id === control.dataset.orderId);
  if (!order) return;
  openId = order.id;
  openingControl = control;
  feedback.textContent = '';
  renderDialog(order);
  dialog.showModal();
}

search.addEventListener('input', render);
filters.addEventListener('click', (event) => {
  const button = event.target.closest('[data-purchase-filter]');
  if (!button || button.dataset.purchaseFilter === group) return;
  group = button.dataset.purchaseFilter;
  render();
});
export function searchPurchases(query) {
  search.value = query;
  group = 'all';
  render();
}

export function getPurchase(id) {
  return orders.find((order) => order.id === id);
}

resetFilters.addEventListener('click', () => {
  searchPurchases('');
  search.focus();
});
list.addEventListener('click', (event) => {
  const control = event.target.closest('.purchase-details');
  if (control) showDetails(control);
});
reviewPurchase.addEventListener('click', () => showDetails(reviewPurchase));

confirmButton.addEventListener('click', () => {
  const order = orders.find(({ id }) => id === openId);
  if (order?.status !== 'delivered') return;
  orders = confirmPurchase(orders, openId);
  render();
  renderDialog(orders.find(({ id }) => id === openId));
  dialogClose.focus();
  feedback.textContent = 'Получение подтверждено в демо. Заказ перенесён в завершённые.';
});

copyButton.addEventListener('click', async () => {
  const id = openId;
  let message = 'Номер скопирован.';
  try {
    await navigator.clipboard.writeText(id);
  } catch {
    message = `Не удалось скопировать. Номер заказа — ${id}.`;
  }
  if (dialog.open && openId === id) feedback.textContent = message;
});

dialog.addEventListener('close', () => {
  const sameAttentionOrder = !attention.hidden && reviewPurchase.dataset.orderId === openId;
  const rowControl = [...list.querySelectorAll('.purchase-details')].find((button) => button.dataset.orderId === openId);
  const focusTarget = openingControl === reviewPurchase && sameAttentionOrder ? reviewPurchase : rowControl ?? historyHeading;
  focusTarget.focus();
  openId = undefined;
  openingControl = undefined;
});

render();
