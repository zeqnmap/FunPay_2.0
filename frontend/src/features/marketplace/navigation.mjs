import { connectGameCarousel, connectScrollToolbar } from './market-controls.mjs';

const tabList = document.querySelector('.header-tabs');
const tabs = [...tabList.querySelectorAll('[role="tab"]')];

function selectTab(selected) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  }
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', (event) => {
    const destinations = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    const next = destinations[event.key];
    if (typeof next !== 'number') return;

    event.preventDefault();
    selectTab(tabs[next]);
    tabs[next].focus();
  });
}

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
