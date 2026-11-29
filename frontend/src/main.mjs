import { demoProfile, togglePreference, updateProfile } from './features/account/account.mjs';
import { demoSales, earningsSharePercent, filterSalesListings, removeListing, sumEarnings, updateListingStatus } from './features/sales/sales.mjs';

const preferences = document.querySelector('#preferences');
const feedback = document.querySelector('#feedback');
const dialog = document.querySelector('#profile-dialog');
const form = document.querySelector('#profile-form');
const dialogTitle = document.querySelector('#dialog-title');
const dialogNote = document.querySelector('#dialog-note');
const contactField = document.querySelector('#contact-field');
const contactInput = document.querySelector('#contact-input');
const nameInput = document.querySelector('#profile-name-input');
const handleInput = document.querySelector('#profile-handle-input');
const accountMenu = document.querySelector('#account-menu');
const accountPopover = document.querySelector('#account-popover');
const profileView = document.querySelector('#profile-view');
const salesView = document.querySelector('#sales-view');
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
let profile = demoProfile;
let contactTarget = '';
let listingsState = demoSales.listings;
let selectedListingId = null;
let earningsChartState = null;
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });

function initials(name) {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2);
}

function preferenceMarkup(preference) {
  const mark = preference.id === 'twoFactor' ? '2' : preference.id === 'emailNotifications' ? '@' : 'О';
  return `<div class="setting-row preference-row"><div class="preference-copy"><span class="setting-icon">${mark}</span><span><strong>${preference.title}</strong><small>${preference.description}</small></span></div><button class="switch" type="button" data-preference="${preference.id}" aria-pressed="${preference.enabled}" aria-label="${preference.title}: ${preference.enabled ? 'включено' : 'выключено'}"><span></span></button></div>`;
}

function render() {
  document.querySelectorAll('[data-profile-name]').forEach((element) => { element.textContent = profile.name; });
  document.querySelectorAll('[data-profile-handle]').forEach((element) => { element.textContent = profile.handle; });
  document.querySelector('[data-profile-email]').textContent = profile.email;
  document.querySelector('[data-profile-phone]').textContent = profile.phone;
  document.querySelector('.account-menu-name').textContent = profile.name.split(' ')[0];
  document.querySelector('.mini-avatar').textContent = initials(profile.name);
  document.querySelector('.profile-avatar span').textContent = initials(profile.name);
  preferences.innerHTML = profile.preferences.map(preferenceMarkup).join('');
}

function createSalesRow(listing) {
  const row = document.createElement('tr');
  const details = document.createElement('td');
  const product = document.createElement('div');
  product.className = 'listing-product';
  const thumbnail = document.createElement('span');
  thumbnail.className = `listing-thumb tone-${listing.tone}`;
  thumbnail.textContent = listing.game.slice(0, 1);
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
  statusChip.className = `listing-status status-${listing.status === 'Активно' ? 'active' : listing.status === 'Продано' ? 'sold' : 'pending'}`;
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
  row.append(details, status, price, action);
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
  fill.addColorStop(0, 'rgba(102, 229, 151, 0.30)');
  fill.addColorStop(1, 'rgba(102, 229, 151, 0)');
  context.beginPath();
  context.moveTo(points[0].x, height - bottom);
  points.forEach(({ x, y }) => context.lineTo(x, y));
  context.lineTo(points.at(-1).x, height - bottom);
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  context.beginPath();
  points.forEach(({ x, y }, index) => (index === 0 ? context.moveTo(x, y) : context.lineTo(x, y)));
  context.strokeStyle = '#62d992';
  context.lineWidth = 2.5;
  context.stroke();
  const finalPoint = points.at(-1);
  context.fillStyle = '#62d992';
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
    const gradient = context.createLinearGradient(0, y, 0, height - bottom);
    gradient.addColorStop(0, '#aeb9ff');
    gradient.addColorStop(1, '#5268e9');
    context.fillStyle = gradient;
    context.beginPath();
    context.roundRect(x, y, barWidth, barHeight, Math.min(5, barWidth / 3));
    context.fill();
  });
}

function renderSales() {
  const period = demoSales.periods[salesPeriod.value];
  document.querySelector('#sales-balance').textContent = rubles.format(demoSales.balance);
  document.querySelector('#sales-total').textContent = rubles.format(period.total);
  document.querySelector('#sales-orders').textContent = period.orders;
  document.querySelector('#sales-change').textContent = `+${period.change}%`;
  document.querySelector('#earnings-change').textContent = `+${period.change}%`;
  document.querySelector('#earnings-title').textContent = `Последние ${period.label}`;
  document.querySelector('#statistics-title').textContent = `За ${period.label}`;
  earningsChart.setAttribute('aria-label', `Линейный график выручки за последние ${period.label}`);
  salesBarChart.setAttribute('aria-label', `Столбчатая диаграмма продаж за последние ${period.label}`);
  const filtered = filterSalesListings(listingsState, listingSearch.value, listingGame.value, listingStatus.value);
  listingCount.textContent = filtered.length;
  salesEmpty.hidden = filtered.length > 0;
  salesListings.replaceChildren(...filtered.map(createSalesRow));
  earningsChartState = { ...drawLineChart(earningsChart, period.earnings), labels: period.labels, values: period.earnings };
  hideEarningsTooltip();
  drawBarChart(salesBarChart, period.earnings);
  drawChartLabels(earningsLabels, period.labels);
  drawChartLabels(salesBarLabels, period.labels.map(compactChartLabel));
}

function showView(view) {
  const isSales = view === 'sales';
  profileView.hidden = isSales;
  salesView.hidden = !isSales;
  document.querySelectorAll('[data-view]').forEach((button) => button.classList.toggle('is-active', button.dataset.view === view));
  document.querySelector('.sidebar-link[href="#profile"]').classList.toggle('is-active', !isSales);
  document.querySelector('.sidebar-link[href="#listings"]').classList.toggle('is-active', isSales);
  if (isSales) renderSales();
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

function openProfileEditor() {
  contactTarget = '';
  dialogTitle.textContent = 'Редактировать профиль';
  dialogNote.textContent = 'Эти данные отображаются в вашем профиле продавца.';
  contactField.hidden = true;
  nameInput.value = profile.name;
  handleInput.value = profile.handle;
  dialog.showModal();
  nameInput.focus();
}

function openContactEditor(target) {
  contactTarget = target;
  const isPassword = target === 'password';
  dialogTitle.textContent = isPassword ? 'Обновить пароль' : `Изменить ${target === 'email' ? 'почту' : 'телефон'}`;
  dialogNote.textContent = isPassword ? 'В демо пароль не сохраняется, но мы покажем результат действия.' : 'Новое значение сохранится только в демонстрационных данных.';
  contactField.hidden = false;
  contactField.firstChild.textContent = isPassword ? 'Новый пароль' : target === 'email' ? 'Новая почта' : 'Новый телефон';
  contactInput.type = isPassword ? 'password' : target === 'email' ? 'email' : 'tel';
  contactInput.value = isPassword ? '' : profile[target];
  nameInput.value = profile.name;
  handleInput.value = profile.handle;
  dialog.showModal();
  contactInput.focus();
}

function closeDialog() {
  dialog.close();
  contactTarget = '';
}

preferences.addEventListener('click', (event) => {
  const control = event.target.closest('[data-preference]');
  if (!control) return;
  profile = togglePreference(profile, control.dataset.preference);
  render();
  const updated = profile.preferences.find(({ id }) => id === control.dataset.preference);
  feedback.textContent = `${updated.title}: ${updated.enabled ? 'включено' : 'выключено'}.`;
});

document.querySelector('#edit-profile').addEventListener('click', openProfileEditor);
document.querySelectorAll('[data-edit]').forEach((button) => button.addEventListener('click', () => openContactEditor(button.dataset.edit)));
document.querySelector('#close-dialog').addEventListener('click', closeDialog);
document.querySelector('#cancel-dialog').addEventListener('click', closeDialog);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (contactTarget === 'password') {
    feedback.textContent = 'Пароль обновлен в демо-режиме.';
  } else if (contactTarget) {
    profile = updateProfile(profile, { [contactTarget]: contactInput.value.trim() });
    feedback.textContent = `${contactTarget === 'email' ? 'Почта обновлена' : 'Телефон обновлен'} в демо-режиме.`;
  } else {
    profile = updateProfile(profile, { name: nameInput.value.trim(), handle: handleInput.value.trim() });
    feedback.textContent = 'Профиль обновлен в демо-режиме.';
  }
  render();
  closeDialog();
});

accountMenu.addEventListener('click', () => {
  const expanded = accountMenu.getAttribute('aria-expanded') === 'true';
  accountMenu.setAttribute('aria-expanded', String(!expanded));
  accountPopover.hidden = expanded;
});

document.querySelectorAll('[data-section]').forEach((button) => button.addEventListener('click', () => {
  feedback.textContent = `${button.dataset.section}: раздел доступен в следующем шаге демо.`;
}));

document.querySelectorAll('[data-view]').forEach((button) => button.addEventListener('click', () => showView(button.dataset.view)));
listingSearch.addEventListener('input', renderSales);
listingGame.addEventListener('change', renderSales);
listingStatus.addEventListener('change', renderSales);
salesPeriod.addEventListener('change', renderSales);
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
    renderSales();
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
  renderSales();
  salesFeedback.textContent = `Статус объявления «${listing.title}» обновлен: ${listingStatusInput.value}.`;
  closeListingEditor();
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
  if (!salesView.hidden) renderSales();
});

render();
