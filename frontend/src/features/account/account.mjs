export const demoProfile = {
  name: 'Алексей Шевцов',
  handle: '@alexey.store',
  email: 'alexey@funpay-demo.ru',
  phone: '+375 29 555-20-20',
  preferences: [
    { id: 'twoFactor', title: 'Двухфакторная защита', description: 'Запрашивать код при входе с нового устройства', enabled: true },
    { id: 'emailNotifications', title: 'Письма о заказах', description: 'Присылать важные обновления на почту', enabled: true },
    { id: 'publicProfile', title: 'Публичный профиль', description: 'Показывать рейтинг и объявления другим пользователям', enabled: true },
  ],
};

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
