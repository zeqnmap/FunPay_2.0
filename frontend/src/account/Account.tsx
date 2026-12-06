import { SessionGate } from '../shared/components/SessionGate';
import type { Session } from '../shared/api/auth';
import { useEffect, useState } from 'react';
import { SiteHeader } from '../shared/components/SiteHeader';
import { AccountSectionContext } from './AccountSectionContext';
import type { Purchase } from './accountTypes';
import { demoPurchases } from './scripts/purchases/demo-data.mjs';
import { Overview } from './components/Overview';
import { AccountIdentity } from './components/AccountIdentity';
import { AccountSecurity } from './components/AccountSecurity';
import { Purchases } from './components/Purchases';
import { Reviews } from './components/Reviews';
import { Listings } from './components/Listings';
import { Sales } from './components/Sales';
import { Sidebar } from './components/Sidebar';
import { Support } from './components/Support';
import { Wallet } from './components/Wallet';

const sections = ['overview', 'profile', 'purchases', 'wallet', 'reviews', 'settings', 'support', 'sales', 'listings'] as const;
type Section = (typeof sections)[number];

function currentSection() {
  const section = (location.hash.slice(1) || 'overview') as Section;
  return sections.includes(section) ? section : undefined;
}

export function Account() {
  return <SessionGate page="account">{(user) => <AccountContent user={user} />}</SessionGate>;
}

function AccountContent({ user }: { user: NonNullable<Session['user']> }) {
  const [section, setSection] = useState<Section>(() => currentSection() ?? 'overview');
  const [profile, setProfile] = useState(user);
  const [balanceHidden, setBalanceHidden] = useState(false);
  const [orders, setOrders] = useState<Purchase[]>(demoPurchases as Purchase[]);
  const [purchaseSearch, setPurchaseSearch] = useState({ query: '', group: 'all' });

  useEffect(() => {
    let previous = currentSection() ?? 'overview';
    if (previous === 'listings') window.scrollTo({ top: 0, behavior: 'instant' });
    function navigate() {
      const next = currentSection();
      if (!next || next === previous) return;
      previous = next;
      window.scrollTo({ top: 0, behavior: 'instant' });
      setSection(next);
    }
    window.addEventListener('hashchange', navigate);
    return () => {
      window.removeEventListener('hashchange', navigate);
    };
  }, []);

  function searchPurchases(query: string) {
    setPurchaseSearch({ query, group: 'all' });
  }

  return <AccountSectionContext value={section}>
    <SiteHeader page="account" section={section} help="Имя и контакты можно изменить в профиле. Уведомления и безопасность доступны в настройках." />
    <div className="shell app-layout">
      <p className="session-demo-note">Покупки, продажи, объявления, баланс и отзывы пока показаны на демонстрационных данных.</p>
      <Sidebar section={section} />
      <Overview active={section === 'overview'} name={profile.name} />
      <Purchases active={section === 'purchases'} orders={orders} setOrders={setOrders} searchState={purchaseSearch} setSearchState={setPurchaseSearch} />
      <Wallet active={section === 'wallet'} balanceHidden={balanceHidden} setBalanceHidden={setBalanceHidden} onPurchaseSearch={searchPurchases} />
      <Reviews active={section === 'reviews'} />
      <AccountIdentity active={section === 'profile'} user={profile} onUpdate={setProfile} />
      <AccountSecurity active={section === 'settings'} email={profile.email} balanceHidden={balanceHidden} setBalanceHidden={setBalanceHidden} />
      <Support active={section === 'support'} orders={orders} onOrder={searchPurchases} />
      <Sales active={section === 'sales'} />
      <Listings active={section === 'listings'} seller={profile.name} />
    </div>
  </AccountSectionContext>;
}
