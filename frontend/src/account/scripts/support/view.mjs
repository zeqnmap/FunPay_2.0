import { demoPurchases } from '../purchases/demo-data.mjs';
import { filterPurchases, purchaseStatuses } from '../purchases/purchases.mjs';
import { getPurchase, searchPurchases } from '../purchases/view.mjs';
import { attachmentError, createDemoSupportChat, supportTopics } from './chat.mjs';

const get = (id) => document.getElementById(id);
const chat = createDemoSupportChat(demoPurchases);
const form = get('support-form');
const input = get('support-message');
const select = get('support-order');
const orderSearch = get('support-order-search');
const orderResults = get('support-order-results');
const topicList = get('support-topics');
const log = get('support-log');
const messages = get('support-messages');
const template = get('support-message-template');
const feedback = get('support-feedback');
const send = get('support-send');
const chooseFile = get('support-choose-file');
const fileInput = get('support-file');
const removeFile = get('support-remove-file');
const orderLink = get('support-order-link');
const time = new Intl.DateTimeFormat('ru-RU', { timeStyle: 'short' });
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });

let topic = 'order';
let attachment;
let ticketId;

function renderOrderChoices() {
  const limit = 12;
  const query = orderSearch.value.trim();
  const selected = getPurchase(select.value);
  const matches = filterPurchases(demoPurchases, 'all', query);
  const choices = matches.slice(0, limit);
  const options = choices.map(({ id, title, seller }) => new Option(`${id} · ${title} · ${seller}`, id));
  if (selected && !choices.some(({ id }) => id === selected.id)) {
    options.unshift(new Option(`${selected.id} · ${selected.title} (связан)`, selected.id));
  }
  select.replaceChildren(new Option('Без заказа', ''), ...options);
  select.value = selected?.id ?? '';
  orderResults.hidden = !query && matches.length > 0 && matches.length <= limit;
  if (matches.length === 0) {
    orderResults.textContent = 'Заказы не найдены. Проверьте номер, товар или продавца.';
  } else if (matches.length > limit) {
    orderResults.textContent = `Показано ${limit} из ${matches.length}. Уточните поиск, чтобы сузить список.`;
  } else {
    orderResults.textContent = `Найдено заказов: ${matches.length}.`;
  }
}

function renderContext() {
  const { label, hints } = supportTopics[topic];
  get('support-context-topic').textContent = `Тема: ${label}`;
  get('support-hints').replaceChildren(...hints.map((text) => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
  const order = getPurchase(select.value);
  get('support-context-order').hidden = !order;
  get('support-no-order').hidden = Boolean(order);
  if (!order) return;

  get('support-order-title').textContent = order.title;
  get('support-order-summary').textContent = `${order.id} · ${purchaseStatuses[order.status].label} · ${rubles.format(order.price)}`;
}

function renderAttachment() {
  get('support-attachment').hidden = !attachment;
  get('support-attachment-name').textContent = attachment?.name ?? '';
}

function appendMessage(message) {
  const row = template.content.firstElementChild.cloneNode(true);
  const date = row.querySelector('time');
  date.dateTime = message.createdAt;
  date.textContent = time.format(new Date(message.createdAt));
  row.querySelector('.support-message-text').textContent = message.text;
  const context = [supportTopics[message.topic].label];
  if (message.order) context.push(`${message.order.id} · ${message.order.title}`);
  row.querySelector('.support-message-context').textContent = context.join(' · ');
  if (message.attachment) {
    const file = row.querySelector('.support-message-file');
    file.hidden = false;
    file.textContent = `Файл в демо: ${message.attachment.name}`;
  }
  messages.append(row);
  log.scrollTop = log.scrollHeight;
}

topicList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-support-topic]');
  if (!button) return;
  topic = button.dataset.supportTopic;
  for (const option of topicList.querySelectorAll('button')) {
    option.setAttribute('aria-pressed', String(option === button));
  }
  renderContext();
});
select.addEventListener('change', () => {
  renderOrderChoices();
  renderContext();
});
orderSearch.addEventListener('input', renderOrderChoices);
orderSearch.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.isComposing) return;
  event.preventDefault();
  select.focus();
});
window.addEventListener('hashchange', () => {
  if (window.location.hash === '#support') renderContext();
});
orderLink.addEventListener('click', (event) => {
  if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) searchPurchases(select.value);
});

chooseFile.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  const file = fileInput.files[0];
  if (!file) return;
  fileInput.value = '';
  const error = attachmentError(file);
  if (error) {
    feedback.textContent = error;
    return;
  }
  attachment = file;
  renderAttachment();
  feedback.textContent = 'В демо в сообщении отобразится имя файла.';
});
removeFile.addEventListener('click', () => {
  attachment = undefined;
  renderAttachment();
  feedback.textContent = '';
  chooseFile.focus();
});

input.addEventListener('input', () => input.setCustomValidity(''));
input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    form.requestSubmit();
  }
});
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (send.disabled) return;
  if (!input.value.trim()) {
    input.setCustomValidity('Напишите сообщение.');
    input.reportValidity();
    return;
  }

  send.disabled = true;
  feedback.textContent = '';
  try {
    const message = await chat.send({ text: input.value, orderId: select.value, topic, attachment });
    appendMessage(message);
    ticketId = message.ticketId;
    get('support-ticket').hidden = false;
    get('support-ticket-number').textContent = ticketId;
    get('support-chat-status').textContent = 'Записано в демо';
    input.value = '';
    attachment = undefined;
    renderAttachment();
    feedback.textContent = 'Сообщение добавлено в демо-чат.';
    input.focus();
  } catch (error) {
    feedback.textContent = error.message;
  } finally {
    send.disabled = false;
  }
});

get('support-copy-ticket').addEventListener('click', async () => {
  const status = get('support-ticket-feedback');
  try {
    await navigator.clipboard.writeText(ticketId);
    status.textContent = 'Номер скопирован.';
  } catch {
    status.textContent = `Скопируйте номер вручную: ${ticketId}.`;
  }
});

renderOrderChoices();
renderContext();
