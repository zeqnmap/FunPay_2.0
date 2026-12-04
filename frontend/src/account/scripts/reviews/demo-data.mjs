const products = {
  steam: { id: 'listing-1', title: 'Подарочная карта Steam', category: 'Цифровой код' },
  discord: { id: 'listing-2', title: 'Discord Nitro на месяц', category: 'Подписка' },
  xbox: { id: 'listing-3', title: 'Цифровой код Xbox', category: 'Цифровой код' },
  server: { id: 'listing-4', title: 'Настройка игрового сервера', category: 'Услуга' },
  playstation: { id: 'listing-5', title: 'Подписка PlayStation Plus', category: 'Подписка' },
};

export const demoReviews = [
  {
    id: 'RV-220', orderId: 'FP-1052', product: products.steam,
    author: { id: 'buyer-51', name: 'Мария Ковалёва', handle: '@maria.games' },
    rating: 5, createdAt: '2026-12-03T11:40:00+03:00', canReply: true, reply: null,
    text: 'Код пришёл быстро, активировался с первого раза. Отдельное спасибо за подсказку, где проверить регион аккаунта.',
  },
  {
    id: 'RV-219', orderId: 'FP-1046', product: products.discord,
    author: { id: 'buyer-34', name: 'Даниил Воронов', handle: '@danya_play' },
    rating: 3, createdAt: '2026-12-02T18:25:00+03:00', canReply: true, reply: null,
    text: 'Подписка работает, но пришлось подождать дольше, чем было указано. Хотелось бы заранее видеть более точный срок активации.',
  },
  {
    id: 'RV-218', orderId: 'FP-1042', product: products.server,
    author: { id: 'buyer-63', name: 'Ирина Белова', handle: '@irina.builds' },
    rating: 5, createdAt: '2026-12-01T14:10:00+03:00', canReply: true,
    text: 'Сервер настроили под наш модпак и объяснили, как загружать резервные копии. Вечером уже играли всей компанией.',
    reply: { text: 'Спасибо! Рад, что всё заработало. Перед обновлением модпака сохраните отдельную копию мира.', updatedAt: '2026-12-01T16:20:00+03:00' },
  },
  {
    id: 'RV-217', orderId: 'FP-1037', product: products.xbox,
    author: { id: 'buyer-22', name: 'Артём Морозов', handle: '@art_moroz' },
    rating: 4, createdAt: '2026-11-29T12:06:00+03:00', canReply: true, reply: null,
    text: 'Код рабочий. Инструкция помогла, хотя я не сразу понял, где её искать. Было бы удобнее получить её вместе с кодом.',
  },
  {
    id: 'RV-216', orderId: 'FP-1032', product: products.playstation,
    author: { id: 'buyer-74', name: 'Егор Платонов', handle: '@egor_ps' },
    rating: 2, createdAt: '2026-11-27T15:22:00+03:00', canReply: true,
    text: 'С первой попытки не получилось из-за региона. В итоге вопрос решили, но пришлось описывать проблему несколько раз.',
    reply: { text: 'Спасибо, что рассказали. Уточнил требования к региону в описании, чтобы их было видно до покупки.', updatedAt: '2026-11-27T17:10:00+03:00' },
  },
  {
    id: 'RV-215', orderId: 'FP-1027', product: products.steam,
    author: { id: 'buyer-41', name: 'Ольга Синицына', handle: '@olka_steam' },
    rating: 5, createdAt: '2026-11-25T10:16:00+03:00', canReply: true, reply: null,
    text: 'Заказывала карту в подарок. Код активировался без проблем, всё совпало с описанием.',
  },
];
