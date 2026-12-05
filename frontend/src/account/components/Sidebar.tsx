export function Sidebar({ section }: { section: string }) {
  return (
    <aside className="sidebar sidebar-frame" aria-label="Разделы кабинета">
      <p className="sidebar-title">Личный кабинет</p>
      <nav className="sidebar-nav" aria-label="Личный кабинет">
        <a href="#overview" className="sidebar-link" aria-current={section === "overview" ? "page" : undefined}><span className="sidebar-mark" aria-hidden="true"><span className="icon icon-grid"></span></span>Обзор</a>
        <a href="#profile" className="sidebar-link" aria-current={section === "profile" ? "page" : undefined}><span className="sidebar-mark" aria-hidden="true"><span className="icon icon-person"></span></span>Профиль</a>
        <a href="#purchases" className="sidebar-link" aria-current={section === "purchases" ? "page" : undefined}><span className="sidebar-mark" aria-hidden="true"><span className="icon icon-bag"></span></span>Мои покупки</a>
        <a href="#wallet" className="sidebar-link" aria-current={section === "wallet" ? "page" : undefined}><span className="sidebar-mark" aria-hidden="true"><span className="icon icon-wallet"></span></span>Баланс</a>
        <a href="#reviews" className="sidebar-link" aria-current={section === "reviews" ? "page" : undefined}><span className="sidebar-mark" aria-hidden="true"><span className="icon icon-symbol">☆</span></span>Отзывы</a>
      </nav>
      <p className="sidebar-title sidebar-title-secondary">Продавцу</p>
      <nav className="sidebar-nav" aria-label="Продавцу">
        <a href="#sales" className="sidebar-link" aria-current={section === "sales" ? "page" : undefined}><span className="sidebar-mark" aria-hidden="true"><span className="icon icon-chart"></span></span>Мои продажи</a>
        <a href="#listings" className="sidebar-link" aria-current={section === "listings" ? "page" : undefined}><span className="sidebar-mark" aria-hidden="true"><span className="icon icon-list"></span></span>Объявления</a>
      </nav>
      <p className="sidebar-title sidebar-title-secondary">Быстрый доступ</p>
      <nav className="sidebar-nav" aria-label="Быстрый доступ">
        <a href="#settings" className="sidebar-link" aria-current={section === "settings" ? "page" : undefined}><span className="sidebar-mark" aria-hidden="true"><span className="icon icon-symbol">⚙︎</span></span>Настройки</a>
        <a href="#support" className="sidebar-link" aria-current={section === "support" ? "page" : undefined}><span className="sidebar-mark" aria-hidden="true"><span className="icon icon-help">?</span></span>Поддержка</a>
      </nav>
    </aside>
  );
}
