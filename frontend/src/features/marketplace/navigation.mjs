import { connectGameCarousel, connectScrollToolbar } from './market-controls.mjs';

const catalog = document.querySelector('#market-catalog');
const messages = document.querySelector('#messages');
const purchasesNav = document.querySelector('#nav-purchases');
const messagesNav = document.querySelector('#nav-messages');

function showCurrentView() {
  const isMessages = window.location.hash === '#messages';
  catalog.hidden = isMessages;
  messages.hidden = !isMessages;
  const [active, inactive] = isMessages ? [messagesNav, purchasesNav] : [purchasesNav, messagesNav];
  active.setAttribute('aria-current', 'page');
  inactive.removeAttribute('aria-current');
  if (isMessages) window.scrollTo({ top: 0, behavior: 'instant' });
}

window.addEventListener('hashchange', showCurrentView);
showCurrentView();

const popovers = [...document.querySelectorAll('.header-popover')];
document.addEventListener('click', (event) => {
  for (const popover of popovers) {
    if (!popover.contains(event.target)) popover.open = false;
  }
});

for (const popover of popovers) {
  popover.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !popover.open) return;
    popover.open = false;
    popover.querySelector('summary').focus();
  });
}
connectGameCarousel(document.querySelector('.game-carousel'));
connectScrollToolbar(document.querySelector('.catalog-toolbar'), document.querySelector('.topbar'));
