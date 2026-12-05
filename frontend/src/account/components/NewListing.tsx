import { PreviewCanvas } from './PreviewCanvas';
import { useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { formatListingPrice } from '../scripts/listings/listings.mjs';
import { AccountDialog } from './AccountDialog';
import { useImagePreview } from './useImagePreview';

export const listingCategories = ['Steam', 'Discord', 'Xbox', 'Услуги', 'PlayStation', 'Другое'];
const emptyFields = { title: '', game: '', price: '', detail: '', description: '' };
export type ListingDraft = Omit<typeof emptyFields, 'price'> & { price: number; cover?: ImageData };
type Props = {
  active: boolean;
  seller: string;
  onClose: () => void;
  onSave: (draft: ListingDraft) => void;
};

export function NewListing({ active, seller, onClose, onSave }: Props) {
  const [fields, setFields] = useState(emptyFields);
  const [validPrice, setValidPrice] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const choose = useRef<HTMLButtonElement>(null);
  const buyerCard = useRef<HTMLElement>(null);
  const preview = useImagePreview(960, 400);

  function update(key: keyof typeof emptyFields, value: string) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  function changeText(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>, key: 'title' | 'description', message: string) {
    const field = event.currentTarget;
    field.setCustomValidity(field.value.trim() ? '' : message);
    update(key, field.value);
  }

  function changePrice(event: ChangeEvent<HTMLInputElement>) {
    setValidPrice(event.currentTarget.validity.valid);
    update('price', event.currentTarget.value);
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file) void preview.load(file);
  }

  function jumpToPreview() {
    buyerCard.current?.focus({ preventScroll: true });
    buyerCard.current?.scrollIntoView({ block: 'start' });
  }

  function resetAndClose() {
    for (const field of fileInput.current?.form?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[name="title"], [name="description"]') ?? []) {
      field.setCustomValidity('');
    }
    setFields(emptyFields);
    setValidPrice(false);
    preview.reset();
    onClose();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (preview.pending) return;
    onSave({
      title: fields.title.trim(),
      game: fields.game,
      price: Number(fields.price),
      detail: fields.detail.trim(),
      description: fields.description.trim(),
      cover: preview.image,
    });
    resetAndClose();
  }

  return (
    <AccountDialog active={active} onDismiss={resetAndClose} initialFocus="#listing-title-input" id="new-listing-dialog" className="profile-dialog listing-compose" aria-labelledby="new-listing-title">
      <form method="dialog" onSubmit={submit}>
        <header className="dialog-heading">
          <h2 id="new-listing-title">Новое объявление</h2>
          <button className="button close-button" type="button" value="cancel" onClick={resetAndClose} aria-label="Закрыть">×</button>
        </header>
        <div className="listing-compose-content">
          <div className="listing-compose-fields">
            <div className="form-field listing-compose-full">
              <div className="listing-field-heading">
                <label htmlFor="listing-title-input">Название</label>
                <span id="listing-title-count" className="listing-text-count"><span data-listing-count="title">{fields.title.length} / 80</span><span className="sr-only"> символов</span></span>
              </div>
              <input id="listing-title-input" name="title" value={fields.title} onChange={(event) => changeText(event, "title", "Введите название.")} placeholder="Например, подарочная карта Steam" maxLength={80} aria-describedby="listing-title-count" required autoFocus />
            </div>
            <label className="form-field">Товар или категория
              <select className="listing-field" name="game" value={fields.game} onChange={(event) => update("game", event.currentTarget.value)} required>
                <option value="">Выберите категорию</option>
                  {listingCategories.map((category) => <option key={category}>{category}</option>)}
              </select>
            </label>
            <label className="form-field">Цена, ₽
              <input name="price" value={fields.price} onChange={changePrice} type="number" inputMode="decimal" min="0.01" step="0.01" placeholder="0,00" required />
            </label>
            <div className="form-field listing-compose-full">
              <div className="listing-field-heading">
                <label htmlFor="listing-detail-input">Короткая подпись</label>
                <span id="listing-detail-count" className="listing-text-count"><span data-listing-count="detail">{fields.detail.length} / 120</span><span className="sr-only"> символов</span></span>
              </div>
              <input id="listing-detail-input" name="detail" value={fields.detail} onChange={(event) => update("detail", event.currentTarget.value)} placeholder="Например, цифровой код · регион Европа" maxLength={120} aria-describedby="listing-detail-count" />
            </div>
            <div className="form-field listing-compose-full">
              <div className="listing-field-heading">
                <label htmlFor="listing-description-input">Описание</label>
                <span id="listing-description-count" className="listing-text-count"><span data-listing-count="description">{fields.description.length} / 1200</span><span className="sr-only"> символов</span></span>
              </div>
              <textarea id="listing-description-input" name="description" value={fields.description} onChange={(event) => changeText(event, "description", "Введите описание.")} rows={4} placeholder="Расскажите, что получит покупатель" maxLength={1200} aria-describedby="listing-description-count" required></textarea>
            </div>
            <section className="listing-compose-media listing-compose-full" aria-labelledby="listing-image-title">
              <h3 id="listing-image-title">Изображение товара</h3>
              <input name="image" ref={fileInput} onChange={chooseFile} type="file" accept="image/jpeg,image/png,image/webp" hidden />
              <div className="listing-image-actions">
                <button type="button" className="button button-small button-quiet" data-choose-image="" ref={choose} onClick={() => fileInput.current?.click()} aria-describedby="listing-image-hint">{preview.image ? "Заменить фото" : "Загрузить фото"}</button>
                <button type="button" className="button button-small button-quiet" data-remove-image="" hidden={!preview.image} onClick={() => { preview.reset(); choose.current?.focus(); }}>Удалить фото</button>
              </div>
              <p id="listing-image-hint">JPG, PNG или WebP до 5 МБ</p>
              <p className="feedback" data-image-status="" role="status">{preview.message}</p>
            </section>
            <button type="button" className="button button-quiet listing-compose-full listing-preview-jump" onClick={jumpToPreview}>Показать карточку покупателя ↓</button>
          </div>
          <section className="listing-compose-preview" ref={buyerCard} aria-labelledby="listing-preview-title" tabIndex={-1}>
            <h3 id="listing-preview-title">Как увидит покупатель</h3>
            <article className="offer-detail-card" aria-labelledby="listing-preview-name">
              <div className="detail-cover listing-preview-cover">
                <span className="listing-image-empty" hidden={Boolean(preview.image)}>
                  <svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="3" width={18} height={18} rx="3" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <path d="m3 17 4-4 3 3 4-5 7 7" />
                  </svg>
                  Обложка товара
                </span>
                {preview.image && <PreviewCanvas width={960} height={400} image={preview.image} role="img" aria-label="Предпросмотр изображения товара" />}
              </div>
              <div className="detail-body">
                <header className="detail-heading">
                  <p className="detail-context" data-preview-game="">{fields.game || "Категория"}</p>
                  <h4 id="listing-preview-name" className="detail-title" data-preview-title="">{fields.title.trim() || "Название товара"}</h4>
                  <p className="listing-preview-caption" data-preview-detail="" hidden={!fields.detail.trim()}>{fields.detail.trim()}</p>
                </header>
                <div className="detail-purchase">
                  <div className="detail-price"><span>Стоимость</span><strong data-preview-price="">{validPrice ? formatListingPrice(Number(fields.price)) : "— ₽"}</strong></div>
                  <span className="buy listing-preview-buy">Купить</span>
                </div>
                <section className="detail-description" aria-labelledby="listing-preview-description">
                  <h5 id="listing-preview-description" className="detail-description-title">О предложении</h5>
                  <p data-preview-description="">{fields.description.trim() || "Здесь появится описание товара."}</p>
                </section>
                <div className="detail-seller">
                  <span className="detail-seller-icon" data-preview-seller-icon="" aria-hidden="true">{Array.from(seller)[0]?.toUpperCase()}</span>
                  <div><span>Продавец</span><strong data-preview-seller="">{seller}</strong></div>
                </div>
              </div>
            </article>
          </section>
        </div>
        <footer className="dialog-actions">
          <button type="button" className="button button-quiet" value="cancel" onClick={resetAndClose}>Отмена</button>
          <button type="submit" className="button button-primary" disabled={preview.pending}>Сохранить черновик</button>
        </footer>
      </form>
    </AccountDialog>
  );
}
