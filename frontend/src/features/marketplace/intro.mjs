import { catalogPreview, foldProgress, introDuration, letterOffset, openingProgress } from './intro-motion.mjs';

const marketplace = document.querySelector('.marketplace');
const title = marketplace.querySelector('.intro-title');
const titleText = title.textContent.trim();
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const topbar = document.querySelector('.topbar');
const heading = marketplace.querySelector('.intro-heading');
const space = marketplace.querySelector('.intro-space');
const catalog = marketplace.querySelector('#market-catalog');

const letters = document.createElement('span');
letters.className = 'intro-letters';
letters.setAttribute('aria-hidden', 'true');

const glyphs = Array.from(titleText, (character) => {
  const glyph = document.createElement('span');
  glyph.className = 'intro-letter';
  glyph.textContent = character;
  return glyph;
});
letters.append(...glyphs);

const introStorageKey = 'marketplace-intro-completed';
let frame = null;
let geometry;
let startedAt = null;

function hasSeenIntro() {
  try {
    return sessionStorage.getItem(introStorageKey) === '1';
  } catch {
    return false;
  }
}

function rememberIntro() {
  try {
    sessionStorage.setItem(introStorageKey, '1');
  } catch {
    // The intro still works when browser storage is disabled.
  }
}

function measure() {
  const viewportHeight = window.innerHeight;
  const previewHeight = Math.min(144, Math.max(66, viewportHeight * 0.14));
  const catalogTop = catalog.offsetTop + marketplace.getBoundingClientRect().top + window.scrollY;
  const expandedScale = Math.max(1, Math.min(
    heading.clientWidth * 0.94 / title.offsetWidth,
    viewportHeight * 0.27 / (title.offsetHeight * 1.27),
    6.2,
  ));
  const expandedY = Math.min(68, viewportHeight * 0.08);
  const expandedHeight = title.offsetHeight * expandedScale * 1.27;

  geometry = {
    expandedScale,
    expandedX: Math.max(0, (heading.clientWidth - title.offsetWidth * expandedScale) / 2),
    expandedY,
    scrollDistance: topbar.offsetHeight,
    previewOffset: viewportHeight - previewHeight - catalogTop,
    titleClearance: Math.max(0, expandedY + expandedHeight - heading.offsetHeight + 16),
  };
}

function draw(elapsed) {
  const opening = openingProgress(elapsed);
  const fold = foldProgress(elapsed);
  const expanded = 1 - fold;
  const x = geometry.expandedX * expanded;
  const y = geometry.expandedY * expanded;
  const scaleX = 1 + (geometry.expandedScale - 1) * expanded;
  const scaleY = 1 + (geometry.expandedScale * 1.27 - 1) * expanded;
  title.style.transform = `translate(${x}px, ${y}px) scale(${scaleX}, ${scaleY})`;

  glyphs.forEach((glyph, index) => {
    const offset = letterOffset(opening, index, glyphs.length);
    glyph.style.transform = `translateY(-${offset}%)`;
  });

  space.style.setProperty('--intro-progress', opening);
  const preview = catalogPreview(opening, geometry.previewOffset);
  const catalogOffset = (preview.offset + geometry.titleClearance * opening) * expanded;
  catalog.style.setProperty('--catalog-offset', `${catalogOffset}px`);
  catalog.style.setProperty('--catalog-opacity', String(preview.opacity));
  catalog.inert = opening < 0.25;

  window.scrollTo({ top: geometry.scrollDistance * fold, behavior: 'instant' });
}

function finishIntro() {
  window.removeEventListener('resize', measure);
  motion.removeEventListener('change', updateMotion);
  if (frame !== null) cancelAnimationFrame(frame);
  frame = null;

  marketplace.classList.remove('has-intro');
  title.style.removeProperty('transform');
  for (const glyph of glyphs) glyph.style.removeProperty('transform');
  catalog.inert = false;
}

function animate(timestamp) {
  frame = null;
  startedAt ??= timestamp;
  const elapsed = timestamp - startedAt;
  draw(elapsed);

  if (elapsed >= introDuration) {
    rememberIntro();
    finishIntro();
  } else {
    frame = requestAnimationFrame(animate);
  }
}

function updateMotion() {
  if (!motion.matches) finishIntro();
}

if (motion.matches && !hasSeenIntro() && window.scrollY === 0) {
  marketplace.classList.add('has-intro');
  title.setAttribute('aria-label', titleText);
  title.replaceChildren(letters);
  measure();
  draw(0);
  window.addEventListener('resize', measure);
  motion.addEventListener('change', updateMotion);
  frame = requestAnimationFrame(animate);
}
