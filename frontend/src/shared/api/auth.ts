export type Session = { authenticated: boolean; user: { name: string; email: string } | null; csrfToken: string };

type AuthResponse = Session & { error?: string; errors?: Record<string, { message: string }[]> };

export async function getSession(): Promise<Session> {
  const response = await fetch('/api/auth/session/', { credentials: 'same-origin', cache: 'no-store' });
  if (!response.ok) throw new Error('Не удалось проверить сессию.');
  return response.json();
}

export async function authRequest(action: 'login' | 'register' | 'logout' | 'profile' | 'password', data: Record<string, string> = {}): Promise<void> {
  const session = await getSession();
  const response = await fetch(`/api/auth/${action}/`, {
    method: 'POST', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': session.csrfToken },
    body: JSON.stringify(data),
  });
  const result: AuthResponse = await response.json();
  if (!response.ok) {
    const details = result.errors ? Object.values(result.errors).flat().map((error) => error.message).join(' ') : '';
    throw new Error(details || result.error || 'Не удалось выполнить запрос.');
  }
}
