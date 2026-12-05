export function SalesActivity({ active, onOpen }: { active: boolean; onOpen: () => void }) {
  return (
      <aside id="sales-activity" hidden={!active} className="panel sales-log-panel" aria-labelledby="sales-log-title">
        <div className="panel-heading">
          <h2 id="sales-log-title">Последняя активность</h2>
          <button id="open-log" onClick={onOpen} className="button button-small" type="button">Вся история</button>
        </div>
        <ol className="sales-log">
          <li><span className="log-mark" aria-hidden="true">+</span><div><strong>Новый заказ</strong><span>Подарочная карта Steam · 950 ₽</span></div><time>2 мин</time></li>
          <li><span className="log-mark" aria-hidden="true">↑</span><div><strong>Выплата обработана</strong><span>3 000 ₽ поступят на карту</span></div><time>28 мин</time></li>
          <li><span className="log-mark" aria-hidden="true">+</span><div><strong>Новый заказ</strong><span>Discord Nitro на месяц · 790 ₽</span></div><time>1 ч</time></li>
          <li><span className="log-mark" aria-hidden="true">✓</span><div><strong>Объявление продано</strong><span>Настройка игрового сервера</span></div><time>2 ч</time></li>
          <li><span className="log-mark" aria-hidden="true">↑</span><div><strong>Объявление поднято</strong><span>Цифровой код Xbox</span></div><time>3 ч</time></li>
        </ol>
      </aside>
  );
}
