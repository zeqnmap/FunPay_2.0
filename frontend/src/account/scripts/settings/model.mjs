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

export function passwordError(password, confirmation) {
  if (password.length < 8 || password.length > 80) return 'Введите от 8 до 80 символов.';
  if (password !== confirmation) return 'Пароли не совпадают.';
  return '';
}
