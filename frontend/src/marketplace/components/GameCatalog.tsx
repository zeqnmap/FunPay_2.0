import { useLayoutEffect, useRef, useState } from 'react';
import type { Ref } from 'react';
import { gameCovers, games } from '../../shared/scripts/games.mjs';
import { connectGameCarousel } from '../scripts/game-carousel.mjs';

const allGames = [{ id: '', title: 'Все игры', mark: '＋' }, ...games];
const carouselGames = [...games, ...games, ...games];

type Selection = { activeGame: string; selectGame: (id: string) => void };

export function GameDrawer({ activeGame, selectGame, expanded, close, closeRef }: Selection & {
  expanded: boolean; close: () => void; closeRef: Ref<HTMLButtonElement>;
}) {
  const [query, setQuery] = useState('');
  const search = query.trim().toLocaleLowerCase('ru');
  const results = allGames.filter(({ title }) => title.toLocaleLowerCase('ru').includes(search));
  return <div className="catalog-drawer">
    <aside id="games-panel" className="games" aria-labelledby="games-heading" inert={!expanded}>
      <button ref={closeRef} className="catalog-close" type="button" aria-label="Закрыть каталог игр" onClick={close}>
        <span className="catalog-chevron" aria-hidden="true" />
      </button>
      <h2 id="games-heading">Предложение</h2>
      <input id="game-search" type="search" aria-label="Найти предложение" placeholder="Найти предложение"
        value={query} onChange={(event) => setQuery(event.target.value)} />
      <div id="game-list" className="game-list">
        {results.length === 0 ? 'Игра не найдена.' : results.map(({ id, title, mark }) =>
          <button key={id} type="button" data-game={id} aria-pressed={id === activeGame} onClick={() => selectGame(id)}>
            <span className="game-mark" aria-hidden="true">{mark}</span><span className="game-name">{title}</span>
          </button>)}
      </div>
    </aside>
  </div>;
}

export function GameCarousel({ activeGame, selectGame }: Selection) {
  const root = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  const [range, setRange] = useState({ first: games.length, count: games.length });
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  useLayoutEffect(() => {
    if (!root.current) return;
    const disconnect = connectGameCarousel(root.current, setRange);
    return () => { disconnect(); animation.current?.cancel(); };
  }, []);

  return <div ref={root} className="game-carousel">
    <button className="carousel-arrow carousel-prev" type="button" aria-label="Предыдущая игра" aria-controls="game-cards" />
    <div className="game-cards" id="game-cards" role="group" aria-label="Выбор игры">
      {carouselGames.map(({ id, title }, index) => {
        const visible = index >= range.first && index < range.first + range.count;
        return <button key={`${Math.floor(index / games.length)}-${id}`} className="game-card" type="button" data-game={id}
          tabIndex={visible ? 0 : -1} aria-hidden={!visible && focusedIndex !== index}
          onFocus={() => setFocusedIndex(index)} onBlur={() => setFocusedIndex(null)}
          aria-pressed={id === activeGame} onClick={(event) => {
            const next = id === activeGame ? '' : id;
            selectGame(next);
            if (!next || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            animation.current?.cancel();
            animation.current = event.currentTarget.animate([
              { transform: 'translateY(0)', easing: 'ease-in-out' },
              { transform: 'translateY(-20%)', offset: .46, easing: 'ease-in-out' },
              { transform: 'translateY(0)' },
            ], { duration: 620 });
          }}>
          <img className="game-card-cover" alt="" decoding="async" src={gameCovers.get(id)} />
          <span className="game-card-name">{title}</span>
        </button>;
      })}
    </div>
    <button className="carousel-arrow carousel-next" type="button" aria-label="Следующая игра" aria-controls="game-cards" />
  </div>;
}
