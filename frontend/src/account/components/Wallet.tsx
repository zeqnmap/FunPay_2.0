import { useRef, useState } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import { demoLedger, demoWalletBalance } from '../scripts/wallet/demo-data.mjs';
import { filterLedger, groupLedgerByDay, ledgerCsv, operationTypes, summarizeLedger } from '../scripts/wallet/ledger.mjs';
import { AccountDialog } from './AccountDialog';

type Operation = {
  id: string;
  type: keyof typeof operationTypes;
  title: string;
  counterparty: string;
  timestamp: string;
  orderId?: string;
  amount: number;
  balance: number;
};
type Props = {
  active: boolean;
  balanceHidden: boolean;
  setBalanceHidden: (hidden: boolean) => void;
  onOrder: (id: string) => void;
};

const moneyOptions = { style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 2 } as const;
const money = new Intl.NumberFormat('ru-RU', moneyOptions);
const moneySigned = new Intl.NumberFormat('ru-RU', { ...moneyOptions, signDisplay: 'exceptZero' });
const dayLabel = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Minsk' });
const monthLabel = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'Europe/Minsk' });
const timestampLabel = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Minsk' });
const months = Array.from(new Set<string>((demoLedger as Operation[]).map(({ timestamp }) => timestamp.slice(0, 7))));
const barShare = (share: number) => ({ '--wallet-bar-share': `${share * 100}%` }) as CSSProperties;
const operationInfo = (operation: Operation) => operationTypes[operation.type];

export function Wallet({ active, balanceHidden, setBalanceHidden, onOrder }: Props) {
  const [period, setPeriod] = useState('all');
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [selected, setSelected] = useState<Operation>();
  const [feedback, setFeedback] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const currentId = useRef<string>(undefined);
  const visible: Operation[] = filterLedger(demoLedger, { period, type, query });
  const days = Array.from(groupLedgerByDay(visible) as Map<string, Operation[]>);
  const { income, outgoing } = summarizeLedger(demoLedger, period);
  const maxAmount = Math.max(income, outgoing, 1);
  const amountLabel = balanceHidden ? 'Сумма скрыта' : undefined;
  const amount = (value: number, formatter = money) => balanceHidden ? '•••• ₽' : formatter.format(value);

  function reset() {
    setType('all');
    setQuery('');
    setPeriod('all');
    search.current?.focus();
  }

  function dismiss() {
    currentId.current = undefined;
    trigger.current?.focus();
    trigger.current = null;
    setSelected(undefined);
  }

  function goToOrder(event: MouseEvent<HTMLAnchorElement>) {
    if (!selected?.orderId || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    onOrder(selected.orderId);
    trigger.current = null;
    dismiss();
  }

  async function copy() {
    if (!selected) return;
    let message = 'Номер операции скопирован.';
    try {
      await navigator.clipboard.writeText(selected.id);
    } catch {
      message = `Не удалось скопировать. Номер операции — ${selected.id}.`;
    }
    if (currentId.current === selected.id) setFeedback(message);
  }

  function exportCsv() {
    const csv = new Blob([ledgerCsv(visible)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(csv);
    const link = document.createElement('a');
    link.href = url;
    link.download = `marketplace-${period}-operations.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function operationRow(operation: Operation) {
    const { label, icon } = operationInfo(operation);
    return (
      <li key={operation.id}>
        <button className="wallet-row" type="button" data-operation={operation.id}
          data-direction={operation.amount > 0 ? 'income' : 'outgoing'} onClick={(event) => {
            trigger.current = event.currentTarget;
            currentId.current = operation.id;
            setSelected(operation);
            setFeedback('');
          }}>
          <span className="wallet-row-icon" aria-hidden="true"><span className={`icon ${icon}`}>{icon === 'icon-plus' ? '+' : ''}</span></span>
          <span className="wallet-row-copy"><strong>{operation.title}</strong><small>{label} · {operation.counterparty}</small></span>
          <span className="wallet-row-amount" aria-label={amountLabel}>{amount(operation.amount, moneySigned)}</span>
          <span className="wallet-row-arrow" aria-hidden="true">›</span>
        </button>
      </li>
    );
  }

  return (
    <main id="wallet-view" className="content" hidden={!active}>
      <header className="page-heading">
        <h1>Баланс</h1>
        <a className="button button-quiet" href="#purchases">Мои покупки <span aria-hidden="true">→</span></a>
      </header>

      <div className="wallet-top">
        <section className="panel wallet-card" aria-labelledby="wallet-card-title">
          <div className="wallet-card-header">
            <span className="wallet-card-brand"><span className="sidebar-mark" aria-hidden="true"><span className="icon icon-wallet"></span></span>Marketplace</span>
            <button id="wallet-privacy" onClick={() => setBalanceHidden(!balanceHidden)} className="button button-small button-quiet" type="button">{balanceHidden ? "Показать суммы" : "Скрыть суммы"}</button>
          </div>
          <div className="wallet-available">
            <h2 id="wallet-card-title">Доступно на балансе</h2>
            <p id="wallet-balance" aria-label={amountLabel}>{amount(demoWalletBalance)}</p>
          </div>
          <p className="wallet-card-note">Демонстрационный кошелёк</p>
        </section>

        <section className="panel wallet-summary" aria-labelledby="wallet-summary-title">
          <div className="wallet-summary-heading">
            <h2 id="wallet-summary-title">Движение средств</h2>
            <label className="wallet-period">
              <span className="sr-only">Период выписки</span>
              <select id="wallet-period" value={period} onChange={(event) => setPeriod(event.currentTarget.value)}>
                      <option value="all">Всё время</option>
                      {months.map((month) => <option key={month} value={month}>{monthLabel.format(new Date(month + "-01T12:00:00+03:00"))}</option>)}
                    </select>
            </label>
          </div>
          <dl className="wallet-totals">
            <div className="wallet-total">
              <dt>Поступления</dt>
              <dd id="wallet-incoming" className="wallet-income" aria-label={amountLabel}>{amount(income, moneySigned)}</dd>
              <dd id="wallet-incoming-bar" hidden={balanceHidden} style={barShare(income / maxAmount)} className="wallet-bar wallet-bar-income" aria-hidden="true"><span></span></dd>
            </div>
            <div className="wallet-total">
              <dt>Списания</dt>
              <dd id="wallet-outgoing" aria-label={amountLabel}>{amount(-outgoing, moneySigned)}</dd>
              <dd id="wallet-outgoing-bar" hidden={balanceHidden} style={barShare(outgoing / maxAmount)} className="wallet-bar" aria-hidden="true"><span></span></dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="panel wallet-history" aria-labelledby="wallet-history-title">
        <div className="wallet-toolbar">
          <div className="wallet-history-top">
            <div className="wallet-history-heading">
              <h2 id="wallet-history-title">История операций</h2>
              <p id="wallet-count" role="status">Показано {visible.length}</p>
            </div>
            <button id="wallet-export" disabled={!visible.length} onClick={exportCsv} type="button" className="button button-small button-quiet">Скачать CSV <span aria-hidden="true">↓</span></button>
          </div>
          <label className="wallet-search">
            <span className="sr-only">Поиск по названию, продавцу или номеру</span>
            <span className="search-icon" aria-hidden="true"></span>
            <input id="wallet-search" ref={search} value={query} onChange={(event) => setQuery(event.currentTarget.value)} type="search" placeholder="Название, продавец или номер" />
          </label>
          <div id="wallet-filters" className="wallet-filters" role="group" aria-label="Тип операции">
            <button type="button" data-wallet-filter="all" aria-pressed={type === "all"} onClick={() => setType("all")}>Все</button>
            <button type="button" data-wallet-filter="purchase" aria-pressed={type === "purchase"} onClick={() => setType("purchase")}>Покупки</button>
            <button type="button" data-wallet-filter="income" aria-pressed={type === "income"} onClick={() => setType("income")}>Поступления</button>
            <button type="button" data-wallet-filter="withdrawal" aria-pressed={type === "withdrawal"} onClick={() => setType("withdrawal")}>Выводы</button>
          </div>
        </div>
        <div id="wallet-operations">{days.map(([day, entries]) => (
              <section className="wallet-day" key={day}>
                <h3>{dayLabel.format(new Date(day + "T12:00:00+03:00"))}</h3>
                <ul role="list">{entries.map(operationRow)}</ul>
              </section>
            ))}</div>
        <div id="wallet-empty" className="wallet-empty" hidden={visible.length > 0}>
          <h3>Операции не найдены</h3>
          <p>Измените запрос, тип операции или период.</p>
          <button id="wallet-reset" onClick={reset} className="button button-quiet" type="button">Сбросить фильтры</button>
        </div>
      </section>


      <AccountDialog active={Boolean(selected)} onDismiss={dismiss} initialFocus=".close-button" id="wallet-dialog" className="profile-dialog wallet-dialog" aria-labelledby="wallet-dialog-title">
        <div className="wallet-dialog-body">
          <header className="dialog-heading">
            <h2 id="wallet-dialog-title">Детали операции</h2>
            <form method="dialog">
              <button className="button button-quiet close-button" aria-label="Закрыть детали операции" autoFocus>×</button>
            </form>
          </header>
          <div className="wallet-dialog-operation">
            <p id="wallet-dialog-amount" className={selected && selected.amount > 0 ? "wallet-income" : undefined} aria-label={amountLabel}>{selected && amount(selected.amount, moneySigned)}</p>
            <p id="wallet-dialog-description">{selected && `${selected.title} · ${selected.counterparty}`}</p>
          </div>
          <dl className="wallet-facts">
            <div><dt>Тип операции</dt><dd id="wallet-dialog-type">{selected && operationInfo(selected).label}</dd></div>
            <div><dt>Дата и время</dt><dd id="wallet-dialog-date">{selected && timestampLabel.format(new Date(selected.timestamp))}</dd></div>
            <div><dt>Номер операции</dt><dd id="wallet-dialog-id">{selected?.id}</dd></div>
            <div id="wallet-dialog-order-row" hidden={!selected?.orderId}><dt>Номер заказа</dt><dd id="wallet-dialog-order">{selected?.orderId}</dd></div>
            <div><dt>Баланс после операции</dt><dd id="wallet-dialog-balance" aria-label={amountLabel}>{selected && amount(selected.balance)}</dd></div>
          </dl>
          <div className="wallet-dialog-actions">
            <button id="wallet-copy" onClick={copy} className="button button-quiet" type="button">Скопировать номер</button>
            <a id="wallet-order-link" hidden={!selected?.orderId} onClick={goToOrder} className="button button-quiet" href="#purchases">Найти заказ в покупках <span aria-hidden="true">→</span></a>
          </div>
          <p id="wallet-feedback" className="feedback" role="status">{feedback}</p>
        </div>
      </AccountDialog>
    </main>
  );
}
