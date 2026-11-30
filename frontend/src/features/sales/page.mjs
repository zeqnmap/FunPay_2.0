import { demoSales, earningsSharePercent, filterSalesListings, removeListing, sumEarnings, updateListingStatus } from './sales.mjs';

const salesView = document.querySelector("#sales-view");
const salesListings = document.querySelector('#sales-listings');
const listingSearch = document.querySelector('#listing-search');
const listingGame = document.querySelector('#listing-game');
const listingStatus = document.querySelector('#listing-status');
const listingCount = document.querySelector('#listing-count');
const salesEmpty = document.querySelector('#sales-empty');
const earningsChart = document.querySelector('#earnings-chart');
const earningsLabels = document.querySelector('#earnings-labels');
const earningsTooltip = document.querySelector('#earnings-tooltip');
const salesBarChart = document.querySelector('#sales-bar-chart');
const salesBarLabels = document.querySelector('#sales-bar-labels');
const salesPeriod = document.querySelector('#sales-period');
const listingDialog = document.querySelector('#listing-dialog');
const listingForm = document.querySelector('#listing-form');
const listingDialogName = document.querySelector('#listing-dialog-name');
const listingStatusInput = document.querySelector('#listing-status-input');
const salesFeedback = document.querySelector('#sales-feedback');
let listingsState = demoSales.listings;
let selectedListingId = null;
let earningsChartState = null;
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });

function createSalesRow(listing) {
  const row = document.createElement('tr');
  row.setAttribute('role', 'row');
  const details = document.createElement('td');
  const product = document.createElement('div');
  product.className = 'listing-product';
  const thumbnail = document.createElement('span');
  thumbnail.className = 'listing-thumb';
  thumbnail.setAttribute('aria-hidden', 'true');
  thumbnail.textContent = listing.game.slice(0, 2).toUpperCase();
  const copy = document.createElement('span');
  copy.className = 'listing-copy';
  const title = document.createElement('strong');
  title.textContent = listing.title;
  const description = document.createElement('small');
  description.textContent = listing.detail;
  copy.append(title, description);
  product.append(thumbnail, copy);
  details.append(product);

  const status = document.createElement('td');
  const statusChip = document.createElement('span');
  const tone = { Активно: 'active', 'На модерации': 'pending', Продано: 'sold' };
  statusChip.className = `status-chip listing-status status-${tone[listing.status]}`;
  statusChip.textContent = listing.status;
  status.append(statusChip);

  const price = document.createElement('td');
  price.className = 'sales-price';
  price.textContent = rubles.format(listing.price);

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
    .replace(' нояб.', '')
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
  const finalPoint = points.at(-1);
  context.fillStyle = '#d4ccff';
  context.beginPath();
  context.arc(finalPoint.x, finalPoint.y, 4, 0, Math.PI * 2);
  context.fill();
  return { points, width, height };
}

function hideEarningsTooltip() {
  earningsTooltip.hidden = true;
  earningsChart.removeAttribute('aria-describedby');
}

function showEarningsTooltip(index) {
  if (!earningsChartState) return;
  const { labels, values, points } = earningsChartState;
  const point = points[index];
  const percentage = earningsSharePercent(values, index);
  earningsTooltip.innerHTML = `<span>${labels[index]}</span><strong>${percentage.toLocaleString('ru-RU', { maximumFractionDigits: 1 })}%</strong><small>${rubles.format(values[index])} выручки</small>`;
  earningsTooltip.style.left = `${Math.min(Math.max(point.x, 58), earningsChartState.width - 58)}px`;
  earningsTooltip.style.top = `${Math.max(point.y - 12, 6)}px`;
  earningsTooltip.hidden = false;
  earningsChart.setAttribute('aria-describedby', 'earnings-tooltip');
}

function showEarningsTooltipForPointer(event) {
  if (!earningsChartState) return;
  const rect = earningsChart.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const { points } = earningsChartState;
  let closest = { index: 0, distance: Number.POSITIVE_INFINITY };
  points.forEach((point, index) => {
    const distance = Math.hypot(x - point.x, y - point.y);
    if (distance < closest.distance) closest = { index, distance };
  });
  if (closest.distance > 24) {
    hideEarningsTooltip();
    return;
  }
  showEarningsTooltip(closest.index);
}

function drawBarChart(canvas, values) {
  const { context, width, height } = prepareCanvas(canvas);
  const left = 8;
  const bottom = 8;
  const top = 10;
  const gap = Math.max(6, width / 50);
  const maxValue = Math.max(...values) * 1.15;
  const chartHeight = height - top - bottom;
  const barWidth = (width - left * 2 - gap * (values.length - 1)) / values.length;
  drawGrid(context, width, height, left, bottom);
  values.forEach((value, index) => {
    const barHeight = Math.max(4, (value / maxValue) * chartHeight);
    const x = left + index * (barWidth + gap);
    const y = height - bottom - barHeight;
    context.fillStyle = index === values.length - 1 ? '#a9b5ff' : '#625786';
    context.beginPath();
    context.roundRect(x, y, barWidth, barHeight, Math.min(5, barWidth / 3));
    context.fill();
  });
}

function renderListings() {
  const filtered = filterSalesListings(listingsState, listingSearch.value, listingGame.value, listingStatus.value);
  listingCount.textContent = filtered.length;
  salesEmpty.hidden = filtered.length > 0;
  salesListings.replaceChildren(...filtered.map(createSalesRow));
}

function renderAnalytics() {
  const period = demoSales.periods[salesPeriod.value];
  document.querySelector('#sales-balance').textContent = rubles.format(demoSales.balance);
  document.querySelector('#sales-total').textContent = rubles.format(period.total);
  document.querySelector('#sales-orders').textContent = period.orders;
  const change = `+${period.change.toLocaleString('ru-RU')}%`;
  document.querySelector('#sales-change').textContent = change;
  document.querySelector('#earnings-change').textContent = change;
  document.querySelector('#earnings-title').textContent = `Последние ${period.label}`;
  document.querySelector('#statistics-title').textContent = `За ${period.label}`;
  earningsChart.setAttribute('aria-label', `Линейный график выручки за последние ${period.label}`);
  salesBarChart.setAttribute('aria-label', `Столбчатая диаграмма выручки за последние ${period.label}`);
  earningsChartState = { ...drawLineChart(earningsChart, period.earnings), labels: period.labels, values: period.earnings };
  hideEarningsTooltip();
  drawBarChart(salesBarChart, period.earnings);
  drawChartLabels(earningsLabels, period.labels);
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
earningsChart.addEventListener('pointermove', showEarningsTooltipForPointer);
earningsChart.addEventListener('pointerleave', hideEarningsTooltip);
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
document.querySelector('#new-listing').addEventListener('click', () => {
  salesFeedback.textContent = 'Форма нового объявления будет добавлена следующим шагом демо.';
});
document.querySelector('#open-log').addEventListener('click', () => {
  const period = demoSales.periods[salesPeriod.value];
  salesFeedback.textContent = `За ${period.label} учтено ${sumEarnings(period.earnings).toLocaleString('ru-RU')} ₽ демонстрационной выручки.`;
});

window.addEventListener('resize', () => {
  if (!salesView.hidden) renderAnalytics();
});
