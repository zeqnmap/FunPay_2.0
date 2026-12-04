import { connectGameCarousel } from './game-carousel.mjs';
import { connectScrollToolbar } from './scroll-toolbar.mjs';
import { connectHeaderPopovers } from '../../shared/scripts/header-popovers.mjs';

const homeLink = document.querySelector('.marketplace-home');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function redirectLegacyMessages() {
  if (window.location.hash === '#messages') window.location.replace('/messages/');
}

window.addEventListener('hashchange', redirectLegacyMessages);
redirectLegacyMessages();

homeLink.addEventListener('click', (event) => {
  if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

  event.preventDefault();
  if (window.location.hash) window.history.pushState(null, '', homeLink.href);
  window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
});

connectHeaderPopovers();
connectGameCarousel(document.querySelector('.game-carousel'));
connectScrollToolbar(document.querySelector('.catalog-toolbar'), document.querySelector('.topbar'));
