import { demoProfile, togglePreference } from '../account.mjs';
import { demoSecondFactor, isBalanceHidden, passwordError, setBalanceHidden, walletPrivacy } from './model.mjs';

const get = (id) => document.getElementById(id);
const view = get('settings-view');
const feedback = get('settings-feedback');
const passwordDialog = get('settings-password-dialog');
const passwordForm = passwordDialog.querySelector('form');
const password = get('settings-password-new');
const passwordRepeat = get('settings-password-repeat');
const twoFactorDialog = get('settings-two-factor-dialog');
const twoFactorForm = twoFactorDialog.querySelector('form');
const twoFactorCode = get('settings-two-factor-code');
const twoFactorSubmit = get('settings-two-factor-submit');

const balancePreference = {
  id: 'hideBalance', title: 'Скрывать суммы', description: 'Скрывать остаток и операции на вкладке «Баланс»',
  group: 'privacy', icon: 'wallet', enabled: isBalanceHidden(),
};
let settings = { preferences: [...demoProfile.preferences, balancePreference] };
let twoFactorEnabled = false;

function preferenceMarkup(preference) {
  const { id, title, description, icon, enabled } = preference;
  return `<li class="setting-row">
    <span class="setting-icon" aria-hidden="true"><span class="icon icon-${icon}"></span></span>
    <span class="setting-copy"><strong id="preference-${id}">${title}</strong><small id="description-${id}">${description}</small></span>
    <button class="switch" type="button" data-preference="${id}" aria-pressed="${enabled}" aria-labelledby="preference-${id}"
      aria-describedby="description-${id}"></button>
  </li>`;
}

for (const group of ['notification', 'privacy']) {
  get(`${group}-settings`).innerHTML = settings.preferences.filter((item) => item.group === group).map(preferenceMarkup).join('');
}
const balanceSwitch = view.querySelector('[data-preference="hideBalance"]');

view.addEventListener('click', (event) => {
  const control = event.target.closest('[data-preference]');
  if (!control) return;
  const id = control.dataset.preference;
  if (id === balancePreference.id) {
    setBalanceHidden(!isBalanceHidden());
    feedback.textContent = isBalanceHidden() ? 'Суммы на вкладке «Баланс» скрыты.' : 'Суммы на вкладке «Баланс» видны.';
    return;
  }
  settings = togglePreference(settings, id);
  const updated = settings.preferences.find((item) => item.id === id);
  control.setAttribute('aria-pressed', String(updated.enabled));
  feedback.textContent = `Настройка «${updated.title}» ${updated.enabled ? 'включена' : 'выключена'} в демо.`;
});
walletPrivacy.addEventListener('change', () => {
  balanceSwitch.setAttribute('aria-pressed', String(isBalanceHidden()));
});

get('settings-password').addEventListener('click', () => passwordDialog.showModal());
passwordForm.addEventListener('input', () => passwordRepeat.setCustomValidity(''));
passwordForm.addEventListener('submit', (event) => {
  if (event.submitter?.value === 'cancel') return;
  event.preventDefault();
  const error = passwordError(password.value, passwordRepeat.value);
  passwordRepeat.setCustomValidity(error);
  if (error) {
    passwordRepeat.reportValidity();
    return;
  }
  passwordDialog.close();
  feedback.textContent = 'Проверка пароля в демо прошла.';
});
passwordDialog.addEventListener('close', () => {
  passwordForm.reset();
  passwordRepeat.setCustomValidity('');
});

function renderTwoFactor() {
  get('settings-two-factor-status').textContent = twoFactorEnabled ? 'Включена в демо' : 'Выключена в демо';
  twoFactorSubmit.textContent = twoFactorEnabled ? 'Выключить в демо' : 'Включить в демо';
}

get('settings-two-factor').addEventListener('click', () => twoFactorDialog.showModal());
twoFactorCode.addEventListener('input', () => twoFactorCode.setCustomValidity(''));
twoFactorForm.addEventListener('submit', (event) => {
  if (event.submitter?.value === 'cancel') return;
  event.preventDefault();
  if (twoFactorCode.value !== demoSecondFactor) {
    twoFactorCode.setCustomValidity('Тестовый код не совпадает.');
    twoFactorCode.reportValidity();
    return;
  }
  twoFactorEnabled = !twoFactorEnabled;
  renderTwoFactor();
  twoFactorDialog.close();
  feedback.textContent = `Двухфакторная аутентификация ${twoFactorEnabled ? 'включена' : 'выключена'} в демо.`;
});
twoFactorDialog.addEventListener('close', () => {
  twoFactorForm.reset();
  twoFactorCode.setCustomValidity('');
});

get('settings-demo-code').textContent = demoSecondFactor;
renderTwoFactor();
