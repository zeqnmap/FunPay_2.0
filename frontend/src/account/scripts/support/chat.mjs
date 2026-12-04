export const supportTopics = {
  order: {
    label: 'Заказ',
    hints: ['Выберите покупку, о которой хотите спросить.', 'Уточните, что ожидали получить и что произошло.'],
  },
  payment: {
    label: 'Платёж',
    hints: ['Укажите время операции и её статус.', 'Если прикладываете чек, закройте полные реквизиты карты.'],
  },
  account: {
    label: 'Аккаунт',
    hints: ['Укажите, в каком разделе возникла проблема.', 'Опишите ошибку без паролей и кодов входа.'],
  },
  other: {
    label: 'Другое',
    hints: ['Назовите страницу или действие, с которым нужна помощь.', 'Добавьте точный текст ошибки, если он есть.'],
  },
};

const attachmentTypes = new Set(['image/png', 'image/jpeg', 'image/webp', 'application/pdf']);

export function attachmentError(file) {
  if (!attachmentTypes.has(file.type)) return 'Поддерживаются JPG, PNG, WebP и PDF.';
  if (file.size === 0 || file.size > 5 * 1024 * 1024) return 'Выберите непустой файл размером до 5 МБ.';
  return '';
}

export function createDemoSupportChat(orders, {
  makeTicketId = () => `SUP-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
  now = () => new Date(),
} = {}) {
  let ticketId;
  return {
    async send({ text, topic, orderId, attachment }) {
      const message = text.trim();
      if (!message || message.length > 2000) throw new Error('В сообщении должно быть от 1 до 2 000 символов.');
      if (!Object.hasOwn(supportTopics, topic)) throw new Error('Выберите тему обращения.');
      const order = orders.find((item) => item.id === orderId);
      if (orderId && !order) throw new Error('Выберите заказ из своих покупок.');
      const fileError = attachment && attachmentError(attachment);
      if (fileError) throw new Error(fileError);

      ticketId ??= makeTicketId();
      return {
        ticketId,
        text: message,
        topic,
        order: order ? { id: order.id, title: order.title } : null,
        attachment: attachment ? { name: attachment.name, size: attachment.size } : null,
        createdAt: now().toISOString(),
      };
    },
  };
}
