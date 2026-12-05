import { authRequest } from '../shared/api/auth';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

export function AuthPage() {
  const register = new URLSearchParams(location.search).get('mode') === 'register';
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    document.title = `${register ? 'Регистрация' : 'Вход'} · FunPay 2.0`;
  }, [register]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const name = form.elements.namedItem('name');
    if (register && name instanceof HTMLInputElement && name.value.trim().length < 2) {
      setMessage('Введите имя не короче двух символов.');
      name.focus();
      return;
    }
    if (register && password !== confirmation) {
      setMessage('Пароли не совпадают. Проверьте и повторите ввод.');
      const confirmationField = form.elements.namedItem('confirmation');
      if (confirmationField instanceof HTMLElement) confirmationField.focus();
      return;
    }
    const fields = new FormData(form);
    const data: Record<string, string> = { email: String(fields.get('email')), password };
    if (register) { data.name = String(fields.get('name')); data.confirmation = confirmation; }
    setPending(true);
    try {
      await authRequest(register ? 'register' : 'login', data);
      window.location.assign('/');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Не удалось подключиться к серверу.');
      setPending(false);
    }
  }

  return <>
    <header className="auth-header"><a className="auth-brand" href="/">Marketplace</a><a className="auth-back" href="/#market-catalog">На главную <span aria-hidden="true">↗</span></a></header>
    <main className="auth-main">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-card-heading">
          <h1 id="auth-title">{register ? 'Создать аккаунт' : 'С возвращением'}</h1>
          <p>{register ? 'Зарегистрируйтесь, чтобы покупать и продавать на Marketplace.' : 'Войдите в аккаунт, чтобы продолжить.'}</p>
        </div>
        <form className="auth-form" onSubmit={submit}>
          {register && <label>Имя<input name="name" autoComplete="nickname" required minLength={2} maxLength={40} pattern=".*\S.*" placeholder="Как к вам обращаться" /></label>}
          <label>Электронная почта<input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="name@example.com" /></label>
          <label>Пароль<input name="password" type={showPassword ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} value={password} onChange={(event) => { setPassword(event.currentTarget.value); setMessage(''); }} required minLength={register ? 8 : undefined} maxLength={128} placeholder={register ? 'Не менее 8 символов' : 'Введите пароль'} /></label>
          {register && <label>Повторите пароль<input name="confirmation" type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={confirmation} onChange={(event) => { setConfirmation(event.currentTarget.value); setMessage(''); }} required minLength={8} maxLength={128} placeholder="Повторите пароль" /></label>}
          <label className="auth-show-password"><input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.currentTarget.checked)} /> Показать пароль</label>
          <p className="auth-message" role="status">{message}</p>
          <button className="auth-submit" type="submit" disabled={pending}>{register ? 'Зарегистрироваться' : 'Войти'}</button>
        </form>
        <p className="auth-switch">{register ? 'Уже есть аккаунт?' : 'Ещё нет аккаунта?'} <a href={register ? '/auth/' : '/auth/?mode=register'}>{register ? 'Войти' : 'Зарегистрироваться'}</a></p>
      </section>
    </main>
  </>;
}
