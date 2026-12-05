import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import '../styles/auth-dialog.css';

type Mode = 'login' | 'register';

type Props = {
  mode: Mode | null;
  onClose: () => void;
  onModeChange: (mode: Mode) => void;
};

export function AuthDialog({ mode, onClose, onModeChange }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (mode && !element.open) element.showModal();
    if (!mode && element.open) element.close();
    setMessage('');
    setPassword('');
    setConfirmation('');
  }, [mode]);

  function close() {
    dialog.current?.close();
    onClose();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === 'register' && password !== confirmation) {
      setMessage('Пароли не совпадают.');
      return;
    }
    setMessage('Вход и регистрация станут доступны после подключения сервера.');
  }

  return <dialog ref={dialog} className="auth-dialog" aria-labelledby="auth-title" onCancel={(event) => { event.preventDefault(); close(); }}>
    <form onSubmit={submit}>
      <div className="auth-heading">
        <h2 id="auth-title">{mode === 'register' ? 'Регистрация' : 'Вход'}</h2>
        <button className="auth-close" type="button" aria-label="Закрыть" onClick={close}>×</button>
      </div>
      <div className="auth-fields">
        {mode === 'register' && <label>Имя<input name="name" autoComplete="nickname" required maxLength={40} pattern=".*\S.*" /></label>}
        <label>Электронная почта<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
        <label>Пароль<input name="password" type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.currentTarget.value)} required minLength={8} /></label>
        {mode === 'register' && <label>Повторите пароль<input name="confirmation" type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.currentTarget.value)} required minLength={8} /></label>}
      </div>
      <p className="auth-message" role="status">{message}</p>
      <button className="auth-submit" type="submit">{mode === 'register' ? 'Зарегистрироваться' : 'Войти'}</button>
      <p className="auth-switch">{mode === 'register' ? 'Уже есть аккаунт?' : 'Ещё нет аккаунта?'}{' '}
        <button type="button" onClick={() => onModeChange(mode === 'register' ? 'login' : 'register')}>
          {mode === 'register' ? 'Войти' : 'Зарегистрироваться'}
        </button>
      </p>
    </form>
  </dialog>;
}
