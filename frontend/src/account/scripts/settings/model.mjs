const avatarTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const demoSecondFactor = '246810';
export const walletPrivacy = new EventTarget();
let hiddenBalance = false;

export function isBalanceHidden() {
  return hiddenBalance;
}

export function setBalanceHidden(hidden) {
  if (hiddenBalance === hidden) return;
  hiddenBalance = hidden;
  walletPrivacy.dispatchEvent(new Event('change'));
}

export function avatarFileError(file) {
  if (!avatarTypes.has(file.type)) return 'Выберите изображение в формате JPG, PNG или WebP.';
  if (file.size === 0 || file.size > 5 * 1024 * 1024) return 'Размер изображения должен быть больше нуля и не превышать 5 МБ.';
  return '';
}

export function passwordError(password, confirmation) {
  if (password.length < 8 || password.length > 80) return 'Введите от 8 до 80 символов.';
  if (password !== confirmation) return 'Пароли не совпадают.';
  return '';
}
