import { searchPurchases } from '../purchases/view.mjs';
import { isBalanceHidden, setBalanceHidden, walletPrivacy } from '../settings/model.mjs';
import { demoLedger, demoWalletBalance } from './demo-data.mjs';
import { filterLedger, groupLedgerByDay, ledgerCsv, operationTypes, summarizeLedger } from './ledger.mjs';

const get = (id) => document.getElementById(id);
const period = get('wallet-period');
const search = get('wallet-search');
const filters = get('wallet-filters');
const operations = get('wallet-operations');
const exportButton = get('wallet-export');
const privacy = get('wallet-privacy');
const empty = get('wallet-empty');
const rowTemplate = get('wallet-row');
const dialog = get('wallet-dialog');
const orderLink = get('wallet-order-link');
const feedback = get('wallet-feedback');
const moneyOptions = { style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 2 };
const money = new Intl.NumberFormat('ru-RU', moneyOptions);
const moneySigned = new Intl.NumberFormat('ru-RU', { ...moneyOptions, signDisplay: 'exceptZero' });
const dayLabel = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Minsk' });
const monthLabel = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'Europe/Minsk' });
const timestampLabel = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Minsk' });

let type = 'all';
let visible = [];
let detailOperation;
let detailTrigger;

function showAmount(element, amount, formatter = money) {
  const privateAmounts = isBalanceHidden();
  element.textContent = privateAmounts ? '•••• ₽' : formatter.format(amount);
  if (privateAmounts) element.setAttribute('aria-label', 'Сумма скрыта');
  else element.removeAttribute('aria-label');
}

function renderSummary() {
  const { income, outgoing } = summarizeLedger(demoLedger, period.value);
  const maxAmount = Math.max(income, outgoing, 1);
  showAmount(get('wallet-balance'), demoWalletBalance);
  showAmount(get('wallet-incoming'), income, moneySigned);
  showAmount(get('wallet-outgoing'), -outgoing, moneySigned);
  get('wallet-incoming-bar').style.setProperty('--wallet-bar-share', `${income / maxAmount * 100}%`);
  get('wallet-outgoing-bar').style.setProperty('--wallet-bar-share', `${outgoing / maxAmount * 100}%`);
  get('wallet-incoming-bar').hidden = isBalanceHidden();
  get('wallet-outgoing-bar').hidden = isBalanceHidden();
}

function createOperationRow(operation) {
  const row = rowTemplate.content.firstElementChild.cloneNode(true);
  const button = row.querySelector('button');
  const { label, icon } = operationTypes[operation.type];
  button.dataset.operation = operation.id;
  button.dataset.direction = operation.amount > 0 ? 'income' : 'outgoing';
  const mark = row.querySelector('.wallet-row-icon');
  const symbol = document.createElement('span');
  symbol.className = `icon ${icon}`;
  if (icon === 'icon-plus') symbol.textContent = '+';
  mark.append(symbol);

  row.querySelector('strong').textContent = operation.title;
  row.querySelector('small').textContent = `${label} · ${operation.counterparty}`;
  showAmount(row.querySelector('.wallet-row-amount'), operation.amount, moneySigned);
  return row;
}

function createDay(day, entries) {
  const section = document.createElement('section');
  section.className = 'wallet-day';
  const title = document.createElement('h3');
  title.textContent = dayLabel.format(new Date(day + 'T12:00:00+03:00'));
  const list = document.createElement('ul');
  list.setAttribute('role', 'list');
  list.append(...entries.map(createOperationRow));
  section.append(title, list);
  return section;
}

function updateHistory() {
  visible = filterLedger(demoLedger, { period: period.value, type, query: search.value });
  for (const button of filters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.walletFilter === type));
  }
  get('wallet-count').textContent = `Показано ${visible.length}`;
  operations.replaceChildren(...Array.from(groupLedgerByDay(visible), ([day, entries]) => createDay(day, entries)));
  empty.hidden = visible.length > 0;
  exportButton.disabled = visible.length === 0;
}

function showDetails(operation, trigger) {
  detailOperation = operation;
  detailTrigger = trigger;
  const dialogAmount = get('wallet-dialog-amount');
  dialogAmount.classList.toggle('wallet-income', operation.amount > 0);
  showAmount(dialogAmount, operation.amount, moneySigned);
  get('wallet-dialog-description').textContent = `${operation.title} · ${operation.counterparty}`;
  get('wallet-dialog-type').textContent = operationTypes[operation.type].label;
  get('wallet-dialog-date').textContent = timestampLabel.format(new Date(operation.timestamp));
  get('wallet-dialog-id').textContent = operation.id;
  get('wallet-dialog-order').textContent = operation.orderId ?? '';
  get('wallet-dialog-order-row').hidden = !operation.orderId;
  orderLink.hidden = !operation.orderId;
  showAmount(get('wallet-dialog-balance'), operation.balance);
  feedback.textContent = '';
  dialog.showModal();
}

for (const month of new Set(demoLedger.map(({ timestamp }) => timestamp.slice(0, 7)))) {
  const option = document.createElement('option');
  option.value = month;
  option.textContent = monthLabel.format(new Date(month + '-01T12:00:00+03:00'));
  period.append(option);
}

period.addEventListener('change', () => {
  renderSummary();
  updateHistory();
});
search.addEventListener('input', updateHistory);
filters.addEventListener('click', (event) => {
  const button = event.target.closest('[data-wallet-filter]');
  if (!button || type === button.dataset.walletFilter) return;
  type = button.dataset.walletFilter;
  updateHistory();
});
get('wallet-reset').addEventListener('click', () => {
  type = 'all';
  search.value = '';
  period.value = 'all';
  renderSummary();
  updateHistory();
  search.focus();
});
privacy.addEventListener('click', () => {
  setBalanceHidden(!isBalanceHidden());
});
walletPrivacy.addEventListener('change', () => {
  privacy.textContent = isBalanceHidden() ? 'Показать суммы' : 'Скрыть суммы';
  renderSummary();
  updateHistory();
});

operations.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-operation]');
  if (trigger) showDetails(visible.find(({ id }) => id === trigger.dataset.operation), trigger);
});
orderLink.addEventListener('click', () => {
  searchPurchases(detailOperation.orderId);
  detailTrigger = null;
  dialog.close();
});
dialog.addEventListener('close', () => {
  detailTrigger?.focus();
  detailOperation = null;
  detailTrigger = null;
});
get('wallet-copy').addEventListener('click', async () => {
  const operation = detailOperation;
  let message = 'Номер операции скопирован.';
  try {
    await navigator.clipboard.writeText(operation.id);
  } catch {
    message = `Не удалось скопировать. Номер операции — ${operation.id}.`;
  }
  if (dialog.open && detailOperation === operation) feedback.textContent = message;
});
exportButton.addEventListener('click', () => {
  if (visible.length === 0) return;
  const csv = new Blob([ledgerCsv(visible)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(csv);
  const link = document.createElement('a');
  link.href = url;
  link.download = `marketplace-${period.value}-operations.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

renderSummary();
updateHistory();
