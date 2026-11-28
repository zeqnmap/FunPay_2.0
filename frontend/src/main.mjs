import { demoProfile, togglePreference, updateProfile } from './features/account/account.mjs';

const preferences = document.querySelector('#preferences');
const feedback = document.querySelector('#feedback');
const dialog = document.querySelector('#profile-dialog');
const form = document.querySelector('#profile-form');
const dialogTitle = document.querySelector('#dialog-title');
const dialogNote = document.querySelector('#dialog-note');
const contactField = document.querySelector('#contact-field');
const contactInput = document.querySelector('#contact-input');
const nameInput = document.querySelector('#profile-name-input');
const handleInput = document.querySelector('#profile-handle-input');
const accountMenu = document.querySelector('#account-menu');
const accountPopover = document.querySelector('#account-popover');
let profile = demoProfile;
let contactTarget = '';

function initials(name) {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2);
}

function preferenceMarkup(preference) {
  const mark = preference.id === 'twoFactor' ? '2' : preference.id === 'emailNotifications' ? '@' : 'О';
  return `<div class="setting-row preference-row"><div class="preference-copy"><span class="setting-icon">${mark}</span><span><strong>${preference.title}</strong><small>${preference.description}</small></span></div><button class="switch" type="button" data-preference="${preference.id}" aria-pressed="${preference.enabled}" aria-label="${preference.title}: ${preference.enabled ? 'включено' : 'выключено'}"><span></span></button></div>`;
}

function render() {
  document.querySelectorAll('[data-profile-name]').forEach((element) => { element.textContent = profile.name; });
  document.querySelectorAll('[data-profile-handle]').forEach((element) => { element.textContent = profile.handle; });
  document.querySelector('[data-profile-email]').textContent = profile.email;
  document.querySelector('[data-profile-phone]').textContent = profile.phone;
  document.querySelector('.account-menu-name').textContent = profile.name.split(' ')[0];
  document.querySelector('.mini-avatar').textContent = initials(profile.name);
  document.querySelector('.profile-avatar span').textContent = initials(profile.name);
  preferences.innerHTML = profile.preferences.map(preferenceMarkup).join('');
}

function openProfileEditor() {
  contactTarget = '';
  dialogTitle.textContent = 'Редактировать профиль';
  dialogNote.textContent = 'Эти данные отображаются в вашем профиле продавца.';
  contactField.hidden = true;
  nameInput.value = profile.name;
  handleInput.value = profile.handle;
  dialog.showModal();
  nameInput.focus();
}

function openContactEditor(target) {
  contactTarget = target;
  const isPassword = target === 'password';
  dialogTitle.textContent = isPassword ? 'Обновить пароль' : `Изменить ${target === 'email' ? 'почту' : 'телефон'}`;
  dialogNote.textContent = isPassword ? 'В демо пароль не сохраняется, но мы покажем результат действия.' : 'Новое значение сохранится только в демонстрационных данных.';
  contactField.hidden = false;
  contactField.firstChild.textContent = isPassword ? 'Новый пароль' : target === 'email' ? 'Новая почта' : 'Новый телефон';
  contactInput.type = isPassword ? 'password' : target === 'email' ? 'email' : 'tel';
  contactInput.value = isPassword ? '' : profile[target];
  nameInput.value = profile.name;
  handleInput.value = profile.handle;
  dialog.showModal();
  contactInput.focus();
}

function closeDialog() {
  dialog.close();
  contactTarget = '';
}

preferences.addEventListener('click', (event) => {
  const control = event.target.closest('[data-preference]');
  if (!control) return;
  profile = togglePreference(profile, control.dataset.preference);
  render();
  const updated = profile.preferences.find(({ id }) => id === control.dataset.preference);
  feedback.textContent = `${updated.title}: ${updated.enabled ? 'включено' : 'выключено'}.`;
});

document.querySelector('#edit-profile').addEventListener('click', openProfileEditor);
document.querySelectorAll('[data-edit]').forEach((button) => button.addEventListener('click', () => openContactEditor(button.dataset.edit)));
document.querySelector('#close-dialog').addEventListener('click', closeDialog);
document.querySelector('#cancel-dialog').addEventListener('click', closeDialog);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (contactTarget === 'password') {
    feedback.textContent = 'Пароль обновлен в демо-режиме.';
  } else if (contactTarget) {
    profile = updateProfile(profile, { [contactTarget]: contactInput.value.trim() });
    feedback.textContent = `${contactTarget === 'email' ? 'Почта обновлена' : 'Телефон обновлен'} в демо-режиме.`;
  } else {
    profile = updateProfile(profile, { name: nameInput.value.trim(), handle: handleInput.value.trim() });
    feedback.textContent = 'Профиль обновлен в демо-режиме.';
  }
  render();
  closeDialog();
});

accountMenu.addEventListener('click', () => {
  const expanded = accountMenu.getAttribute('aria-expanded') === 'true';
  accountMenu.setAttribute('aria-expanded', String(!expanded));
  accountPopover.hidden = expanded;
});

document.querySelectorAll('[data-section]').forEach((button) => button.addEventListener('click', () => {
  document.querySelectorAll('.nav-link').forEach((item) => item.classList.toggle('is-active', item === button));
  feedback.textContent = `${button.dataset.section}: раздел доступен в следующем шаге демо.`;
}));

render();
