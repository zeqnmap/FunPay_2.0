import { demoProfile, togglePreference, updateProfile } from './account.mjs';
import { renderListings, renderSales } from '../sales/page.mjs';

const preferences = document.querySelector('#preferences');
const feedback = document.querySelector('#feedback');
const dialog = document.querySelector('#profile-dialog');
const form = document.querySelector('#profile-form');
const dialogTitle = document.querySelector('#dialog-title');
const dialogNote = document.querySelector('#dialog-note');
const profileFields = document.querySelector('#profile-fields');
const contactField = document.querySelector('#contact-field');
const contactLabel = document.querySelector('#contact-label');
const contactInput = document.querySelector('#contact-input');
const nameInput = document.querySelector('#profile-name-input');
const handleInput = document.querySelector('#profile-handle-input');
const salesNav = document.querySelector('#nav-sales');
const accountNav = document.querySelector('.account-menu-link');
const profileView = document.querySelector('#profile');
const salesView = document.querySelector('#sales-view');
const sellerHeading = document.querySelector('#seller-heading');
const salesOverview = document.querySelector('#sales-overview');
const salesActivity = document.querySelector('#sales-activity');
const profileLink = document.querySelector('.sidebar-link[href="#profile"]');
const listingsLink = document.querySelector('.sidebar-link[href="#listings"]');
let profile = demoProfile;
let contactTarget = '';

function initials(name) {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2);
}

function preferenceMarkup(preference) {
  const icons = { twoFactor: 'lock', emailNotifications: 'bell', publicProfile: 'person' };
  return `
    <li class="setting-row">
      <span class="setting-icon" aria-hidden="true"><span class="icon icon-${icons[preference.id]}"></span></span>
      <span class="setting-copy">
        <strong id="preference-${preference.id}">${preference.title}</strong>
        <small id="description-${preference.id}">${preference.description}</small>
      </span>
      <button class="switch" type="button" data-preference="${preference.id}" aria-pressed="${preference.enabled}"
        aria-labelledby="preference-${preference.id}" aria-describedby="description-${preference.id}"></button>
    </li>`;
}

function render() {
  document.querySelectorAll('[data-profile-name]').forEach((element) => { element.textContent = profile.name; });
  document.querySelectorAll('[data-profile-handle]').forEach((element) => { element.textContent = profile.handle; });
  document.querySelector('[data-profile-email]').textContent = profile.email;
  document.querySelector('[data-profile-phone]').textContent = profile.phone;
  document.querySelector('.profile-avatar span').textContent = initials(profile.name);
  preferences.innerHTML = profile.preferences.map(preferenceMarkup).join('');
}

function openProfileEditor() {
  contactTarget = '';
  dialogTitle.textContent = 'Редактировать профиль';
  dialogNote.textContent = 'Эти данные отображаются в вашем профиле продавца.';
  profileFields.hidden = false;
  profileFields.disabled = false;
  contactField.hidden = true;
  contactInput.disabled = true;
  nameInput.value = profile.name;
  handleInput.value = profile.handle;
  dialog.showModal();
  nameInput.focus();
}

function openContactEditor(target) {
  contactTarget = target;
  const isPassword = target === 'password';
  dialogTitle.textContent = isPassword ? 'Обновить пароль' : `Изменить ${target === 'email' ? 'почту' : 'телефон'}`;
  dialogNote.textContent = isPassword ? 'Изменение пароля имитируется в демо-режиме.' : 'Новое значение действует до обновления страницы.';
  profileFields.hidden = true;
  profileFields.disabled = true;
  contactField.hidden = false;
  contactInput.disabled = false;
  contactLabel.textContent = isPassword ? 'Новый пароль' : target === 'email' ? 'Новая почта' : 'Новый телефон';
  contactInput.type = isPassword ? 'password' : target === 'email' ? 'email' : 'tel';
  contactInput.value = isPassword ? '' : profile[target];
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
  const updated = profile.preferences.find(({ id }) => id === control.dataset.preference);
  control.setAttribute('aria-pressed', String(updated.enabled));
  feedback.textContent = `Настройка «${updated.title}» ${updated.enabled ? 'включена' : 'выключена'}.`;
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

document.querySelectorAll('[data-section]').forEach((button) => button.addEventListener('click', () => {
  const visibleFeedback = salesView.hidden ? feedback : document.querySelector('#sales-feedback');
  visibleFeedback.textContent = `Раздел «${button.dataset.section}» будет доступен на следующем этапе демо.`;
}));

function showCurrentView() {
  const hash = window.location.hash;
  const isSales = hash === '#sales';
  const isListings = hash === '#listings';
  const isSellerView = isSales || isListings;
  if (hash && hash !== '#profile' && !isSellerView) return;

  profileView.hidden = isSellerView;
  salesView.hidden = !isSellerView;
  salesView.dataset.view = isListings ? 'listings' : 'sales';
  salesOverview.hidden = isListings;
  salesActivity.hidden = isListings;
  sellerHeading.textContent = isListings ? 'Мои объявления' : 'Панель продавца';
  if (isSales) {
    salesNav.setAttribute('aria-current', 'page');
    accountNav.removeAttribute('aria-current');
  } else {
    salesNav.removeAttribute('aria-current');
    accountNav.setAttribute('aria-current', 'page');
  }
  profileLink.classList.toggle('is-active', !isSellerView);
  profileLink.setAttribute('aria-current', isSellerView ? 'false' : 'page');
  listingsLink.classList.toggle('is-active', isListings);
  listingsLink.setAttribute('aria-current', isListings ? 'page' : 'false');
  if (isSales) renderSales();
  if (isListings) {
    renderListings();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

window.addEventListener('hashchange', showCurrentView);
for (const link of document.querySelectorAll('a[href="#listings"]')) {
  link.addEventListener('click', () => {
    if (window.location.hash === '#listings') window.scrollTo({ top: 0, behavior: 'instant' });
  });
}

render();
showCurrentView();
