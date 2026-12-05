import { useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { Contact, ProfileData, SecurityField } from '../accountTypes';
import { togglePreference } from '../scripts/account.mjs';
import { demoSecondFactor, passwordError } from '../scripts/settings/model.mjs';
import { AccountDialog } from './AccountDialog';

type Props = {
  active: boolean;
  profile: ProfileData;
  onEditContact: (field: Contact) => void;
  highlight?: SecurityField;
  balanceHidden: boolean;
  setBalanceHidden: (hidden: boolean) => void;
  feedback: string;
  setFeedback: (message: string) => void;
};

const balancePreference = {
  id: 'hideBalance', title: 'Скрывать суммы', description: 'Скрывать остаток и операции на вкладке «Баланс»',
  icon: 'wallet', group: 'privacy',
};

export function Settings({ active, profile, onEditContact, highlight, balanceHidden, setBalanceHidden, feedback, setFeedback }: Props) {
  const [settings, setSettings] = useState(profile);
  const [twoFactor, setTwoFactor] = useState(false);
  const [dialog, setDialog] = useState<'password' | 'twoFactor'>();
  const passwordForm = useRef<HTMLFormElement>(null);
  const factorForm = useRef<HTMLFormElement>(null);
  const repeat = useRef<HTMLInputElement>(null);
  const highlightRow = useRef<HTMLLIElement>(null);

  useLayoutEffect(() => {
    if (active && highlight) highlightRow.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, [active, highlight]);

  function preferences(group: string) {
    return [...settings.preferences, { ...balancePreference, enabled: balanceHidden }]
      .filter((item) => item.group === group)
      .map(({ id, title, description, icon, enabled }) => (
        <li className="setting-row" key={id}>
          <span className="setting-icon" aria-hidden="true"><span className={`icon icon-${icon}`} /></span>
          <span className="setting-copy"><strong id={`preference-${id}`}>{title}</strong><small id={`description-${id}`}>{description}</small></span>
          <button className="switch" type="button" data-preference={id} aria-pressed={enabled} aria-labelledby={`preference-${id}`}
            aria-describedby={`description-${id}`} onClick={() => {
              if (id === balancePreference.id) {
                setBalanceHidden(!enabled);
                setFeedback(enabled ? 'Суммы на вкладке «Баланс» видны.' : 'Суммы на вкладке «Баланс» скрыты.');
              } else {
                setSettings((current) => togglePreference(current, id));
                setFeedback(`Настройка «${title}» ${enabled ? 'выключена' : 'включена'} в демо.`);
              }
            }} />
        </li>
      ));
  }

  function closeDialog() {
    passwordForm.current?.reset();
    factorForm.current?.reset();
    repeat.current?.setCustomValidity('');
    (factorForm.current?.elements.namedItem('code') as HTMLInputElement | null)?.setCustomValidity('');
    setDialog(undefined);
  }

  function checkPassword(event: FormEvent<HTMLFormElement>) {
    if ((event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'cancel') return;
    event.preventDefault();
    const field = repeat.current!;
    const password = event.currentTarget.elements.namedItem('password') as HTMLInputElement;
    const error = passwordError(password.value, field.value);
    field.setCustomValidity(error);
    if (error) {
      field.reportValidity();
      return;
    }
    closeDialog();
    setFeedback('Проверка пароля в демо прошла.');
  }

  function checkCode(event: FormEvent<HTMLFormElement>) {
    if ((event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'cancel') return;
    event.preventDefault();
    const code = event.currentTarget.elements.namedItem('code') as HTMLInputElement;
    if (code.value !== demoSecondFactor) {
      code.setCustomValidity('Тестовый код не совпадает.');
      code.reportValidity();
      return;
    }
    setTwoFactor(!twoFactor);
    closeDialog();
    setFeedback(`Двухфакторная аутентификация ${twoFactor ? 'выключена' : 'включена'} в демо.`);
  }

  return (
    <main id="settings-view" className="content" hidden={!active}>
      <header className="page-heading"><h1>Настройки</h1></header>
      <div className="account-settings">
        <div className="account-settings-column">
          <section className="panel" aria-labelledby="notifications-settings-title">
            <div className="panel-heading"><h2 id="notifications-settings-title">Уведомления</h2></div>
            <ul id="notification-settings" className="setting-list">{preferences("notification")}</ul>
          </section>
        </div>
        <div className="account-settings-column">
          <section className="panel" aria-labelledby="security-title">
            <div className="panel-heading"><h2 id="security-title">Безопасность</h2></div>
            <ul className="setting-list">
              <li ref={highlight === "email" ? highlightRow : undefined} className={highlight === "email" ? "setting-row settings-row-highlight" : "setting-row"}>
                <span className="setting-icon" aria-hidden="true"><span className="icon icon-mail"></span></span>
                <span className="setting-copy"><strong>Почта</strong><small data-profile-email="">{profile.email}</small></span>
                <button id="settings-email" onClick={() => onEditContact("email")} className="button button-small button-quiet" type="button" data-edit="email" aria-label="Изменить почту">Изменить</button>
              </li>
              <li ref={highlight === "password" ? highlightRow : undefined} className={highlight === "password" ? "setting-row settings-row-highlight" : "setting-row"}>
                <span className="setting-icon" aria-hidden="true"><span className="icon icon-lock"></span></span>
                <span className="setting-copy"><strong>Пароль</strong><small aria-hidden="true">********</small></span>
                <button id="settings-password" onClick={() => setDialog("password")} className="button button-small button-quiet" type="button">Изменить<span className="sr-only"> пароль</span></button>
              </li>
              <li ref={highlight === "phone" ? highlightRow : undefined} className={highlight === "phone" ? "setting-row settings-row-highlight" : "setting-row"}>
                <span className="setting-icon" aria-hidden="true"><span className="icon icon-phone"></span></span>
                <span className="setting-copy"><strong>Телефон</strong><small data-profile-phone="">{profile.phone}</small></span>
                <button id="settings-phone" onClick={() => onEditContact("phone")} className="button button-small button-quiet" type="button" data-edit="phone" aria-label="Изменить телефон">Изменить</button>
              </li>
              <li className="setting-row">
                <span className="setting-icon" aria-hidden="true"><span className="icon icon-lock"></span></span>
                <span className="setting-copy"><strong>Двухфакторная аутентификация</strong><small id="settings-two-factor-status">{twoFactor ? "Включена в демо" : "Выключена в демо"}</small></span>
                <button id="settings-two-factor" onClick={() => setDialog("twoFactor")} className="button button-small button-quiet" type="button">Настроить<span className="sr-only"> двухфакторную аутентификацию</span></button>
              </li>
            </ul>
          </section>

          <section className="panel" aria-labelledby="privacy-settings-title">
            <div className="panel-heading"><h2 id="privacy-settings-title">Приватность</h2></div>
            <ul id="privacy-settings" className="setting-list">{preferences("privacy")}</ul>
          </section>
        </div>
      </div>
      <p className="settings-demo-note">Настройки действуют в демо до перезагрузки страницы.</p>
      <p id="settings-feedback" className="feedback" role="status">{feedback}</p>
      <AccountDialog active={dialog === "password"} onDismiss={closeDialog} initialFocus="#settings-password-new" id="settings-password-dialog" className="profile-dialog" aria-labelledby="settings-password-title">
        <form method="dialog" onSubmit={checkPassword} onInput={() => repeat.current?.setCustomValidity("")} ref={passwordForm}>
          <div className="dialog-heading">
            <h2 id="settings-password-title">Изменить пароль</h2>
            <button className="button close-button" value="cancel" formNoValidate aria-label="Закрыть">×</button>
          </div>
          <fieldset className="form-fields" aria-label="Демонстрационный пароль">
            <label className="form-field">Новый пароль для демо<input id="settings-password-new" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={80} required autoFocus /></label>
            <label className="form-field">Повторите пароль<input id="settings-password-repeat" ref={repeat} type="password" autoComplete="new-password" minLength={8} maxLength={80} required /></label>
          </fieldset>
          <p className="dialog-note">Для проверки используйте вымышленный пароль от 8 символов.</p>
          <div className="dialog-actions">
            <button className="button button-quiet" value="cancel" formNoValidate>Отмена</button>
            <button className="button button-primary" value="save">Проверить</button>
          </div>
        </form>
      </AccountDialog>
      <AccountDialog active={dialog === "twoFactor"} onDismiss={closeDialog} initialFocus="#settings-two-factor-code" id="settings-two-factor-dialog" className="profile-dialog" aria-labelledby="settings-two-factor-title">
        <form method="dialog" onSubmit={checkCode} ref={factorForm}>
          <div className="dialog-heading">
            <h2 id="settings-two-factor-title">Двухфакторная аутентификация</h2>
            <button className="button close-button" value="cancel" formNoValidate aria-label="Закрыть">×</button>
          </div>
          <p className="dialog-note">Введите тестовый код <strong id="settings-demo-code">{demoSecondFactor}</strong>, чтобы подтвердить изменение в демо.</p>
          <label className="form-field settings-code-field">Код подтверждения
            <input id="settings-two-factor-code" name="code" onInput={(event) => event.currentTarget.setCustomValidity("")} type="text" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required autoFocus />
          </label>
          <div className="dialog-actions">
            <button className="button button-quiet" value="cancel" formNoValidate>Отмена</button>
            <button id="settings-two-factor-submit" className="button button-primary" value="save">{twoFactor ? "Выключить в демо" : "Включить в демо"}</button>
          </div>
        </form>
      </AccountDialog>
    </main>
  );
}
