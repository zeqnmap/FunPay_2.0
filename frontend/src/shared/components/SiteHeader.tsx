import { useEffect, useRef, useState } from 'react';
import { authRequest, getSession } from '../api/auth';
import type { MouseEventHandler, ReactNode, Ref } from 'react';

const sections = [
  ['profile', 'Профиль'], ['purchases', 'Мои покупки'], ['wallet', 'Баланс'],
  ['settings', 'Настройки'], ['support', 'Поддержка'],
];

type Props = {
  page: 'marketplace' | 'account' | 'messages';
  help: string;
  section?: string;
  headerRef?: Ref<HTMLElement>;
  title?: ReactNode;
  intro?: boolean;
  onHome?: MouseEventHandler<HTMLAnchorElement>;
  session?: { onLogout: () => void };
};

export function SiteHeader({ page, help, section, headerRef, title, intro, onHome, session }: Props) {
  const [signedIn, setSignedIn] = useState(false);
  const [authError, setAuthError] = useState('');
  useEffect(() => { getSession().then((result) => setSignedIn(result.authenticated)).catch(() => setAuthError('Сервер аккаунта недоступен.')); }, []);
  const account = useRef<HTMLDetailsElement>(null);
  const assistance = useRef<HTMLDetailsElement>(null);
  const accountHome = page === 'account' ? '#overview' : '/account/';
  const accountSection = (id: string) => page === 'account' ? `#${id}` : `/account/#${id}`;

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      for (const popover of [account.current, assistance.current]) {
        if (popover && !popover.contains(event.target)) popover.open = false;
      }
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, []);

  function closeOnEscape(event: React.KeyboardEvent<HTMLDetailsElement>) {
    if (event.key === 'Escape' && event.currentTarget.open) {
      event.currentTarget.open = false;
      event.currentTarget.querySelector('summary')?.focus({ preventScroll: true });
    }
  }

  return <header ref={headerRef} className={intro ? 'topbar header-intro' : 'topbar'}>
    <div className="topbar-inner">
      {page === 'marketplace' ? <a className="marketplace-home" href="#" onClick={onHome} aria-label="Marketplace — наверх">
        <h1 className="intro-title" aria-label="Marketplace">{title ?? 'Marketplace'}</h1>
      </a> : <a className="marketplace-home intro-title" href="/">Marketplace</a>}
      <nav className="header-tabs" aria-label="Основная навигация" inert={intro}>
        <a id="nav-purchases" href="/#market-catalog" aria-current={page === 'marketplace' ? 'page' : undefined}>Покупки</a>
        <a href={accountHome} aria-current={page === 'account' ? 'page' : undefined}>Кабинет</a>
        <a id="nav-messages" href="/messages/" aria-current={page === 'messages' ? 'page' : undefined}>Сообщения</a>
      </nav>
      <div className="header-actions" inert={intro}>
        <details ref={assistance} className="header-popover" name="header-popup" onKeyDown={closeOnEscape}>
          <summary aria-label="Помощь">?</summary>
          <div className="header-popover-content"><h2>Помощь</h2><p>{help}</p></div>
        </details>
        <details ref={account} className="header-popover" name="header-popup" onKeyDown={closeOnEscape}>
          <summary aria-label="Аккаунт"><span className="account-icon" aria-hidden="true" /></summary>
          <div className="header-popover-content">
            <h2>Аккаунт</h2>
            {!session && !signedIn && <div className="account-auth-menu">
              <a className="account-auth-link" href="/auth/">Войти</a>
              <a className="account-auth-link" href="/auth/?mode=register">Зарегистрироваться</a>
            </div>}
            <nav className="account-menu" aria-label="Разделы аккаунта" onClick={(event) => {
              if (event.target instanceof Element && event.target.closest('a') && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && account.current) {
                account.current.open = false;
                if (page === 'account') account.current.querySelector('summary')?.focus({ preventScroll: true });
              }
            }}>
              <a className="account-menu-link" href={accountHome} aria-current={page === 'account' && section === 'overview' ? 'page' : undefined}>
                Личный кабинет <span className="account-menu-arrow" aria-hidden="true" />
              </a>
              {sections.map(([id, label]) => <a key={id} className="account-menu-link" href={accountSection(id)}
                aria-current={page === 'account' && section === id ? 'page' : undefined}>{label}</a>)}
            </nav>
            {(session || signedIn) && <button className="account-menu-link account-logout" type="button" onClick={() => {
              if (session) { session.onLogout(); return; }
              authRequest('logout').then(() => { setSignedIn(false); window.location.assign('/'); }).catch(() => setAuthError('Не удалось выйти. Попробуйте ещё раз.'));
            }}>Выйти</button>}
            {authError && <p role="status">{authError}</p>}
          </div>
        </details>
      </div>
    </div>
  </header>;
}
