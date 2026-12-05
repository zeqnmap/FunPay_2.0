import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { SiteHeader } from '../shared/components/SiteHeader';
import { GameCarousel, GameDrawer } from './components/GameCatalog';
import { OfferDetails, OfferRow } from './components/Offers';
import { TopUp } from './components/TopUp';
import { useMarketplaceIntro } from './components/useMarketplaceIntro';
import { filterOffers } from './scripts/catalog.mjs';
import { offers } from './scripts/demo-data.mjs';
import { games } from '../shared/scripts/games.mjs';
import { connectScrollToolbar } from './scripts/scroll-toolbar.mjs';

export function Marketplace() {
  const { intro, title, header, market, catalog, space } = useMarketplaceIntro();
  const toolbar = useRef<HTMLDivElement>(null);
  const drawerToggle = useRef<HTMLButtonElement>(null);
  const drawerClose = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const pendingDrawerFocus = useRef(false);
  const [expanded, setExpanded] = useState(false);
  const [activeGame, setActiveGame] = useState(games[0].id);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const visible = filterOffers(offers, { game: activeGame, query });
  const selected = visible.find(({ id }) => id === selectedId);

  useLayoutEffect(() => {
    if (header.current && toolbar.current) return connectScrollToolbar(toolbar.current, header.current);
  }, [header]);

  useLayoutEffect(() => {
    if (pendingDrawerFocus.current) {
      (expanded ? drawerClose.current : drawerToggle.current)?.focus({ preventScroll: true });
      pendingDrawerFocus.current = false;
    }
  }, [expanded]);

  useEffect(() => {
    const visitHash = () => {
      if (window.location.hash === '#messages') window.location.replace('/messages/');
    };
    visitHash();
    window.addEventListener('hashchange', visitHash);
    return () => window.removeEventListener('hashchange', visitHash);
  }, []);

  useLayoutEffect(() => {
    if (window.location.hash === '#market-catalog') catalog.current?.scrollIntoView();
  }, [catalog]);

  useLayoutEffect(() => {
    if (selected && matchMedia('(max-width: 900px)').matches) panel.current?.scrollIntoView({ block: 'start' });
  }, [selected]);

  function changeDrawer(next: boolean) {
    pendingDrawerFocus.current = true;
    setExpanded(next);
  }

  function goHome(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (window.location.hash) window.history.pushState(null, '', event.currentTarget.href);
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  const selection = {
    activeGame,
    selectGame(game: string) {
      setActiveGame(game);
      if (game && selected?.game !== game) setSelectedId(null);
    },
  };

  return <>
    <SiteHeader page="marketplace" headerRef={header} intro={intro} title={title} onHome={goHome}
      help="Откройте каталог игр слева от поиска или воспользуйтесь поиском по предложениям." />
    <main ref={market} className={intro ? 'shell marketplace has-intro' : 'shell marketplace'}>
      <div ref={space} className="intro-space" aria-hidden="true"><div className="scroll-cue"><span /></div></div>
      <div ref={catalog} id="market-catalog" className={['market', expanded && 'catalog-expanded', selected && 'offer-expanded'].filter(Boolean).join(' ')}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && expanded) { event.preventDefault(); changeDrawer(false); }
        }}>
        <div className="market-browse">
          <GameDrawer {...selection} expanded={expanded} close={() => changeDrawer(false)} closeRef={drawerClose} />
          <section className="catalog" aria-labelledby="offers-heading">
            <div className="catalog-toolbar" ref={toolbar}>
              <button ref={drawerToggle} className="catalog-toggle" type="button" aria-expanded={expanded} aria-controls="games-panel"
                onClick={() => changeDrawer(!expanded)}>
                <span className="catalog-menu-icon" aria-hidden="true" /><span className="catalog-toggle-label">КАТАЛОГ</span>
              </button>
              <div className="offer-search-field">
                <span className="search-icon" aria-hidden="true" />
                <input className="offer-search" id="offer-search" type="search" aria-label="Поиск" placeholder="ПОИСК"
                  value={query} onChange={(event) => {
                    const value = event.target.value;
                    setQuery(value);
                    if (selected && !filterOffers([selected], { game: activeGame, query: value }).length) setSelectedId(null);
                  }} />
              </div>
            </div>
            <GameCarousel {...selection} />
            <TopUp />
            <div className="results-heading"><h2 id="offers-heading">ПРЕДЛОЖЕНИЯ</h2><span id="offer-count" role="status">{visible.length}</span></div>
            <ul id="offers" className="offers">
              {visible.map((offer) => <OfferRow key={offer.id} offer={offer} selected={offer.id === selectedId}
                onSelect={() => setSelectedId(offer.id === selectedId ? null : offer.id)} />)}
            </ul>
            {visible.length === 0 && <p id="no-offers" className="muted">Предложения не найдены.</p>}
          </section>
        </div>
        <div className="details-slot">
          <section ref={panel} className="details" id="offer-panel" aria-labelledby={selected ? 'offer-title offer-context' : undefined} inert={!selected}>
            <div id="offer-details" className="offer-detail-card">{selected && <OfferDetails key={selected.id} offer={selected} />}</div>
          </section>
        </div>
      </div>
    </main>
  </>;
}
