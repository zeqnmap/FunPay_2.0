import { dealSuccessRate, demoProfile, updateProfile } from './account.mjs';
import { connectAvatarEditor } from './profile/avatar.mjs';
import { renderBalance, renderListings, renderSales } from './sales/dashboard.mjs';
import { connectHeaderPopovers } from '../../shared/scripts/header-popovers.mjs';

const feedback = document.querySelector('#feedback');
const settingsFeedback = document.querySelector('#settings-feedback');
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
const avatarEditor = connectAvatarEditor();
const salesView = document.querySelector('#sales-view');
const sellerHeading = document.querySelector('#seller-heading');
const salesOverview = document.querySelector('#sales-overview');
const salesActivity = document.querySelector('#sales-activity');
const salesStatistics = document.querySelectorAll('[data-sales-only]');
const accountViews = new Map([
  ['#overview', document.querySelector('#overview-view')],
  ['#profile', document.querySelector('#profile-view')],
  ['#purchases', document.querySelector('#purchases-view')],
  ['#wallet', document.querySelector('#wallet-view')],
  ['#reviews', document.querySelector('#reviews-view')],
  ['#settings', document.querySelector('#settings-view')],
  ['#support', document.querySelector('#support-view')],
]);
const sellerViews = new Map([
  ['#sales', { mode: 'sales', title: 'Мои продажи', render: renderSales }],
  ['#listings', { mode: 'listings', title: 'Мои объявления', render: renderListings }],
]);
const sidebarViews = [...accountViews.keys(), ...sellerViews.keys()].map((hash) => [
  hash, document.querySelector(`.sidebar-link[href="${hash}"]`),
]);
const accountMenuViews = [...document.querySelectorAll('.account-menu-link')].map((link) => [link.hash, link]);
let profile = demoProfile;
let contactTarget = '';
let activeView;
let settingsEditorId;
let highlightedSettingsRow;
let settingsHighlightTimer;

function initials(name) {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2);
}

function render() {
  document.querySelectorAll('[data-profile-name]').forEach((element) => { element.textContent = profile.name; });
  document.querySelectorAll('[data-profile-handle]').forEach((element) => { element.textContent = profile.handle; });
  document.querySelectorAll('[data-profile-email]').forEach((element) => { element.textContent = profile.email; });
  document.querySelectorAll('[data-profile-phone]').forEach((element) => { element.textContent = profile.phone; });
  const { successful, total } = profile.deals;
  const { percent, level } = dealSuccessRate(profile.deals);
  const rate = document.querySelector('[data-deal-rate]');
  document.querySelector('[data-deal-count]').textContent = `${successful}/${total}`;
  rate.textContent = `${percent}%`;
  rate.dataset.level = level;
  document.querySelectorAll('[data-avatar-initials]').forEach((element) => { element.textContent = initials(profile.name); });
}

function openProfileEditor() {
  contactTarget = '';
  dialogTitle.textContent = 'Редактировать профиль';
  dialogNote.hidden = true;
  profileFields.hidden = false;
  profileFields.disabled = false;
  contactField.hidden = true;
  contactInput.disabled = true;
  nameInput.value = profile.name;
  handleInput.value = profile.handle;
  avatarEditor.open();
  dialog.showModal();
  nameInput.focus();
}

function openContactEditor(target) {
  contactTarget = target;
  dialogTitle.textContent = `Изменить ${target === 'email' ? 'почту' : 'телефон'}`;
  dialogNote.hidden = false;
  profileFields.hidden = true;
  profileFields.disabled = true;
  contactField.hidden = false;
  contactInput.disabled = false;
  contactLabel.textContent = target === 'email' ? 'Новая почта' : 'Новый телефон';
  contactInput.type = target === 'email' ? 'email' : 'tel';
  contactInput.value = profile[target];
  dialog.showModal();
  contactInput.focus();
}

function closeDialog() {
  avatarEditor.discard();
  dialog.close();
  contactTarget = '';
}

document.querySelector('#edit-profile').addEventListener('click', openProfileEditor);
document.querySelectorAll('[data-edit]').forEach((button) => button.addEventListener('click', () => openContactEditor(button.dataset.edit)));
document.querySelectorAll('[data-settings-editor]').forEach((link) => link.addEventListener('click', (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
  settingsEditorId = link.dataset.settingsEditor;
}));
document.querySelector('#close-dialog').addEventListener('click', closeDialog);
document.querySelector('#cancel-dialog').addEventListener('click', closeDialog);
dialog.addEventListener('cancel', () => {
  avatarEditor.discard();
  contactTarget = '';
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (contactTarget) {
    profile = updateProfile(profile, { [contactTarget]: contactInput.value.trim() });
    settingsFeedback.textContent = `${contactTarget === 'email' ? 'Почта обновлена' : 'Телефон обновлён'} в демо-режиме.`;
  } else {
    if (!avatarEditor.commit()) return;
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

function showCurrentView(event) {
  const hash = window.location.hash || '#overview';
  const sellerView = sellerViews.get(hash);
  const view = sellerView ? salesView : accountViews.get(hash);
  if (!view || hash === activeView) return;
  activeView = hash;

  for (const section of [...accountViews.values(), salesView]) section.hidden = section !== view;
  for (const [route, link] of [...sidebarViews, ...accountMenuViews]) {
    if (route === hash) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }

  if (hash === '#overview') {
    renderBalance();
  } else if (sellerView) {
    const { mode, title, render } = sellerView;
    salesView.dataset.view = mode;
    sellerHeading.textContent = title;
    salesOverview.hidden = mode === 'listings';
    salesActivity.hidden = mode !== 'sales';
    for (const statistic of salesStatistics) statistic.hidden = mode !== 'sales';
    render();
  }
  if (event || hash === '#listings') window.scrollTo({ top: 0, behavior: 'instant' });
  const editorId = settingsEditorId;
  settingsEditorId = undefined;
  clearTimeout(settingsHighlightTimer);
  highlightedSettingsRow?.classList.remove('settings-row-highlight');
  highlightedSettingsRow = hash === '#settings' && editorId
    ? document.getElementById(editorId)?.closest('.setting-row')
    : null;
  if (!highlightedSettingsRow) return;

  highlightedSettingsRow.scrollIntoView({ block: 'center', behavior: 'instant' });
  highlightedSettingsRow.classList.add('settings-row-highlight');
  settingsHighlightTimer = setTimeout(() => {
    highlightedSettingsRow.classList.remove('settings-row-highlight');
    highlightedSettingsRow = null;
  }, 1000);
}

window.addEventListener('hashchange', showCurrentView);
connectHeaderPopovers();

render();
showCurrentView();
