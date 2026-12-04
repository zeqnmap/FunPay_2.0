import { connectHeaderPopovers } from '../../shared/scripts/header-popovers.mjs';
import { chatTimeZone, filterConversations, groupMessagesByDay, messagePreview } from './conversations.mjs';
import { connectComposer } from './composer.mjs';
import { demoConversations } from './demo-data.mjs';

const get = (id) => document.getElementById(id);
const workspace = get('messages-workspace');
const search = get('conversation-search');
const list = get('conversation-list');
const listTemplate = get('conversation-list-template');
const messageTemplate = get('message-template');
const history = get('conversation-history');
const personButton = get('conversation-person');
const profile = get('conversation-profile');
const narrow = matchMedia('(max-width: 760px)');
const shortDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone: chatTimeZone });
const longDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: chatTimeZone });
const hour = new Intl.DateTimeFormat('ru-RU', { timeStyle: 'short', timeZone: chatTimeZone });
const conversations = new Map(demoConversations.map((chat) => [chat.id, chat]));
let active;

function renderAvatar(node, person) {
  node.dataset.tone = person.tone;
  const words = person.name.split(/\s+/);
  node.textContent = (words.length === 1 ? words[0].slice(0, 2) : words.slice(0, 2).map((word) => word[0]).join('')).toUpperCase();
}

function setActiveLink() {
  for (const link of list.querySelectorAll('a')) {
    if (link.hash === `#${active?.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

function renderList() {
  const visible = filterConversations(demoConversations, search.value);
  list.replaceChildren(...visible.map((chat) => {
    const row = listTemplate.content.firstElementChild.cloneNode(true);
    const link = row.querySelector('a');
    link.href = `#${chat.id}`;
    renderAvatar(row.querySelector('.message-avatar'), chat.person);
    row.querySelector('strong').textContent = chat.person.name;
    const last = chat.messages.at(-1);
    row.querySelector('small').textContent = messagePreview(last);
    const date = row.querySelector('time');
    if (last) {
      date.dateTime = last.timestamp;
      date.textContent = shortDate.format(new Date(last.timestamp));
    }
    return row;
  }));
  get('conversation-count').textContent = visible.length;
  get('conversation-no-matches').hidden = visible.length !== 0;
  setActiveLink();
}

function renderHistory(chat) {
  const dayGroups = groupMessagesByDay(chat.messages);
  history.replaceChildren(...Array.from(dayGroups, ([day, entries]) => {
    const section = document.createElement('section');
    section.className = 'message-day';
    const heading = document.createElement('h3');
    heading.textContent = longDate.format(new Date(day + 'T12:00:00+03:00'));
    const messages = document.createElement('ol');
    messages.setAttribute('role', 'list');
    for (const entry of entries) {
      const row = messageTemplate.content.firstElementChild.cloneNode(true);
      row.dataset.author = entry.author;
      row.setAttribute('aria-label', entry.author === 'buyer' ? 'Вы' : chat.person.name);
      const text = row.querySelector('p');
      text.textContent = entry.text;
      text.hidden = !entry.text;
      if (entry.attachment) {
        const download = row.querySelector('.conversation-attachment');
        download.href = entry.attachment.url;
        download.download = entry.attachment.name;
        download.textContent = entry.attachment.name;
        download.hidden = false;
      }
      const date = row.querySelector('time');
      date.dateTime = entry.timestamp;
      date.textContent = hour.format(new Date(entry.timestamp));
      messages.append(row);
    }
    section.append(heading, messages);
    return section;
  }));
  if (!dayGroups.size) {
    const text = document.createElement('p');
    text.className = 'conversation-empty';
    text.textContent = 'Пока нет сообщений.';
    history.append(text);
  }
  history.scrollTop = history.scrollHeight;
}

const selectComposerConversation = connectComposer(get('message-composer'), (id, message) => {
  const chat = conversations.get(id);
  chat.messages.push(message);
  renderList();
  renderHistory(chat);
});

function showConversation({ followNavigation = false } = {}) {
  const previous = active;
  const selected = conversations.get(window.location.hash.slice(1));
  active = selected ?? (narrow.matches ? undefined : demoConversations[0]);
  workspace.dataset.chatOpen = String(Boolean(selected));
  get('conversation-thread').hidden = !active;
  get('conversation-empty').hidden = Boolean(active);
  setActiveLink();

  if (previous !== active) {
    if (profile.open) profile.close();
    selectComposerConversation(active?.id);
  }
  if (active && previous !== active) {
    renderAvatar(personButton.querySelector('.message-avatar'), active.person);
    get('conversation-person-name').textContent = active.person.name;
    get('conversation-person-handle').textContent = active.person.username;
    personButton.setAttribute('aria-label', `Профиль: ${active.person.name}`);
    get('conversation-context').textContent = active.context;
    renderHistory(active);
  }

  if (!followNavigation || !narrow.matches) return;
  if (active) {
    personButton.focus({ preventScroll: true });
  } else {
    const previousLink = [...list.querySelectorAll('a')].find((item) => item.hash === `#${previous?.id}`);
    (previousLink ?? search).focus();
  }
}

personButton.addEventListener('click', () => {
  if (!active) return;
  const { person } = active;
  renderAvatar(profile.querySelector('.message-avatar'), person);
  get('conversation-profile-title').textContent = person.name;
  get('conversation-profile-handle').textContent = person.username;
  get('conversation-profile-bio').textContent = person.bio;
  profile.showModal();
});

search.addEventListener('input', renderList);
window.addEventListener('hashchange', () => showConversation({ followNavigation: true }));
narrow.addEventListener('change', () => showConversation());
connectHeaderPopovers();
renderList();
showConversation();
