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

const panel = document.querySelector('.top-up');
const serviceList = panel.querySelector('.top-up-services');
const form = panel.querySelector('.top-up-form');
const region = panel.querySelector('#top-up-region');
const amount = panel.querySelector('#top-up-amount');
const recipient = panel.querySelector('#top-up-recipient');
const recipientLabel = panel.querySelector('#top-up-recipient-label');
const feedback = panel.querySelector('.top-up-feedback');
const presets = [...panel.querySelectorAll('.top-up-presets button')];
const currency = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', maximumFractionDigits: 0,
});

let selected = services[0];

function updateAmount() {
  for (const preset of presets) {
    preset.setAttribute('aria-pressed', String(preset.dataset.amount === amount.value));
  }
  feedback.textContent = '';
}

const serviceButtons = services.map((service) => {
  const button = document.createElement('button');
  const mark = document.createElement('span');
  mark.className = 'top-up-mark';
  mark.textContent = service.mark;
  mark.setAttribute('aria-hidden', 'true');
  button.type = 'button';
  button.setAttribute('aria-pressed', String(service === selected));
  button.append(mark, service.name);

  button.addEventListener('click', () => {
    if (service === selected) return;
    selected = service;
    recipient.value = '';
    recipient.setCustomValidity('');
    recipientLabel.textContent = service.recipient;
    feedback.textContent = '';
    for (const item of serviceButtons) {
      item.setAttribute('aria-pressed', String(item === button));
    }
  });
  return button;
});

serviceList.append(...serviceButtons);

for (const preset of presets) {
  preset.addEventListener('click', () => {
    amount.value = preset.dataset.amount;
    updateAmount();
  });
}

amount.addEventListener('input', updateAmount);
recipient.addEventListener('input', () => recipient.setCustomValidity(''));
form.addEventListener('input', () => { feedback.textContent = ''; });
form.addEventListener('change', () => { feedback.textContent = ''; });

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!recipient.value.trim()) {
    recipient.setCustomValidity('Укажите получателя.');
    recipient.reportValidity();
    return;
  }
  feedback.textContent = `Демо-заявка на ${currency.format(amount.valueAsNumber)} для ${selected.name} (${region.value}). Оплата появится после подключения платежей.`;
});
