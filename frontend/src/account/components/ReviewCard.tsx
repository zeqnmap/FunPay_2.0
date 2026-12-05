import type { CSSProperties } from 'react';
import { initials } from '../accountTypes';
import { replyLimit } from '../scripts/reviews/reviews.mjs';

export type Review = {
  id: string;
  author: { name: string; handle: string };
  rating: number;
  product: { title: string; category: string };
  orderId: string;
  createdAt: string;
  text: string;
  canReply: boolean;
  reply?: { text: string; updatedAt: string } | null;
};
type Props = {
  review: Review;
  open: boolean;
  draft: string;
  pending: boolean;
  error?: string;
  onEdit: () => void;
  onCancel: () => void;
  onChange: (text: string) => void;
  onSave: (text: string, form: HTMLFormElement) => void;
};

const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeZone: 'Europe/Minsk' });
const formatDate = (date: string) => dateFormat.format(new Date(date));
export const ratingFill = (value: number) => ({ '--review-fill': `${value * 100}%` }) as CSSProperties;
export const ratingLabel = (score: number) => `${score.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} из 5`;

export function ReviewCard({ review, open, draft, pending, error, onEdit, onCancel, onChange, onSave }: Props) {
  const authorId = `review-author-${review.id}`;
  const formId = `review-form-${review.id}`;
  const errorId = `review-error-${review.id}`;
  const saved = review.reply?.text ?? '';
  const buttonLabel = draft !== saved ? 'Продолжить ответ' : review.reply ? 'Изменить ответ' : 'Ответить';

  return (
    <li className="panel review-card" data-review-id={review.id}>
      <article aria-labelledby={authorId}>
        <header className="review-header">
          <span className="review-avatar" aria-hidden="true">{initials(review.author.name)}</span>
          <div className="review-author">
            <h2 id={authorId}>{review.author.name}</h2>
            <p>{review.author.handle}</p>
          </div>
          <div className="review-meta">
            <span className="review-rating">
              <span className="review-stars" role="img" aria-label={ratingLabel(review.rating)} style={ratingFill(review.rating / 5)}>★★★★★</span>
              <strong aria-hidden="true">{review.rating}</strong>
            </span>
            <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
          </div>
        </header>
        <div className="review-product">
          <span className="sidebar-mark" aria-hidden="true"><span className="icon icon-bag"></span></span>
          <div><strong>{review.product.title}</strong><small>{review.product.category} · Заказ {review.orderId}</small></div>
        </div>
        <p className="review-text">{review.text}</p>
        <div className="review-reply" hidden={!review.reply}>
          <div className="review-reply-header"><strong>Ваш ответ</strong><time dateTime={review.reply?.updatedAt}>{review.reply && formatDate(review.reply.updatedAt)}</time></div>
          <p>{review.reply?.text}</p>
        </div>
        <p id={errorId} className="review-error" role="alert" hidden={!open || !error}>{error}</p>
        <button type="button" className="button button-small button-quiet review-edit" aria-controls={formId} aria-expanded={open} hidden={!review.canReply || open} onClick={onEdit}>{buttonLabel}</button>
        <form id={formId} className="review-form" hidden={!open} onSubmit={(event) => { event.preventDefault(); if (!pending) onSave(draft, event.currentTarget); }}>
          <label>Ответ покупателю<textarea rows={3} value={draft} maxLength={replyLimit} readOnly={pending} aria-invalid={Boolean(open && error)}
                  aria-describedby={errorId} onChange={(event) => onChange(event.currentTarget.value)} required placeholder="Напишите ответ на отзыв"></textarea></label>
          <small className="review-reply-count">{draft.length} / {replyLimit}</small>
          <div className="review-form-actions">
            <button type="submit" className="button button-small button-primary" disabled={pending}>Сохранить ответ</button>
            <button type="button" className="button button-small button-quiet review-cancel" disabled={pending} onClick={onCancel}>Свернуть</button>
          </div>
        </form>
      </article>
    </li>
  );
}
