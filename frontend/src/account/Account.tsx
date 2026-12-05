import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { SiteHeader } from '../shared/components/SiteHeader';
import { AccountSectionContext } from './AccountSectionContext';
import type { Contact, Purchase, SecurityField } from './accountTypes';
import { demoProfile, updateProfile } from './scripts/account.mjs';
import { demoPurchases } from './scripts/purchases/demo-data.mjs';
import { demoSales } from './scripts/sales/sales.mjs';
import { Overview } from './components/Overview';
import { Profile } from './components/Profile';
import { ProfileEditor } from './components/ProfileEditor';
import { Purchases } from './components/Purchases';
import { Reviews } from './components/Reviews';
import { Seller } from './components/Seller';
import { Settings } from './components/Settings';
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
  const [section, setSection] = useState<Section>(() => currentSection() ?? 'overview');
  const [profile, setProfile] = useState(demoProfile);
  const [avatar, setAvatar] = useState<ImageData>();
  const [editor, setEditor] = useState<'profile' | Contact | null>(null);
  const [profileFeedback, setProfileFeedback] = useState('');
  const [settingsFeedback, setSettingsFeedback] = useState('');
  const [balanceHidden, setBalanceHidden] = useState(false);
  const [orders, setOrders] = useState<Purchase[]>(demoPurchases as Purchase[]);
  const [purchaseSearch, setPurchaseSearch] = useState({ query: '', group: 'all' });
  const [highlight, setHighlight] = useState<SecurityField>();
  const requestedHighlight = useRef<SecurityField>(undefined);

  useEffect(() => {
    let previous = currentSection() ?? 'overview';
    let timer: ReturnType<typeof setTimeout>;
    if (previous === 'listings') window.scrollTo({ top: 0, behavior: 'instant' });
    function navigate() {
      const next = currentSection();
      if (!next || next === previous) return;
      previous = next;
      window.scrollTo({ top: 0, behavior: 'instant' });
      setSection(next);
      const field = next === 'settings' ? requestedHighlight.current : undefined;
      requestedHighlight.current = undefined;
      clearTimeout(timer);
      setHighlight(field);
      if (field) timer = setTimeout(() => setHighlight(undefined), 1000);
    }
    window.addEventListener('hashchange', navigate);
    return () => {
      window.removeEventListener('hashchange', navigate);
      clearTimeout(timer);
    };
  }, []);

  function openSettings(event: MouseEvent<HTMLAnchorElement>, field: SecurityField) {
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !event.defaultPrevented) {
      requestedHighlight.current = field;
    }
  }

  function saveProfile(changes: Partial<typeof profile>, image?: ImageData) {
    setProfile((current) => updateProfile(current, changes));
    if (editor === 'profile') {
      setAvatar(image);
      setProfileFeedback('Профиль обновлен в демо-режиме.');
    } else {
      setSettingsFeedback(`${editor === 'email' ? 'Почта обновлена' : 'Телефон обновлён'} в демо-режиме.`);
    }
  }

  function searchPurchases(query: string) {
    setPurchaseSearch({ query, group: 'all' });
  }

  const balance = new Intl.NumberFormat('ru-RU', {
    style: 'currency', currency: 'RUB', maximumFractionDigits: 0,
  }).format(demoSales.balance);

  return <AccountSectionContext value={section}>
    <SiteHeader page="account" section={section} help="Имя и контакты можно изменить в профиле. Уведомления и безопасность доступны в настройках." />
    <div className="shell app-layout">
      <Sidebar section={section} />
      <Overview active={section === 'overview'} name={profile.name} balance={balance} />
      <Purchases active={section === 'purchases'} orders={orders} setOrders={setOrders} searchState={purchaseSearch} setSearchState={setPurchaseSearch} />
      <Wallet active={section === 'wallet'} balanceHidden={balanceHidden} setBalanceHidden={setBalanceHidden} onOrder={searchPurchases} />
      <Reviews active={section === 'reviews'} />
      <Profile active={section === 'profile'} profile={profile} avatar={avatar} onEdit={() => setEditor('profile')}
        onSettings={openSettings} feedback={profileFeedback} setFeedback={setProfileFeedback} />
      <Settings active={section === 'settings'} profile={profile} onEditContact={setEditor} highlight={highlight}
        balanceHidden={balanceHidden} setBalanceHidden={setBalanceHidden} feedback={settingsFeedback} setFeedback={setSettingsFeedback} />
      <Support active={section === 'support'} orders={orders} onOrder={searchPurchases} />
      <Seller mode={section === 'sales' || section === 'listings' ? section : null} seller={profile.name} balance={balance} />
    </div>
    <ProfileEditor profile={profile} avatar={avatar} target={editor} onClose={() => setEditor(null)} onSave={saveProfile} />
  </AccountSectionContext>;
}
