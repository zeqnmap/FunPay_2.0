import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { filterReviews, reviewSummary, validateReply } from '../scripts/reviews/reviews.mjs';
import { reviewRepository } from '../scripts/reviews/repository.mjs';
import { ratingFill, ratingLabel, ReviewCard } from './ReviewCard';
import type { Review } from './ReviewCard';

const scoreFormat = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function Reviews({ active }: { active: boolean }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('recent');
  const [filter, setFilter] = useState('all');
  const [rating, setRating] = useState(0);
  const [editingId, setEditingId] = useState<string>();
  const [drafts, setDrafts] = useState<Record<string, string | undefined>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const inFlight = useRef(new Set<string>());
  const [feedback, setFeedback] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const filters = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<{ id: string; edit: boolean }>(undefined);
  const editing = useRef(editingId);
  const visible: Review[] = filterReviews(reviews, { query, state: filter, rating, sort });
  const { ratings, average, unanswered } = reviewSummary(reviews);
  const status = loading ? 'Загружаем отзывы…' : failed ? 'Не удалось загрузить отзывы.' : `Показано ${visible.length} из ${reviews.length}`;

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setReviews(await reviewRepository.list());
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useLayoutEffect(() => {
    editing.current = editingId;
    const target = pendingFocus.current;
    pendingFocus.current = undefined;
    if (!active || !target) return;
    const card = list.current?.querySelector(`[data-review-id="${CSS.escape(target.id)}"]`);
    const control = card?.querySelector<HTMLElement>(target.edit ? 'textarea' : '.review-edit')
      ?? filters.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    control?.focus();
  });

  function reset() {
    setQuery('');
    setSort('recent');
    setFilter('all');
    setRating(0);
    search.current?.focus();
  }

  function closeEditor(id: string, restoreFocus: boolean) {
    if (restoreFocus) pendingFocus.current = { id, edit: false };
    setEditingId(undefined);
    setErrors((current) => ({ ...current, [id]: '' }));
  }

  async function save(review: Review, value: string, form: HTMLFormElement) {
    const { id } = review;
    if (inFlight.current.has(id)) return;
    let text: string;
    try {
      text = validateReply(value);
    } catch (error) {
      setErrors((current) => ({ ...current, [id]: (error as Error).message }));
      form.querySelector('textarea')?.focus();
      return;
    }
    inFlight.current.add(id);
    setSaving(new Set(inFlight.current));
    setErrors((current) => ({ ...current, [id]: '' }));
    try {
      const updated = await reviewRepository.saveReply(id, text);
      setReviews((current) => current.map((item) => item.id === id ? updated : item));
      setDrafts((current) => ({ ...current, [id]: undefined }));
      if (editing.current === id) closeEditor(id, form.contains(document.activeElement) || document.activeElement === document.body);
      setFeedback('Ответ сохранён.');
    } catch {
      const message = 'Не удалось сохранить ответ. Черновик остался в форме.';
      setErrors((current) => ({ ...current, [id]: message }));
      if (editing.current !== id) setFeedback(message);
    } finally {
      inFlight.current.delete(id);
      setSaving(new Set(inFlight.current));
    }
  }

  const distribution = ratings.map((count: number, index: number) => {
    const score = index + 1;
    return <button key={score} type="button" data-rating={score} aria-pressed={rating === score}
      aria-label={`Оценка ${score} из 5, количество отзывов: ${count}`} onClick={() => setRating(rating === score ? 0 : score)}>
      <span>{score} ★</span><span className="reviews-rating-track" style={ratingFill(count / reviews.length)} /><span>{count}</span>
    </button>;
  }).reverse();

  return (
    <main id="reviews-view" className="content" hidden={!active}>
      <header className="page-heading"><h1>Отзывы</h1></header>

      <div id="reviews-summary" className="panel reviews-summary" hidden={!reviews.length}>
        <div className="reviews-score">
          <h2>Оценки покупателей</h2>
          <strong id="reviews-average">{scoreFormat.format(average)}</strong>
          <span id="reviews-stars" className="review-stars" role="img" aria-label={ratingLabel(average)} style={ratingFill(average / 5)}>★★★★★</span>
          <p>Демонстрационные отзывы</p>
        </div>
        <div id="reviews-distribution" className="reviews-distribution" role="group" aria-label="Фильтр по оценке">{distribution}</div>
      </div>

      <section className="panel reviews-toolbar" aria-label="Поиск и фильтры отзывов">
        <label className="reviews-search">
          <span className="sr-only">Поиск отзывов по товару, покупателю или номеру заказа</span>
          <span className="search-icon" aria-hidden="true"></span>
          <input id="reviews-search" ref={search} value={query} onChange={(event) => setQuery(event.currentTarget.value)} type="search" placeholder="Товар, покупатель или № заказа" />
        </label>
        <label className="reviews-sort">
          <span className="sr-only">Сортировка отзывов</span>
          <select id="reviews-sort" value={sort} onChange={(event) => setSort(event.currentTarget.value)}>
            <option value="recent">Сначала новые</option>
            <option value="lowest">Сначала низкие оценки</option>
            <option value="highest">Сначала высокие оценки</option>
          </select>
        </label>
        <div id="reviews-filters" ref={filters} className="reviews-filters" role="group" aria-label="Ответы продавца">
          <button type="button" data-review-filter="all" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>Все</button>
          <button type="button" data-review-filter="unanswered" aria-pressed={filter === "unanswered"} onClick={() => setFilter("unanswered")}>Без ответа <span id="reviews-unanswered-count">{unanswered}</span></button>
          <button type="button" data-review-filter="answered" aria-pressed={filter === "answered"} onClick={() => setFilter("answered")}>С ответом</button>
        </div>
        <button id="review-rating-chip" type="button" className="button button-small button-quiet" hidden={!rating} aria-label={`Снять фильтр по оценке ${rating}`} onClick={() => { setRating(0); search.current?.focus(); }}>{rating ? `Оценка ${rating} из 5 ×` : ""}</button>
      </section>

      <p id="reviews-status" className="reviews-status" role="status">{status}</p>
      <p id="reviews-feedback" className="sr-only" role="status">{feedback}</p>
      <div id="reviews-empty" className="panel reviews-empty" hidden={loading || visible.length > 0}>
        <h2 id="reviews-empty-title">{failed ? "Отзывы недоступны" : reviews.length ? "Отзывы не найдены" : "Отзывов пока нет"}</h2>
        <p id="reviews-empty-message">{failed ? "Повторите попытку." : reviews.length ? "Измените запрос или сбросьте фильтры." : "Здесь появятся отзывы покупателей о ваших товарах."}</p>
        <button id="reviews-reset" hidden={failed || !reviews.length} onClick={reset} type="button" className="button button-quiet">Сбросить фильтры</button>
        <button id="reviews-retry" type="button" className="button button-quiet" hidden={!failed} onClick={load}>Повторить загрузку</button>
      </div>
      <ul id="reviews-list" ref={list} className="reviews-list" role="list">
            {visible.map((review) => <ReviewCard key={review.id} review={review} open={editingId === review.id && review.canReply}
              draft={drafts[review.id] ?? review.reply?.text ?? ""} pending={saving.has(review.id)} error={errors[review.id]}
              onEdit={() => { pendingFocus.current = { id: review.id, edit: true }; setEditingId(review.id); }}
              onCancel={() => closeEditor(review.id, true)} onChange={(text) => {
                setDrafts((current) => ({ ...current, [review.id]: text }));
                setErrors((current) => ({ ...current, [review.id]: "" }));
              }} onSave={(text, form) => save(review, text, form)} />)}
          </ul>

    </main>
  );
}
