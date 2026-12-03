import { connectGameCarousel } from './game-carousel.mjs';
import { connectScrollToolbar } from './scroll-toolbar.mjs';

const catalog = document.querySelector('#market-catalog');
const messages = document.querySelector('#messages');
const purchasesNav = document.querySelector('#nav-purchases');
const messagesNav = document.querySelector('#nav-messages');
const homeLink = document.querySelector('.marketplace-home');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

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

homeLink.addEventListener('click', (event) => {
  if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

  event.preventDefault();
  if (window.location.hash) {
    window.history.pushState(null, '', homeLink.href);
    showCurrentView();
  }
  window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
});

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
