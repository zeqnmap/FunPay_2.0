export function Overview({ active, name, balance }: { active: boolean; name: string; balance: string }) {
  return (
    <main id="overview-view" className="content" hidden={!active}>
      <header className="page-heading"><h1>Личный кабинет</h1></header>
      <div className="panel overview-intro">
        <p>Проверяйте заказы, управляйте объявлениями и следите за балансом.</p>
        <a className="overview-link overview-profile" href="#profile">
          <span className="sidebar-mark" aria-hidden="true"><span className="icon icon-person"></span></span>
          <span className="overview-link-copy">
            <strong data-profile-name="">{name}</strong>
            <small>Открыть профиль</small>
          </span>
          <span className="overview-arrow" aria-hidden="true">→</span>
        </a>
      </div>

      <div className="overview-sections">
        <section className="panel overview-section" aria-labelledby="overview-buyer">
          <header className="overview-section-heading">
            <span className="sidebar-mark" aria-hidden="true"><span className="icon icon-bag"></span></span>
            <h2 id="overview-buyer">Покупателю</h2>
          </header>
          <ul className="overview-actions">
            <li><a className="overview-link overview-link-primary" href="/#market-catalog">
              <span className="overview-link-copy">
                <strong>Перейти в каталог</strong>
                <small>Найти товары и услуги по играм и сервисам</small>
              </span>
              <span className="overview-arrow" aria-hidden="true">→</span>
            </a></li>
            <li><a className="overview-link" href="#purchases">
              <span className="overview-link-copy">
                <strong>Мои покупки</strong>
                <small>Проверить оформленные заказы</small>
              </span>
              <span className="overview-arrow" aria-hidden="true">→</span>
            </a></li>
          </ul>
        </section>

        <section className="panel overview-section" aria-labelledby="overview-seller">
          <header className="overview-section-heading">
            <span className="sidebar-mark" aria-hidden="true"><span className="icon icon-list"></span></span>
            <h2 id="overview-seller">Продавцу</h2>
          </header>
          <ul className="overview-actions">
            <li><a className="overview-link overview-link-primary" href="#listings">
              <span className="overview-link-copy">
                <strong>Мои объявления</strong>
                <small>Проверить и изменить статусы объявлений</small>
              </span>
              <span className="overview-arrow" aria-hidden="true">→</span>
            </a></li>
            <li><a className="overview-link" href="#sales">
              <span className="overview-link-copy">
                <strong>Мои продажи</strong>
                <small>Посмотреть заказы и статистику выручки</small>
              </span>
              <span className="overview-arrow" aria-hidden="true">→</span>
            </a></li>
          </ul>
        </section>
      </div>

      <section className="panel overview-balance" aria-labelledby="overview-balance-title">
        <span className="sidebar-mark" aria-hidden="true"><span className="icon icon-wallet"></span></span>
        <div className="overview-balance-copy">
          <h2 id="overview-balance-title">Доступный баланс</h2>
          <p id="overview-balance">{balance}</p>
        </div>
        <a className="button button-quiet" href="#wallet">Открыть баланс</a>
      </section>
    </main>
  );
}
