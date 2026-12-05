import { PreviewCanvas } from './PreviewCanvas';
import type { MouseEvent } from 'react';
import { dealSuccessRate } from '../scripts/account.mjs';
import { initials } from '../accountTypes';
import type { ProfileData, SecurityField } from '../accountTypes';

type Props = {
  active: boolean;
  profile: ProfileData;
  avatar?: ImageData;
  onEdit: () => void;
  onSettings: (event: MouseEvent<HTMLAnchorElement>, field: SecurityField) => void;
  feedback: string;
  setFeedback: (message: string) => void;
};

export function Profile({ active, profile, avatar, onEdit, onSettings, feedback, setFeedback }: Props) {
  const rate = dealSuccessRate(profile.deals);

  return (
    <main id="profile-view" className="content" hidden={!active}>
      <header className="page-heading">
        <h1>Профиль</h1>
      </header>

      <section className="profile-hero" aria-labelledby="profile-name">
        <div className="profile-avatar" aria-hidden="true">
          <span data-avatar-initials="" hidden={Boolean(avatar)}>{initials(profile.name)}</span>
          {avatar && <PreviewCanvas className="account-avatar-image" data-account-avatar="" image={avatar} width={192} height={192} />}
        </div>
        <div className="profile-identity">
          <div className="identity-line">
            <h2 id="profile-name" data-profile-name="">{profile.name}</h2>
            <span className="status-chip">В сети</span>
          </div>
          <p className="profile-handle" data-profile-handle="">{profile.handle}</p>
          <p className="member-since">На площадке с ноября 2024</p>
        </div>
        <button id="edit-profile" onClick={onEdit} className="button button-primary" type="button">
          <span className="icon icon-pencil" aria-hidden="true"></span>
          Редактировать профиль
        </button>
      </section>

      <dl className="summary-strip" aria-label="Статистика аккаунта">
        <div><dt>Рейтинг продавца</dt><dd>4.98 <small>/ 5</small></dd></div>
        <div>
          <dt>Успешных сделок</dt>
          <dd className="deal-summary">
            <span data-deal-count="">{profile.deals.successful}/{profile.deals.total}</span>
            <small className="deal-rate" data-deal-rate="" data-level={rate.level}>{rate.percent}%</small>
          </dd>
        </div>
        <div><dt>Активных объявлений</dt><dd>6</dd></div>
        <div><dt>Баланс</dt><dd>8 460 <small>₽</small></dd></div>
      </dl>

      <section className="panel" aria-labelledby="personal-info-title">
        <div className="panel-heading"><h2 id="personal-info-title">Личная информация</h2></div>
        <ul className="setting-list">
          <li className="setting-row">
            <span className="setting-icon" aria-hidden="true"><span className="icon icon-mail"></span></span>
            <span className="setting-copy"><strong>Почта</strong><small data-profile-email="">{profile.email}</small></span>
            <a className="button button-small button-quiet" href="#settings" data-settings-editor="settings-email" onClick={(event) => onSettings(event, "email")} aria-label="Изменить почту">Изменить</a>
          </li>
          <li className="setting-row">
            <span className="setting-icon" aria-hidden="true"><span className="icon icon-lock"></span></span>
            <span className="setting-copy"><strong>Пароль</strong><small aria-hidden="true">********</small></span>
            <a className="button button-small button-quiet" href="#settings" data-settings-editor="settings-password" onClick={(event) => onSettings(event, "password")} aria-label="Изменить пароль">Изменить</a>
          </li>
          <li className="setting-row">
            <span className="setting-icon" aria-hidden="true"><span className="icon icon-phone"></span></span>
            <span className="setting-copy"><strong>Телефон</strong><small data-profile-phone="">{profile.phone}</small></span>
            <a className="button button-small button-quiet" href="#settings" data-settings-editor="settings-phone" onClick={(event) => onSettings(event, "phone")} aria-label="Изменить телефон">Изменить</a>
          </li>
        </ul>
      </section>

      <section className="panel activity-panel" aria-labelledby="activity-title">
        <div className="panel-heading">
          <h2 id="activity-title">Последняя активность</h2>
          <button className="button button-small" type="button" data-section="Полная история" onClick={() => setFeedback("Раздел «Полная история» будет доступен на следующем этапе демо.")}>Вся история <span aria-hidden="true">↗</span></button>
        </div>
        <div className="activity-table-wrap" role="region" aria-label="Таблица последних действий" tabIndex={0}>
          <table className="activity-table">
            <thead>
              <tr><th scope="col">Действие</th><th scope="col">Детали</th><th scope="col">Дата</th><th scope="col">Статус</th></tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row"><span className="activity-event"><span className="activity-icon" aria-hidden="true">+</span>Пополнение баланса</span></th>
                <td>+5 000 ₽ через банковскую карту</td>
                <td><time dateTime="2026-11-28T12:40">28 нояб. 2026, 12:40</time></td>
                <td><span className="status-chip">Выполнено</span></td>
              </tr>
              <tr>
                <th scope="row"><span className="activity-event"><span className="activity-icon" aria-hidden="true">✓</span>Заказ подтверждён</span></th>
                <td>Discord Nitro на месяц</td>
                <td><time dateTime="2026-11-27T18:05">27 нояб. 2026, 18:05</time></td>
                <td><span className="status-chip">Выполнено</span></td>
              </tr>
              <tr>
                <th scope="row"><span className="activity-event"><span className="activity-icon" aria-hidden="true">↑</span>Объявление поднято</span></th>
                <td>Подарочная карта Steam</td>
                <td><time dateTime="2026-11-26T09:23">26 нояб. 2026, 09:23</time></td>
                <td><span className="status-chip">Выполнено</span></td>
              </tr>
              <tr>
                <th scope="row"><span className="activity-event"><span className="activity-icon" aria-hidden="true"><span className="icon icon-person"></span></span>Профиль обновлён</span></th>
                <td>Настройки публичного профиля</td>
                <td><time dateTime="2026-11-25T16:51">25 нояб. 2026, 16:51</time></td>
                <td><span className="status-chip">Выполнено</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <p id="feedback" className="feedback" role="status">{feedback}</p>
    </main>
  );
}
