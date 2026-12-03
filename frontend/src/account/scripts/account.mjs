export const demoProfile = {
  name: 'Алексей Шевцов',
  handle: '@alexey.store',
  email: 'alexey@funpay-demo.ru',
  phone: '+375 29 555-20-20',
  deals: { successful: 24, total: 100 },
  preferences: [
    { id: 'emailNotifications', title: 'Письма о заказах', description: 'Получать обновления о заказах на почту', group: 'notification', icon: 'mail', enabled: true },
    { id: 'messageNotifications', title: 'Новые сообщения', description: 'Получать уведомления о новых сообщениях', group: 'notification', icon: 'bell', enabled: true },
    { id: 'reviewNotifications', title: 'Новые отзывы', description: 'Получать уведомления об отзывах покупателей', group: 'notification', icon: 'bell', enabled: true },
    { id: 'publicProfile', title: 'Публичный профиль', description: 'Показывать рейтинг и объявления другим пользователям', group: 'privacy', icon: 'person', enabled: true },
  ],
};

export function dealSuccessRate({ successful, total }) {
  const percent = total > 0 ? Math.floor((successful * 100) / total) : 0;
  if (percent >= 80) return { percent, level: 'high' };
  if (percent >= 40) return { percent, level: 'medium' };
  return { percent, level: 'low' };
}

export function updateProfile(profile, changes) {
  return { ...profile, ...changes };
}

export function togglePreference(profile, preferenceId) {
  return {
    ...profile,
    preferences: profile.preferences.map((preference) => (
      preference.id === preferenceId ? { ...preference, enabled: !preference.enabled } : preference
    )),
  };
}
