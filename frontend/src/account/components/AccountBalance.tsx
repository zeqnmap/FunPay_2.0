import { useState } from 'react';

type Props = {
  value: string;
  hiddenAmounts: boolean;
  onToggleAmounts: () => void;
};

export function AccountBalance({ value, hiddenAmounts, onToggleAmounts }: Props) {
  const [feedback, setFeedback] = useState('');

  return (
    <section className="panel wallet-card" aria-labelledby="wallet-card-title">
      <div className="wallet-card-header">
        <span className="wallet-card-brand"><span className="sidebar-mark" aria-hidden="true"><span className="icon icon-wallet" /></span>Marketplace</span>
        <button id="wallet-privacy" onClick={onToggleAmounts} className="button button-small button-quiet" type="button">
          {hiddenAmounts ? 'Показать суммы' : 'Скрыть суммы'}
        </button>
      </div>
      <div className="wallet-available">
        <h2 id="wallet-card-title">Доступно на балансе</h2>
        <p id="wallet-balance" aria-label={hiddenAmounts ? 'Сумма скрыта' : undefined}>{value}</p>
      </div>
      <div className="wallet-card-actions">
        <button id="withdraw" className="button button-primary" type="button"
          onClick={() => setFeedback('Заявка на выплату будет доступна после подключения платежного контура.')}>Вывести</button>
        <button id="add-funds" className="button button-quiet" type="button"
          onClick={() => setFeedback('Пополнение доступно после подключения тестового платежного контура.')}>Пополнить</button>
      </div>
      <p className="wallet-card-note">Демонстрационный кошелёк</p>
      <p id="wallet-action-feedback" className="feedback" role="status">{feedback}</p>
    </section>
  );
}
