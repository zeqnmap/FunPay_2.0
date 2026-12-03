import { gameCovers, games } from './demo-data.mjs';

const allGames = [{ id: '', title: 'Все игры', mark: '＋' }, ...games];

export function connectGameSelection(market, onChange) {
  const gameSearch = document.querySelector('#game-search');
  const gameList = document.querySelector('#game-list');
  const gameCards = document.querySelector('#game-cards');
  const catalogToggle = market.querySelector('.catalog-toggle');
  const gamesPanel = market.querySelector('#games-panel');
  const catalogClose = gamesPanel.querySelector('.catalog-close');
  let activeGame = games[0].id;
  let gameCardJump;

  function setCatalogExpanded(expanded) {
    catalogToggle.setAttribute('aria-expanded', String(expanded));
    gamesPanel.inert = !expanded;
    market.classList.toggle('catalog-expanded', expanded);

    const nextControl = expanded ? catalogClose : catalogToggle;
    nextControl.focus({ preventScroll: true });
  }

  catalogToggle.addEventListener('click', () => setCatalogExpanded(gamesPanel.inert));
  catalogClose.addEventListener('click', () => setCatalogExpanded(false));

  market.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || gamesPanel.inert) return;

    event.preventDefault();
    setCatalogExpanded(false);
  });

  function selectGame(id) {
    activeGame = id;
    for (const button of gameList.children) {
      button.setAttribute('aria-pressed', String(button.dataset.game === activeGame));
    }
    for (const card of gameCards.children) {
      card.setAttribute('aria-pressed', String(card.dataset.game === activeGame));
    }
    onChange();
  }

  function renderGameCards() {
    gameCards.replaceChildren(...[...games, ...games, ...games].map(({ id, title }) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'game-card';
      card.dataset.game = id;
      card.setAttribute('aria-pressed', String(id === activeGame));

      const cover = document.createElement('img');
      cover.className = 'game-card-cover';
      cover.alt = '';
      cover.decoding = 'async';
      cover.src = gameCovers.get(id);

      const label = document.createElement('span');
      label.className = 'game-card-name';
      label.textContent = title;
      card.append(cover, label);
      card.addEventListener('click', () => {
        const nextGame = id === activeGame ? '' : id;
        selectGame(nextGame);
        if (!nextGame || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        gameCardJump?.cancel();
        gameCardJump = card.animate([
          { transform: 'translateY(0)', easing: 'ease-in-out' },
          { transform: 'translateY(-20%)', offset: .46, easing: 'ease-in-out' },
          { transform: 'translateY(0)' },
        ], { duration: 620 });
      });
      return card;
    }));
  }

  function renderGames() {
    const query = gameSearch.value.trim().toLocaleLowerCase('ru');
    const visible = allGames.filter(({ title }) => title.toLocaleLowerCase('ru').includes(query));
    gameList.replaceChildren(...visible.map(({ id, title, mark }) => {
      const button = document.createElement('button');
      const tile = document.createElement('span');
      tile.className = 'game-mark';
      tile.textContent = mark;
      tile.setAttribute('aria-hidden', 'true');
      button.type = 'button';
      button.dataset.game = id;
      button.setAttribute('aria-pressed', String(id === activeGame));
      const label = document.createElement('span');
      label.className = 'game-name';
      label.textContent = title;
      button.append(tile, label);
      button.addEventListener('click', () => selectGame(id));
      return button;
    }));
    if (!visible.length) gameList.textContent = 'Игра не найдена.';
  }

  gameSearch.addEventListener('input', renderGames);
  renderGames();
  renderGameCards();

  return {
    get activeGame() { return activeGame; },
  };
}
