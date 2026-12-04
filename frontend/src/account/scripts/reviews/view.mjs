import { filterReviews, replyLimit, reviewSummary, validateReply } from './reviews.mjs';
import { reviewRepository } from './repository.mjs';

const get = (id) => document.getElementById(id);
const view = get('reviews-view');
const list = get('reviews-list');
const template = get('review-card-template');
const search = get('reviews-search');
const sort = get('reviews-sort');
const filters = get('reviews-filters');
const distribution = get('reviews-distribution');
const ratingChip = get('review-rating-chip');
const status = get('reviews-status');
const feedback = get('reviews-feedback');
const empty = get('reviews-empty');
const reset = get('reviews-reset');
const retry = get('reviews-retry');
const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeZone: 'Europe/Minsk' });
const scoreFormat = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

let reviews = [];
let state = 'all';
let rating = 0;
let editingId;
let loaded = false;
const drafts = new Map();
const errors = new Map();
const saving = new Set();

function setStars(element, score) {
  element.textContent = '★★★★★';
  element.style.setProperty('--review-fill', `${score / 5 * 100}%`);
  element.setAttribute('aria-label', `${score.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} из 5`);
}

function setDate(element, isoDate) {
  element.dateTime = isoDate;
  element.textContent = dateFormat.format(new Date(isoDate));
}

function renderSummary() {
  const { ratings, average } = reviewSummary(reviews);
  get('reviews-summary').hidden = reviews.length === 0;
  get('reviews-average').textContent = scoreFormat.format(average);
  setStars(get('reviews-stars'), average);
  distribution.replaceChildren(...ratings.map((count, index) => {
    const score = index + 1;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.rating = score;
    button.setAttribute('aria-label', `Оценка ${score} из 5, количество отзывов: ${count}`);
    const value = document.createElement('span');
    value.textContent = `${score} ★`;
    const track = document.createElement('span');
    track.className = 'reviews-rating-track';
    track.style.setProperty('--review-fill', `${reviews.length ? count / reviews.length * 100 : 0}%`);
    const total = document.createElement('span');
    total.textContent = count;
    button.append(value, track, total);
    return button;
  }).reverse());
}

function updateEditor(card, review) {
  const open = editingId === review.id && review.canReply;
  const form = card.querySelector('.review-form');
  const field = form.querySelector('textarea');
  const edit = card.querySelector('.review-edit');
  const pending = saving.has(review.id);
  const savedText = review.reply?.text ?? '';
  const draft = drafts.get(review.id) ?? savedText;
  edit.hidden = !review.canReply || open;
  edit.textContent = draft !== savedText ? 'Продолжить ответ' : review.reply ? 'Изменить ответ' : 'Ответить';
  edit.setAttribute('aria-expanded', String(open));
  edit.setAttribute('aria-controls', form.id);
  form.hidden = !open;
  field.maxLength = replyLimit;
  field.readOnly = pending;
  if (open) field.value = draft;
  card.querySelector('.review-reply-count').textContent = `${field.value.length} / ${replyLimit}`;
  form.querySelector('[type="submit"]').disabled = pending;
  form.querySelector('.review-cancel').disabled = pending;
  const error = card.querySelector('.review-error');
  error.textContent = errors.get(review.id) ?? '';
  error.hidden = !open || !error.textContent;
  field.setAttribute('aria-invalid', String(!error.hidden));
}

function renderCard(review) {
  const card = template.content.firstElementChild.cloneNode(true);
  card.dataset.reviewId = review.id;
  const title = card.querySelector('.review-author h2');
  title.id = `review-author-${review.id}`;
  title.textContent = review.author.name;
  card.querySelector('article').setAttribute('aria-labelledby', title.id);
  card.querySelector('.review-avatar').textContent = review.author.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('');
  card.querySelector('.review-author p').textContent = review.author.handle;
  setStars(card.querySelector('.review-stars'), review.rating);
  card.querySelector('.review-rating strong').textContent = review.rating;
  setDate(card.querySelector('.review-meta time'), review.createdAt);
  card.querySelector('.review-product strong').textContent = review.product.title;
  card.querySelector('.review-product small').textContent = `${review.product.category} · Заказ ${review.orderId}`;
  card.querySelector('.review-text').textContent = review.text;
  const reply = card.querySelector('.review-reply');
  reply.hidden = !review.reply;
  if (review.reply) {
    reply.querySelector('p').textContent = review.reply.text;
    setDate(reply.querySelector('time'), review.reply.updatedAt);
  }
  card.querySelector('.review-form').id = `review-form-${review.id}`;
  card.querySelector('.review-error').id = `review-error-${review.id}`;
  card.querySelector('textarea').setAttribute('aria-describedby', `review-error-${review.id}`);
  updateEditor(card, review);
  return card;
}

function render() {
  if (!loaded) return;
  const visible = filterReviews(reviews, { query: search.value, state, rating, sort: sort.value });
  const { unanswered } = reviewSummary(reviews);
  get('reviews-unanswered-count').textContent = unanswered;
  for (const button of filters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.reviewFilter === state));
  }
  for (const button of distribution.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.rating) === rating));
  }
  ratingChip.hidden = !rating;
  ratingChip.textContent = rating ? `Оценка ${rating} из 5 ×` : '';
  ratingChip.setAttribute('aria-label', `Снять фильтр по оценке ${rating}`);
  status.textContent = `Показано ${visible.length} из ${reviews.length}`;
  list.replaceChildren(...visible.map(renderCard));
  empty.hidden = visible.length > 0;
  get('reviews-empty-title').textContent = reviews.length ? 'Отзывы не найдены' : 'Отзывов пока нет';
  get('reviews-empty-message').textContent = reviews.length
    ? 'Измените запрос или сбросьте фильтры.'
    : 'Здесь появятся отзывы покупателей о ваших товарах.';
  reset.hidden = reviews.length === 0;
}

async function loadReviews() {
  empty.hidden = true;
  status.textContent = 'Загружаем отзывы…';
  retry.hidden = true;
  try {
    reviews = await reviewRepository.list();
    loaded = true;
    renderSummary();
    render();
  } catch {
    status.textContent = 'Не удалось загрузить отзывы.';
    get('reviews-empty-title').textContent = 'Отзывы недоступны';
    get('reviews-empty-message').textContent = 'Повторите попытку.';
    reset.hidden = true;
    retry.hidden = false;
    empty.hidden = false;
  }
}

function cardFor(id) {
  return list.querySelector(`[data-review-id="${CSS.escape(id)}"]`);
}

function focusEdit(id) {
  const target = cardFor(id)?.querySelector('.review-edit') ?? filters.querySelector('[aria-pressed="true"]');
  target?.focus();
}

search.addEventListener('input', render);
sort.addEventListener('change', render);
retry.addEventListener('click', loadReviews);
filters.addEventListener('click', (event) => {
  const button = event.target.closest('[data-review-filter]');
  if (!button) return;
  state = button.dataset.reviewFilter;
  render();
});
distribution.addEventListener('click', (event) => {
  const button = event.target.closest('[data-rating]');
  if (!button) return;
  const selected = Number(button.dataset.rating);
  rating = rating === selected ? 0 : selected;
  render();
});
ratingChip.addEventListener('click', () => {
  rating = 0;
  render();
  search.focus();
});
reset.addEventListener('click', () => {
  search.value = '';
  sort.value = 'recent';
  state = 'all';
  rating = 0;
  render();
  search.focus();
});

list.addEventListener('click', (event) => {
  const control = event.target.closest('.review-edit, .review-cancel');
  if (!control) return;
  const card = control.closest('[data-review-id]');
  const id = card.dataset.reviewId;
  const opening = control.matches('.review-edit');
  const previous = editingId;
  editingId = opening ? id : undefined;
  if (previous && previous !== id) {
    const previousCard = cardFor(previous);
    if (previousCard) updateEditor(previousCard, reviews.find((review) => review.id === previous));
  }
  if (!opening) errors.delete(id);
  updateEditor(card, reviews.find((review) => review.id === id));
  if (opening) card.querySelector('textarea').focus();
  else focusEdit(id);
});
list.addEventListener('input', (event) => {
  const field = event.target;
  if (!field.matches('.review-form textarea')) return;
  const card = field.closest('[data-review-id]');
  drafts.set(card.dataset.reviewId, field.value);
  errors.delete(card.dataset.reviewId);
  card.querySelector('.review-error').hidden = true;
  field.setAttribute('aria-invalid', 'false');
  card.querySelector('.review-reply-count').textContent = `${field.value.length} / ${replyLimit}`;
});
list.addEventListener('submit', async (event) => {
  const form = event.target.closest('.review-form');
  if (!form) return;
  event.preventDefault();
  const id = form.closest('[data-review-id]').dataset.reviewId;
  if (saving.has(id)) return;
  const review = reviews.find((item) => item.id === id);
  const field = form.querySelector('textarea');
  let text;
  try {
    text = validateReply(field.value);
  } catch (error) {
    errors.set(id, error.message);
    updateEditor(cardFor(id), review);
    field.focus();
    return;
  }

  saving.add(id);
  errors.delete(id);
  updateEditor(cardFor(id), review);
  try {
    const updated = await reviewRepository.saveReply(id, text);
    reviews = reviews.map((item) => item.id === id ? updated : item);
    drafts.delete(id);
    const restoreFocus = editingId === id && !view.hidden
      && (form.contains(document.activeElement) || document.activeElement === document.body);
    if (editingId === id) editingId = undefined;
    saving.delete(id);
    render();
    feedback.textContent = 'Ответ сохранён.';
    if (restoreFocus) focusEdit(id);
  } catch {
    saving.delete(id);
    errors.set(id, 'Не удалось сохранить ответ. Черновик остался в форме.');
    const card = cardFor(id);
    if (card && editingId === id) updateEditor(card, review);
    else feedback.textContent = errors.get(id);
  }
});

loadReviews();
