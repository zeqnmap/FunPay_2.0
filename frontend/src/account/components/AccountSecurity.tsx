import { useState } from 'react';
import type { FormEvent } from 'react';
import { authRequest } from '../../shared/api/auth';

type Props = { active: boolean; email: string; balanceHidden: boolean; setBalanceHidden: (value: boolean) => void };

export function AccountSecurity({ active, email, balanceHidden, setBalanceHidden }: Props) {
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const data = Object.fromEntries([...fields].map(([key, value]) => [key, String(value)]));
    setPending(true);
    setMessage('');
    try {
      await authRequest('password', data);
      form.reset();
      setMessage('Пароль изменён.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Не удалось изменить пароль.');
    } finally { setPending(false); }
  }

  return <main id="settings-view" className="content" hidden={!active}>
    <header className="page-heading"><h1>Настройки</h1></header>
    <section className="panel account-identity-panel">
      <h2>Безопасность</h2>
      <p className="account-identity-email">Почта аккаунта: {email}</p>
      <form className="account-identity-form" onSubmit={save}>
        <label className="form-field">Текущий пароль<input name="current_password" type="password" autoComplete="current-password" maxLength={128} required /></label>
        <label className="form-field">Новый пароль<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
        <label className="form-field">Повторите пароль<input name="confirmation" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
        <button className="button button-primary" disabled={pending} type="submit">Изменить пароль</button>
      </form>
      <p className="feedback" role="status">{message}</p>
      <div className="setting-row">
        <span className="setting-copy"><strong>Скрывать суммы</strong><small>Действует до обновления страницы.</small></span>
        <button className="switch" type="button" data-preference="hideBalance" aria-label="Скрывать суммы" aria-pressed={balanceHidden} onClick={() => setBalanceHidden(!balanceHidden)} />
      </div>
    </section>
  </main>;
}
