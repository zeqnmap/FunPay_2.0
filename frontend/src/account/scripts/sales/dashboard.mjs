import {
  demoSales, earningsChangePercent, earningsSharePercent, filterSalesListings, nearestEarningsPointIndex,
  removeListing, sumEarnings, updateListingStatus,
} from './sales.mjs';
import { formatListingPrice } from '../listings/listings.mjs';

const salesView = document.querySelector("#sales-view");
const salesListings = document.querySelector('#sales-listings');
const listingSearch = document.querySelector('#listing-search');
const listingGame = document.querySelector('#listing-game');
const listingStatus = document.querySelector('#listing-status');
const listingCount = document.querySelector('#listing-count');
const salesEmpty = document.querySelector('#sales-empty');
const earningsChart = document.querySelector('#earnings-chart');
const earningsLabels = document.querySelector('#earnings-labels');
const earningsPoint = document.querySelector('#earnings-point');
const earningsTooltip = document.querySelector('#earnings-tooltip');
const salesBarChart = document.querySelector('#sales-bar-chart');
const salesBarLabels = document.querySelector('#sales-bar-labels');
const salesBarTooltip = document.querySelector('#sales-bar-tooltip');
const [salesBarDate, salesBarRevenue, salesBarChange] = salesBarTooltip.children;
const salesPeriod = document.querySelector('#sales-period');
const listingDialog = document.querySelector('#listing-dialog');
const listingForm = document.querySelector('#listing-form');
const listingDialogName = document.querySelector('#listing-dialog-name');
const listingDialogDescription = document.querySelector('#listing-dialog-description');
const listingStatusInput = document.querySelector('#listing-status-input');
const salesFeedback = document.querySelector('#sales-feedback');
let listingsState = demoSales.listings;
let nextListingId = Math.max(...listingsState.map(({ id }) => id), 0) + 1;
let selectedListingId = null;
let earningsChartState = null;
let activeEarningsIndex = -1;
let activeSalesBar = null;
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const signedPercent = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });

function createSalesRow(listing) {
  const row = document.createElement('tr');
  row.setAttribute('role', 'row');
  const details = document.createElement('td');
  const product = document.createElement('div');
  product.className = 'listing-product';
  const thumbnail = document.createElement(listing.cover ? 'canvas' : 'span');
  thumbnail.className = 'listing-thumb';
  thumbnail.setAttribute('aria-hidden', 'true');
  if (listing.cover) {
    thumbnail.width = 96;
    thumbnail.height = 40;
    thumbnail.getContext('2d').drawImage(listing.cover, 0, 0, thumbnail.width, thumbnail.height);
  } else {
    thumbnail.textContent = listing.game.slice(0, 2).toUpperCase();
  }
  const copy = document.createElement('span');
  copy.className = 'listing-copy';
  const title = document.createElement('strong');
  title.textContent = listing.title;
  const description = document.createElement('small');
  description.textContent = listing.detail || listing.game;
  copy.append(title, description);
  product.append(thumbnail, copy);
  details.append(product);

  const status = document.createElement('td');
  const statusChip = document.createElement('span');
  const tone = { Черновик: 'draft', Активно: 'active', 'На модерации': 'pending', Продано: 'sold' };
  statusChip.className = `status-chip listing-status status-${tone[listing.status]}`;
  statusChip.textContent = listing.status;
  status.append(statusChip);

  const price = document.createElement('td');
  price.className = 'sales-price';
  price.textContent = formatListingPrice(listing.price);

  const action = document.createElement('td');
  const actions = document.createElement('div');
  actions.className = 'listing-actions';
  for (const [actionName, label, symbol] of [['edit', 'Редактировать', '✎'], ['delete', 'Удалить', '×']]) {
    const actionButton = document.createElement('button');
    actionButton.type = 'button';
    actionButton.className = `row-action row-action-${actionName}`;
    actionButton.dataset.action = actionName;
    actionButton.dataset.listingId = listing.id;
    actionButton.setAttribute('aria-label', `${label}: ${listing.title}`);
    actionButton.title = label;
    actionButton.textContent = symbol;
    actions.append(actionButton);
  }
  action.append(actions);
  for (const cell of [details, status, price, action]) {
    cell.setAttribute('role', 'cell');
    row.append(cell);
  }
  return row;
}

function drawChartLabels(container, labels) {
  container.replaceChildren(...labels.map((label) => {
    const item = document.createElement('span');
    item.textContent = label;
    return item;
  }));
}

function compactChartLabel(label) {
  return label
    .replace(' ноября', '')
    .replace('Нед. ', 'Н');
}

function prepareCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(rect.width * ratio));
  canvas.height = Math.max(1, Math.round(rect.height * ratio));
  const context = canvas.getContext('2d');
  context.scale(ratio, ratio);
  return { context, width: rect.width, height: rect.height };
}

function drawGrid(context, width, height, left, bottom) {
  context.strokeStyle = 'rgba(173, 181, 212, 0.13)';
  context.lineWidth = 1;
  for (let row = 0; row < 4; row += 1) {
    const y = 12 + ((height - bottom - 12) / 3) * row;
    context.beginPath();
    context.moveTo(left, y);
    context.lineTo(width - 8, y);
    context.stroke();
  }
}

function lineChartPoints(width, height, values) {
  const left = 9;
  const bottom = 8;
  const top = 10;
  const right = 9;
  const maxValue = Math.max(...values) * 1.15;
  const chartHeight = height - top - bottom;
  const step = (width - left - right) / (values.length - 1);
  return values.map((value, index) => ({ x: left + step * index, y: top + chartHeight - (value / maxValue) * chartHeight }));
}

function drawLineChart(canvas, values) {
  const { context, width, height } = prepareCanvas(canvas);
  const left = 9;
  const bottom = 8;
  const top = 10;
  const points = lineChartPoints(width, height, values);
  drawGrid(context, width, height, left, bottom);
  const fill = context.createLinearGradient(0, top, 0, height);
  fill.addColorStop(0, '#a9b5ff40');
  fill.addColorStop(1, '#a9b5ff00');
  context.beginPath();
  context.moveTo(points[0].x, height - bottom);
  points.forEach(({ x, y }) => context.lineTo(x, y));
  context.lineTo(points.at(-1).x, height - bottom);
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  context.beginPath();
  points.forEach(({ x, y }, index) => (index === 0 ? context.moveTo(x, y) : context.lineTo(x, y)));
  context.strokeStyle = '#a9b5ff';
  context.lineWidth = 2.5;
  context.stroke();
  return { points, width };
}

function hideEarningsPoint() {
  activeEarningsIndex = -1;
  earningsPoint.hidden = true;
  earningsTooltip.hidden = true;
  earningsChart.removeAttribute('aria-describedby');
}

function showEarningsPointForPointer(event) {
  if (!earningsChartState) return;
  const { labels, values, points } = earningsChartState;
  const pointerX = event.clientX - earningsChart.getBoundingClientRect().left;
  const index = nearestEarningsPointIndex(points, pointerX);
  if (index < 0 || index === activeEarningsIndex) return;
  activeEarningsIndex = index;

  const point = points[index];
  earningsPoint.style.left = `${point.x}px`;
  earningsPoint.style.top = `${point.y}px`;
  earningsPoint.hidden = false;
  const percentage = earningsSharePercent(values, index);
  earningsTooltip.innerHTML = `<span>${labels[index]}</span><strong>${percentage.toLocaleString('ru-RU', { maximumFractionDigits: 1 })}%</strong><small>${rubles.format(values[index])} выручки</small>`;
  earningsTooltip.style.left = `${Math.min(Math.max(point.x, 58), earningsChartState.width - 58)}px`;
  earningsTooltip.style.top = `${point.y - 10}px`;
  earningsTooltip.hidden = false;
  earningsChart.setAttribute('aria-describedby', 'earnings-tooltip');
}

function positionSalesBarTooltip(bar) {
  const chart = salesBarChart.getBoundingClientRect();
  const rect = bar.getBoundingClientRect();
  const center = rect.left - chart.left + rect.width / 2;
  const halfTooltip = salesBarTooltip.offsetWidth / 2;
  salesBarTooltip.style.left = `${Math.min(Math.max(center, halfTooltip), chart.width - halfTooltip)}px`;
  salesBarTooltip.style.top = `${rect.top - chart.top - 8}px`;
}

function hideSalesBar() {
  activeSalesBar?.classList.remove('is-active');
  activeSalesBar = null;
  salesBarTooltip.hidden = true;
}

function renderSalesBars(period, daily) {
  hideSalesBar();
  const { earnings, labels } = period;
  const maxValue = Math.max(1, ...earnings) * 1.15;
  salesBarChart.replaceChildren(...earnings.map((value, index) => {
    const bar = document.createElement('button');
    bar.type = 'button';
    bar.className = 'sales-bar';
    bar.style.height = `${(value / maxValue) * 100}%`;

    const date = labels[index];
    const revenue = `Выручка ${rubles.format(value)}`;
    const change = earningsChangePercent(earnings, index);
    let comparison = daily ? 'Нет данных за предыдущий день' : 'Нет данных за предыдущий интервал';
    if (change !== null) {
      const baseline = daily ? 'к предыдущему дню' : 'к предыдущему интервалу';
      comparison = `${signedPercent.format(change)}% ${baseline}`;
    } else if (index > 0) {
      comparison = 'Изменение в процентах недоступно';
    }
    bar.setAttribute('aria-label', `${date}. ${revenue}. ${comparison}`);

    const show = () => {
      if (activeSalesBar === bar) return;
      activeSalesBar?.classList.remove('is-active');
      activeSalesBar = bar;
      bar.classList.add('is-active');
      salesBarDate.textContent = date;
      salesBarRevenue.textContent = revenue;
      salesBarChange.textContent = comparison;
      salesBarChange.classList.toggle('positive-change', change > 0);
      salesBarChange.classList.toggle('negative-change', change < 0);
      salesBarTooltip.hidden = false;
      positionSalesBarTooltip(bar);
    };
    bar.addEventListener('pointerenter', show);
    bar.addEventListener('focus', show);
    bar.addEventListener('click', show);
    bar.addEventListener('pointerleave', () => {
      if (activeSalesBar === bar && !bar.matches(':focus-visible')) hideSalesBar();
    });
    bar.addEventListener('blur', () => {
      if (activeSalesBar === bar && !bar.matches(':hover')) hideSalesBar();
    });
    return bar;
  }));
}

export function renderListings() {
  const filtered = filterSalesListings(listingsState, listingSearch.value, listingGame.value, listingStatus.value);
  listingCount.textContent = filtered.length;
  salesEmpty.hidden = filtered.length > 0;
  salesListings.replaceChildren(...filtered.map(createSalesRow));
}

function renderEarningsChart(period) {
  earningsChartState = { ...drawLineChart(earningsChart, period.earnings), labels: period.labels, values: period.earnings };
  hideEarningsPoint();
}

export function renderBalance() {
  const balance = rubles.format(demoSales.balance);
  document.querySelector('#sales-balance').textContent = balance;
  document.querySelector('#overview-balance').textContent = balance;
}

function renderAnalytics() {
  const period = demoSales.periods[salesPeriod.value];
  renderBalance();
  document.querySelector('#sales-total').textContent = rubles.format(period.total);
  document.querySelector('#sales-orders').textContent = period.orders;
  const change = `+${period.change.toLocaleString('ru-RU')}%`;
  document.querySelector('#sales-change').textContent = change;
  document.querySelector('#earnings-change').textContent = change;
  document.querySelector('#earnings-title').textContent = `Последние ${period.label}`;
  document.querySelector('#statistics-title').textContent = `За ${period.label}`;
  earningsChart.setAttribute('aria-label', `Линейный график выручки за последние ${period.label}`);
  salesBarChart.setAttribute('aria-label', `Столбчатая диаграмма выручки за последние ${period.label}`);
  renderEarningsChart(period);
  renderSalesBars(period, salesPeriod.value === 'week');
  drawChartLabels(earningsLabels, period.labels.map((label) => label.replace(' ноября', ' нояб.')));
  drawChartLabels(salesBarLabels, period.labels.map(compactChartLabel));
}

export function renderSales() {
  renderListings();
  renderAnalytics();
}

function openListingEditor(listingId) {
  const listing = listingsState.find(({ id }) => id === listingId);
  if (!listing) return;
  selectedListingId = listing.id;
  listingDialogName.textContent = listing.title;
  listingDialogDescription.textContent = listing.description ?? '';
  listingDialogDescription.hidden = !listing.description;
  listingStatusInput.value = listing.status;
  listingDialog.showModal();
  listingStatusInput.focus();
}

function closeListingEditor() {
  listingDialog.close();
  selectedListingId = null;
}

listingSearch.addEventListener('input', renderListings);
listingGame.addEventListener('change', renderListings);
listingStatus.addEventListener('change', renderListings);
salesPeriod.addEventListener('change', renderAnalytics);
earningsChart.addEventListener('pointerenter', showEarningsPointForPointer);
earningsChart.addEventListener('pointermove', showEarningsPointForPointer);
earningsChart.addEventListener('pointerleave', hideEarningsPoint);
salesListings.addEventListener('click', (event) => {
  const action = event.target.closest('[data-action]');
  if (!action) return;
  const listingId = Number(action.dataset.listingId);
  const listing = listingsState.find(({ id }) => id === listingId);
  if (!listing) return;
  if (action.dataset.action === 'edit') {
    openListingEditor(listingId);
    return;
  }
  if (window.confirm(`Удалить «${listing.title}» из демо-витрины?`)) {
    listingsState = removeListing(listingsState, listingId);
    renderListings();
    salesFeedback.textContent = `Объявление «${listing.title}» удалено из демо-витрины.`;
  }
});
document.querySelector('#close-listing-dialog').addEventListener('click', closeListingEditor);
document.querySelector('#cancel-listing-dialog').addEventListener('click', closeListingEditor);
listingForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const listing = listingsState.find(({ id }) => id === selectedListingId);
  if (!listing) return;
  listingsState = updateListingStatus(listingsState, listing.id, listingStatusInput.value);
  renderListings();
  salesFeedback.textContent = `У объявления «${listing.title}» новый статус «${listingStatusInput.value}».`;
  closeListingEditor();
  const editButton = salesListings.querySelector(`[data-action="edit"][data-listing-id="${listing.id}"]`);
  (editButton ?? listingStatus).focus();
});
document.querySelector('#withdraw').addEventListener('click', () => {
  salesFeedback.textContent = 'Заявка на выплату будет доступна после подключения платежного контура.';
});
document.querySelector('#add-funds').addEventListener('click', () => {
  salesFeedback.textContent = 'Пополнение доступно после подключения тестового платежного контура.';
});
export function addListingDraft(draft) {
  listingsState = [{ ...draft, id: nextListingId++, status: 'Черновик' }, ...listingsState];
  listingSearch.value = '';
  listingGame.value = '';
  listingStatus.value = '';
  renderListings();
  salesFeedback.textContent = 'Черновик добавлен в «Мои объявления» до обновления страницы.';
}
document.querySelector('#open-log').addEventListener('click', () => {
  const period = demoSales.periods[salesPeriod.value];
  salesFeedback.textContent = `За ${period.label} учтено ${sumEarnings(period.earnings).toLocaleString('ru-RU')} ₽ демонстрационной выручки.`;
});

window.addEventListener('resize', () => {
  if (salesView.hidden || salesView.dataset.view !== 'sales') return;
  renderEarningsChart(demoSales.periods[salesPeriod.value]);
  if (activeSalesBar) positionSalesBarTooltip(activeSalesBar);
});
