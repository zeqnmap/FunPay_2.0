export const games = [
  { id: 'genshin', title: 'Genshin Impact', mark: 'GI' },
  { id: 'star-rail', title: 'Honkai: Star Rail', mark: 'SR' },
  { id: 'valorant', title: 'Valorant', mark: 'V' },
  { id: 'cs2', title: 'Counter-Strike 2', mark: 'CS' },
  { id: 'dota', title: 'Dota 2', mark: 'D2' },
  { id: 'minecraft', title: 'Minecraft', mark: 'MC' },
  { id: 'fortnite', title: 'Fortnite', mark: 'FN' },
];

export const gameCovers = new Map(games.map(({ id }) => [
  id, new URL(`../../images/game-covers/${id}.webp`, import.meta.url).href,
]));

const featuredOffers = [
  { id: 1, game: 'genshin', title: 'Аккаунт AR 60 · 18 героев 5★', type: 'Аккаунт', price: 8990, region: 'EU', delivery: 'auto', receiptMethod: 'account-login', seller: 'LunarStore', mark: '60', detailTitle: 'Игровой аккаунт', description: 'Аккаунт для поздних этапов игры. Доступен на ПК и мобильных устройствах.' },
  { id: 2, game: 'genshin', title: 'Аккаунт AR 55 · 12 героев 5★', type: 'Аккаунт', price: 5490, region: 'EU', delivery: 'manual', receiptMethod: 'account-login', seller: 'MoonMarket', mark: '55', detailTitle: 'Игровой аккаунт', description: 'Аккаунт с открытыми регионами. Способ передачи согласуется с продавцом.' },
  { id: 3, game: 'genshin', title: 'Аккаунт AR 50 · 8 героев 5★', type: 'Аккаунт', price: 3490, region: 'ASIA', delivery: 'auto', receiptMethod: 'account-login', seller: 'LunarStore', mark: '50', detailTitle: 'Игровой аккаунт', description: 'Готовый аккаунт на азиатском сервере Genshin Impact. Доступ выдаётся автоматически.' },
  { id: 4, game: 'genshin', title: 'Помощь с Витой Бездной', type: 'Услуга', price: 1290, region: 'EU', delivery: 'manual', receiptMethod: 'session', seller: 'Astra Level', mark: 'AB', description: 'Совместно подберём команды и разберём прохождение этажей Витой Бездны.' },
  { id: 5, game: 'genshin', title: 'Разбор отряда и артефактов', type: 'Услуга', price: 990, region: 'GLOBAL', delivery: 'manual', receiptMethod: 'without-login', seller: 'Astra Level', mark: 'AR', description: 'Разбор текущего состава и рекомендации по сборкам героев и прокачке.' },
  { id: 6, game: 'star-rail', title: 'Аккаунт · 10 героев 5★', type: 'Аккаунт', price: 6290, region: 'EU', delivery: 'manual', receiptMethod: 'account-login', seller: 'LunarStore', mark: '10', detailTitle: 'Игровой аккаунт', description: 'Аккаунт с открытым Виртуальным миром. Доступ передаёт продавец.' },
  { id: 7, game: 'valorant', title: 'Разбор записи матча', type: 'Услуга', price: 1490, region: 'GLOBAL', delivery: 'manual', receiptMethod: 'without-login', seller: 'Astra Level', mark: 'VM', description: 'Разбор позиционирования, экономики и решений по записи одного матча.' },
  { id: 8, game: 'cs2', title: 'Тренировка по картам и гранатам', type: 'Услуга', price: 1190, region: 'GLOBAL', delivery: 'manual', receiptMethod: 'session', seller: 'Astra Level', mark: 'CS', description: 'Практическое занятие по таймингам, позициям и гранатам на выбранной карте.' },
  { id: 9, game: 'dota', title: 'Разбор игры на выбранной роли', type: 'Услуга', price: 1590, region: 'GLOBAL', delivery: 'manual', receiptMethod: 'without-login', seller: 'MoonMarket', mark: 'D2', description: 'Разберём запись игры и сформируем список навыков для тренировки.' },
  { id: 10, game: 'minecraft', title: 'Настройка сервера Minecraft', type: 'Услуга', price: 1690, region: 'GLOBAL', delivery: 'manual', receiptMethod: 'without-login', seller: 'MoonMarket', mark: 'MC', description: 'Настройка мира, прав игроков и резервных копий для частного сервера.' },
  { id: 11, game: 'fortnite', title: 'Разбор матча Fortnite', type: 'Услуга', price: 1390, region: 'GLOBAL', delivery: 'manual', receiptMethod: 'session', seller: 'Astra Level', mark: 'FN', description: 'Совместный просмотр записи матча с рекомендациями по позиционированию и выбору маршрута.' },
  { id: 12, game: 'fortnite', title: 'Подарочная карта Fortnite', type: 'Цифровой товар', price: 1490, region: 'EU', delivery: 'auto', receiptMethod: 'gift-card', seller: 'LunarStore', mark: 'FN', description: 'Демонстрационное предложение с кодом подарочной карты.' },
];

const offerTopics = {
  genshin: [
    { title: 'Сборка команды', price: 590 },
    { title: 'Прокачка персонажей', price: 490 },
    { title: 'Поиск сундуков', price: 390 },
    { title: 'Фарм артефактов', price: 490 },
    { title: 'Маршруты по Натлану', price: 390 },
    { title: 'Подготовка к Бездне', price: 690 },
  ],
  'star-rail': [
    { title: 'Подбор реликвий', price: 490 },
    { title: 'Сборка двух отрядов', price: 690 },
    { title: 'Зал забвения', price: 590 },
    { title: 'Чистый вымысел', price: 490 },
    { title: 'Виртуальный мир', price: 390 },
    { title: 'Прокачка следов', price: 390 },
  ],
  valorant: [
    { title: 'Тренировка прицеливания', price: 490 },
    { title: 'Позиции на Ascent', price: 390 },
    { title: 'Игра на контроллере', price: 590 },
    { title: 'Экономика раунда', price: 390 },
    { title: 'Выход на точку', price: 490 },
    { title: 'Работа в паре', price: 590 },
  ],
  cs2: [
    { title: 'Раскидки на Mirage', price: 490 },
    { title: 'Раскидки на Inferno', price: 490 },
    { title: 'Контроль отдачи', price: 390 },
    { title: 'Позиции на Ancient', price: 590 },
    { title: 'Экономика в Premier', price: 390 },
    { title: 'Игра после установки бомбы', price: 590 },
  ],
  dota: [
    { title: 'Линия для керри', price: 590 },
    { title: 'Действия саппорта', price: 490 },
    { title: 'Обзор карты и варды', price: 390 },
    { title: 'Микроигра на миде', price: 590 },
    { title: 'Выбор предметов', price: 490 },
    { title: 'Командные драки', price: 690 },
  ],
  minecraft: [
    { title: 'Постройка базы', price: 490 },
    { title: 'Ферма ресурсов', price: 490 },
    { title: 'Механизмы из редстоуна', price: 590 },
    { title: 'Настройка плагинов', price: 690 },
    { title: 'Резервные копии мира', price: 390 },
    { title: 'Оформление спавна', price: 590 },
  ],
  fortnite: [
    { title: 'Строительство и правки', price: 590 },
    { title: 'Тренировка в Zero Build', price: 490 },
    { title: 'Выбор места высадки', price: 390 },
    { title: 'Ротации в конце матча', price: 590 },
    { title: 'Тренировка в дуэте', price: 690 },
    { title: 'Бой на ближней дистанции', price: 490 },
  ],
};

const offerFormats = [
  { label: 'Гайд', type: 'Цифровой товар', delivery: 'auto', receiptMethod: 'without-login', seller: 'LunarStore', surcharge: 0, description: 'Пошаговое руководство с примерами и чек-листом.' },
  { label: 'Консультация', type: 'Услуга', delivery: 'manual', receiptMethod: 'without-login', seller: 'MoonMarket', surcharge: 500, description: 'Тридцатиминутная консультация с ответами на вопросы и индивидуальными рекомендациями.' },
  { label: 'Практическое занятие', type: 'Услуга', delivery: 'manual', receiptMethod: 'session', seller: 'Astra Level', surcharge: 1000, description: 'Час практики с продавцом и краткий план самостоятельной работы.' },
];

const offersPerGame = 18;
const extraOffers = games.flatMap(({ id: game, mark }) => {
  const featuredCount = featuredOffers.filter((offer) => offer.game === game).length;
  const topics = offerTopics[game];

  return offerFormats.flatMap((format) => topics.map((topic) => ({
    game,
    title: `${topic.title} · ${format.label}`,
    type: format.type,
    price: topic.price + format.surcharge,
    region: 'GLOBAL',
    delivery: format.delivery,
    receiptMethod: format.receiptMethod,
    seller: format.seller,
    mark,
    description: format.description,
  }))).slice(0, Math.max(0, offersPerGame - featuredCount));
});

export const offers = [
  ...featuredOffers,
  ...extraOffers.map((offer, index) => ({ id: featuredOffers.length + index + 1, ...offer })),
];
