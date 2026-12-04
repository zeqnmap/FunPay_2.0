const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function imageFileError(file) {
  if (!imageTypes.has(file.type)) return 'Выберите изображение в формате JPG, PNG или WebP.';
  if (file.size === 0 || file.size > 5 * 1024 * 1024) return 'Выберите непустое изображение размером до 5 МБ.';
  return '';
}
