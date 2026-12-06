import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { getSession } from '../api/auth';
import type { Session } from '../api/auth';
import { SiteHeader } from './SiteHeader';
import '../styles/session-gate.css';

type Props = {
  page: 'account' | 'messages';
  children: (user: NonNullable<Session['user']>) => ReactNode;
};

export function SessionGate({ page, children }: Props) {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setError(false);
    getSession().then((result) => { if (active) setSession(result); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [attempt]);

  useEffect(() => {
    function refresh() {
      if (document.visibilityState === 'visible') {
        setSession(null);
        setAttempt((value) => value + 1);
      }
    }
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, []);

  if (session?.authenticated && session.user) return children(session.user);

  return <>
    <SiteHeader page={page} help="Войдите в аккаунт, чтобы открыть личные разделы." />
    <main className="session-gate">
      <section className="session-gate-card" aria-live="polite">
        {error ? <><h1>Не удалось проверить аккаунт</h1><p>Проверьте подключение и попробуйте ещё раз.</p><button type="button" onClick={() => setAttempt((value) => value + 1)}>Повторить</button></> :
          session ? <><h1>Войдите в аккаунт</h1><p>Зарегистрируйтесь или войдите, чтобы открыть {page === 'account' ? 'личный кабинет' : 'сообщения'}.</p><div className="session-gate-actions"><a href="/auth/">Войти</a><a href="/auth/?mode=register">Зарегистрироваться</a></div></> :
            <p role="status">Проверяем аккаунт…</p>}
      </section>
    </main>
  </>;
}
