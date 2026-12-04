const avatarTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function avatarFileError(file) {
  if (!avatarTypes.has(file.type)) return 'Выберите изображение в формате JPG, PNG или WebP.';
  if (file.size === 0 || file.size > 5 * 1024 * 1024) return 'Выберите непустое изображение размером до 5 МБ.';
  return '';
}

export function connectAvatarEditor() {
  const avatar = document.querySelector('[data-account-avatar]');
  const avatarInitials = document.querySelector('#profile-view [data-avatar-initials]');
  const preview = document.querySelector('#avatar-preview');
  const previewInitials = document.querySelector('#avatar-preview-initials');
  const input = document.querySelector('#avatar-file');
  const choose = document.querySelector('#avatar-choose');
  const remove = document.querySelector('#avatar-remove');
  const status = document.querySelector('#avatar-status');
  const save = document.querySelector('#profile-form button[type="submit"]');
  let generation = 0;
  let loading = false;

  function setLoading(value) {
    loading = value;
    save.disabled = value;
  }

  function showPreview(show) {
    preview.hidden = !show;
    previewInitials.hidden = show;
    remove.hidden = !show;
  }

  function clear(canvas) {
    const context = canvas.getContext('2d');
    context.clearRect(0, 0, canvas.width, canvas.height);
    return context;
  }

  function discard() {
    generation++;
    setLoading(false);
  }

  choose.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    discard();
    const request = generation;
    input.value = '';
    const error = avatarFileError(file);
    if (error) {
      status.textContent = error;
      return;
    }

    setLoading(true);
    status.textContent = 'Готовим предпросмотр…';
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      if (request !== generation) return;
      const side = Math.min(bitmap.width, bitmap.height);
      clear(preview).drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2,
        side, side, 0, 0, preview.width, preview.height);
      showPreview(true);
      status.textContent = 'Изображение готово к сохранению.';
    } catch {
      if (request === generation) status.textContent = 'Не удалось прочитать изображение. Выберите другой файл.';
    } finally {
      bitmap?.close();
      if (request === generation) setLoading(false);
    }
  });

  remove.addEventListener('click', () => {
    discard();
    clear(preview);
    showPreview(false);
    status.textContent = 'Изображение будет удалено после сохранения.';
    choose.focus();
  });

  return {
    open() {
      discard();
      const context = clear(preview);
      if (!avatar.hidden) context.drawImage(avatar, 0, 0);
      showPreview(!avatar.hidden);
      status.textContent = '';
    },
    commit() {
      if (loading) return false;
      const context = clear(avatar);
      if (!preview.hidden) context.drawImage(preview, 0, 0);
      avatar.hidden = preview.hidden;
      avatarInitials.hidden = !preview.hidden;
      return true;
    },
    discard,
  };
}
