import { imageFileError } from '../../../shared/scripts/image-file.mjs';
import { addListingDraft } from '../sales/dashboard.mjs';
import { formatListingPrice } from './listings.mjs';

function connectListingComposer(trigger, dialog, categories, saveDraft) {
  const form = dialog.querySelector('form');
  const { title, game, price, detail, description, image } = form.elements;
  const preview = form.querySelector('canvas');
  const empty = form.querySelector('.listing-image-empty');
  const choose = form.querySelector('[data-choose-image]');
  const remove = form.querySelector('[data-remove-image]');
  const status = form.querySelector('[data-image-status]');
  const save = form.querySelector('button[type="submit"]');
  const textCounters = [...form.querySelectorAll('[data-listing-count]')].map((counter) => [
    form.elements.namedItem(counter.dataset.listingCount), counter,
  ]);
  const buyerCard = form.querySelector('.listing-compose-preview');
  const previewTitle = buyerCard.querySelector('[data-preview-title]');
  const previewGame = buyerCard.querySelector('[data-preview-game]');
  const previewPrice = buyerCard.querySelector('[data-preview-price]');
  const previewDetail = buyerCard.querySelector('[data-preview-detail]');
  const previewDescription = buyerCard.querySelector('[data-preview-description]');
  const previewSeller = buyerCard.querySelector('[data-preview-seller]');
  const previewSellerIcon = buyerCard.querySelector('[data-preview-seller-icon]');
  let generation = 0;

  game.append(...categories.map((category) => new Option(category)));

  function renderBuyerCard() {
    previewTitle.textContent = title.value.trim() || 'Название товара';
    previewGame.textContent = game.value || 'Категория';
    previewPrice.textContent = price.value && price.validity.valid ? formatListingPrice(price.valueAsNumber) : '— ₽';
    previewDetail.textContent = detail.value.trim();
    previewDetail.hidden = !previewDetail.textContent;
    previewDescription.textContent = description.value.trim() || 'Здесь появится описание товара.';
  }

  function renderFormPreview() {
    for (const [field, counter] of textCounters) {
      counter.textContent = `${field.value.length} / ${field.maxLength}`;
    }
    renderBuyerCard();
  }

  form.addEventListener('input', renderFormPreview);
  form.querySelector('.listing-preview-jump').addEventListener('click', () => {
    buyerCard.focus({ preventScroll: true });
    buyerCard.scrollIntoView({ block: 'start' });
  });

  function showImage(visible) {
    preview.hidden = !visible;
    empty.hidden = visible;
    remove.hidden = !visible;
    choose.textContent = visible ? 'Заменить фото' : 'Загрузить фото';
  }

  function clearImage() {
    generation++;
    save.disabled = false;
    preview.getContext('2d').clearRect(0, 0, preview.width, preview.height);
    showImage(false);
    status.textContent = '';
  }

  trigger.addEventListener('click', () => {
    form.reset();
    for (const field of [title, description]) field.setCustomValidity('');
    clearImage();
    renderFormPreview();
    const sellerName = document.querySelector('#profile-name').textContent.trim();
    previewSeller.textContent = sellerName;
    previewSellerIcon.textContent = Array.from(sellerName)[0]?.toUpperCase() ?? '';
    dialog.showModal();
  });

  dialog.addEventListener('close', () => {
    if (!dialog.open) clearImage();
  });
  for (const button of form.querySelectorAll('button[value="cancel"]')) {
    button.addEventListener('click', () => dialog.close());
  }

  choose.addEventListener('click', () => image.click());
  remove.addEventListener('click', () => {
    clearImage();
    choose.focus();
  });

  image.addEventListener('change', async () => {
    const file = image.files[0];
    if (!file) return;
    image.value = '';
    const request = ++generation;
    const error = imageFileError(file);
    save.disabled = !error;
    status.textContent = error || 'Готовим предпросмотр…';
    if (error) return;

    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      if (request !== generation || !dialog.open) return;
      const scale = Math.max(preview.width / bitmap.width, preview.height / bitmap.height);
      const width = bitmap.width * scale;
      const height = bitmap.height * scale;
      const context = preview.getContext('2d');
      context.clearRect(0, 0, preview.width, preview.height);
      context.drawImage(bitmap, (preview.width - width) / 2, (preview.height - height) / 2, width, height);
      showImage(true);
      status.textContent = '';
    } catch {
      if (request === generation) status.textContent = 'Не удалось прочитать изображение. Выберите другой файл.';
    } finally {
      bitmap?.close();
      if (request === generation) save.disabled = false;
    }
  });

  for (const [field, help] of [[title, 'Введите название.'], [description, 'Введите описание.']]) {
    field.addEventListener('input', () => field.setCustomValidity(field.value.trim() ? '' : help));
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (save.disabled) return;
    let cover;
    if (!preview.hidden) {
      cover = preview.cloneNode();
      cover.getContext('2d').drawImage(preview, 0, 0);
    }
    saveDraft({
      title: title.value.trim(),
      game: game.value,
      price: price.valueAsNumber,
      detail: detail.value.trim(),
      description: description.value.trim(),
      cover,
    });
    dialog.close();
  });
}

connectListingComposer(
  document.querySelector('#new-listing'),
  document.querySelector('#new-listing-dialog'),
  [...document.querySelector('#listing-game').options].map(({ value }) => value).filter(Boolean),
  addListingDraft,
);
