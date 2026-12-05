export const chatTimeZone = 'Europe/Minsk';
const calendarDay = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeZone: chatTimeZone });

export function filterConversations(conversations, query) {
  const normalize = (text) => text.toLowerCase().replaceAll('ё', 'е');
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  return conversations.filter(({ person, context }) => {
    const searchText = normalize(`${person.name} ${person.username} ${context}`);
    return terms.every((term) => searchText.includes(term));
  });
}

export function groupMessagesByDay(messages) {
  const groups = new Map();
  for (const message of messages) {
    const day = calendarDay.format(new Date(message.timestamp));
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day).push(message);
  }
  return groups;
}

/**
 * @param {string} text
 * @param {File} [file]
 * @returns {import('../types').Message | undefined}
 */
export function createOutgoingMessage(text, file, now = new Date()) {
  const content = text.trim();
  if (!content && !file) return;
  /** @type {import('../types').Message} */
  const message = { author: 'buyer', timestamp: now.toISOString(), text: content };
  if (file) {
    const download = file.slice(0, file.size, 'application/octet-stream');
    message.attachment = { name: file.name, url: URL.createObjectURL(download) };
  }
  return message;
}

export function messagePreview(message) {
  if (!message) return 'Пока нет сообщений';
  const prefix = message.author === 'buyer' ? 'Вы: ' : '';
  return prefix + (message.text || message.attachment?.name || 'Вложение');
}
