import { useState } from 'react';
import type { FormEvent } from 'react';
import { authRequest } from '../../shared/api/auth';
import type { Session } from '../../shared/api/auth';

type User = NonNullable<Session['user']>;

type Props = { active: boolean; user: User; onUpdate: (user: User) => void };

export function AccountIdentity({ active, user, onUpdate }: Props) {
  const [name, setName] = useState(user.name);
  const [feedback, setFeedback] = useState('');
  const [pending, setPending] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setFeedback('');
    try {
      await authRequest('profile', { name });
      onUpdate({ ...user, name: name.trim() });
      setFeedback('Имя сохранено.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Не удалось сохранить имя.');
    } finally { setPending(false); }
  }

  return <main id="profile-view" className="content" hidden={!active}>
    <header className="page-heading"><h1>Профиль</h1></header>
    <section className="panel account-identity-panel">
      <h2 id="profile-name">{user.name}</h2>
      <p className="account-identity-email">{user.email}</p>
      <form className="account-identity-form" onSubmit={save}>
        <label className="form-field">Имя<input name="name" value={name} onChange={(event) => setName(event.currentTarget.value)} minLength={2} maxLength={40} required /></label>
        <button className="button button-primary" disabled={pending} type="submit">Сохранить имя</button>
      </form>
      <p className="feedback" role="status">{feedback}</p>
    </section>
  </main>;
}
