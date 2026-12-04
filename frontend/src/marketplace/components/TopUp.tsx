import { useRef, useState } from 'react';
import { formatOfferPrice } from '../scripts/catalog.mjs';

const services = [
  { name: 'Steam', mark: 'S', recipient: 'Логин Steam' },
  { name: 'App Store', mark: 'AS', recipient: 'Получатель подарочного кода' },
  { name: 'PlayStation', mark: 'PS', recipient: 'Имя аккаунта PSN' },
  { name: 'Xbox', mark: 'X', recipient: 'Тег игрока Xbox' },
  { name: 'Nintendo', mark: 'N', recipient: 'Получатель подарочного кода' },
  { name: 'Roblox', mark: 'R', recipient: 'Имя пользователя Roblox' },
  { name: 'Telegram', mark: 'TG', recipient: 'Имя пользователя Telegram' },
  { name: 'Battle.net', mark: 'B', recipient: 'Тег Battle.net' },
];

export function TopUp() {
  const [service, setService] = useState(services[0]);
  const [region, setRegion] = useState('Россия');
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  const [notice, setNotice] = useState('');
  const receiver = useRef<HTMLInputElement>(null);

  function chooseService(next: typeof service) {
    if (next === service) return;
    setService(next);
    setRecipient('');
    receiver.current?.setCustomValidity('');
    setNotice('');
  }

  return <section className="top-up" aria-labelledby="top-up-title">
    <div className="top-up-heading"><h2 id="top-up-title">Пополнение</h2><span>Демо</span></div>
    <div className="top-up-services" role="group" aria-label="Сервисы пополнения">
      {services.map((item) => <button key={item.name} type="button" aria-pressed={item === service} onClick={() => chooseService(item)}>
        <span className="top-up-mark" aria-hidden="true">{item.mark}</span>{item.name}
      </button>)}
    </div>
    <form className="top-up-form" onSubmit={(event) => {
      event.preventDefault();
      if (!recipient.trim()) {
        receiver.current?.setCustomValidity('Укажите получателя.');
        receiver.current?.reportValidity();
        return;
      }
      setNotice(`Демо-заявка на ${formatOfferPrice(Number(amount))} для ${service.name} (${region}). Оплата появится после подключения платежей.`);
    }}>
      <label className="top-up-field">Регион
        <select id="top-up-region" value={region} onChange={(event) => { setRegion(event.target.value); setNotice(''); }}>
          {['Россия', 'Беларусь', 'Казахстан'].map((country) => <option key={country}>{country}</option>)}
        </select>
      </label>
      <div className="top-up-amount">
        <label className="top-up-field" htmlFor="top-up-amount">Сумма, ₽</label>
        <input id="top-up-amount" type="number" min="1" step="1" inputMode="numeric" placeholder="0" required
          value={amount} onChange={(event) => { setAmount(event.target.value); setNotice(''); }} />
        <div className="top-up-presets" role="group" aria-label="Готовые суммы">
          {[200, 500, 1000].map((value) => <button key={value} type="button" data-amount={value} aria-pressed={amount === String(value)}
            onClick={() => { setAmount(String(value)); setNotice(''); }}>{formatOfferPrice(value)}</button>)}
        </div>
      </div>
      <label className="top-up-field" htmlFor="top-up-recipient">
        <span id="top-up-recipient-label">{service.recipient}</span>
        <input id="top-up-recipient" ref={receiver} type="text" maxLength={80} required value={recipient} onChange={(event) => {
          event.currentTarget.setCustomValidity(''); setRecipient(event.target.value); setNotice('');
        }} />
      </label>
      <button className="top-up-submit" type="submit">Пополнить</button>
    </form>
    <p className="top-up-feedback" role="status">{notice}</p>
  </section>;
}
