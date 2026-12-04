import { useLayoutEffect, useRef, useState } from 'react';
import { catalogPreview, foldProgress, introDuration, letterOffset, openingProgress } from '../scripts/intro-motion.mjs';

const brand = 'Marketplace';
const glyphs = Array.from(brand);

export function useMarketplaceIntro() {
  const [intro, setIntro] = useState(() => !window.location.hash && window.scrollY === 0
    && matchMedia('(prefers-reduced-motion: no-preference)').matches);
  const header = useRef<HTMLElement>(null);
  const market = useRef<HTMLElement>(null);
  const catalog = useRef<HTMLDivElement>(null);
  const space = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!intro || !header.current || !market.current || !catalog.current || !space.current) return;
    const topbar = header.current;
    const marketplace = market.current;
    const panel = catalog.current;
    const spacer = space.current;
    const inner = topbar.querySelector<HTMLElement>('.topbar-inner')!;
    const title = inner.querySelector<HTMLElement>('.intro-title')!;
    const letters = Array.from(title.querySelectorAll<HTMLElement>('.intro-letter'));
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    let frame = 0;
    let started: number | undefined;

    function measure() {
      const height = window.innerHeight;
      const previewHeight = Math.min(144, Math.max(66, height * .14));
      const catalogTop = panel.offsetTop + marketplace.getBoundingClientRect().top + window.scrollY;
      const width = inner.clientWidth - 2 * title.offsetLeft;
      const scale = Math.max(1, Math.min(width * .94 / title.offsetWidth, height * .27 / (title.offsetHeight * 1.27), 6.2));
      const y = Math.min(68, height * .08);
      return {
        scale, x: Math.max(0, (width - title.offsetWidth * scale) / 2), y,
        offset: height - previewHeight - catalogTop,
        clearance: Math.max(0, y + title.offsetHeight * scale * 1.27 + title.offsetTop - topbar.offsetHeight + 16),
      };
    }

    let geometry = measure();
    const resize = () => { geometry = measure(); };
    const stop = () => setIntro(false);
    function draw(elapsed: number) {
      const opening = openingProgress(elapsed);
      const fold = foldProgress(elapsed);
      const expanded = 1 - fold;
      title.style.transform = `translate(${geometry.x * expanded}px, ${geometry.y * expanded}px) scale(${1 + (geometry.scale - 1) * expanded}, ${1 + (geometry.scale * 1.27 - 1) * expanded})`;
      letters.forEach((letter, index) => {
        letter.style.transform = `translateY(-${letterOffset(opening, index, letters.length)}%)`;
      });
      const preview = catalogPreview(opening, geometry.offset);
      spacer.style.setProperty('--intro-progress', String(opening));
      panel.style.setProperty('--catalog-offset', `${(preview.offset + geometry.clearance * opening) * expanded}px`);
      panel.style.setProperty('--catalog-opacity', String(preview.opacity));
      panel.inert = opening < .25;
      topbar.style.setProperty('--header-reveal', String(fold));
    }

    function animate(timestamp: number) {
      started ??= timestamp;
      const elapsed = timestamp - started;
      draw(elapsed);
      if (elapsed < introDuration) frame = requestAnimationFrame(animate);
      else stop();
    }

    draw(0);
    frame = requestAnimationFrame(animate);
    window.addEventListener('resize', resize);
    window.addEventListener('hashchange', stop);
    motion.addEventListener('change', stop);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('hashchange', stop);
      motion.removeEventListener('change', stop);
      title.style.removeProperty('transform');
      panel.style.removeProperty('--catalog-offset');
      panel.style.removeProperty('--catalog-opacity');
      spacer.style.removeProperty('--intro-progress');
      topbar.style.removeProperty('--header-reveal');
      panel.inert = false;
    };
  }, [intro]);

  const title = intro
    ? <span className="intro-letters" aria-hidden="true">{glyphs.map((letter, index) => <span className="intro-letter" key={index}>{letter}</span>)}</span>
    : brand;
  return { intro, title, header, market, catalog, space };
}
