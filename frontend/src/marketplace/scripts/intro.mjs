import { catalogPreview, foldProgress, introDuration, letterOffset, openingProgress } from './intro-motion.mjs';

const marketplace = document.querySelector('.marketplace');
const topbar = document.querySelector('.topbar');
const header = topbar.querySelector('.topbar-inner');
const title = header.querySelector('.intro-title');
const titleText = title.textContent.trim();
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const headerControls = topbar.querySelectorAll('.header-tabs, .header-actions');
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

let frame = null;
let geometry;
let startedAt = null;

function measure() {
  const viewportHeight = window.innerHeight;
  const previewHeight = Math.min(144, Math.max(66, viewportHeight * 0.14));
  const catalogTop = catalog.offsetTop + marketplace.getBoundingClientRect().top + window.scrollY;
  const headerWidth = header.clientWidth - 2 * title.offsetLeft;
  const expandedScale = Math.max(1, Math.min(
    headerWidth * 0.94 / title.offsetWidth,
    viewportHeight * 0.27 / (title.offsetHeight * 1.27),
    6.2,
  ));
  const expandedY = Math.min(68, viewportHeight * 0.08);
  const expandedHeight = title.offsetHeight * expandedScale * 1.27;

  geometry = {
    expandedScale,
    expandedX: Math.max(0, (headerWidth - title.offsetWidth * expandedScale) / 2),
    expandedY,
    previewOffset: viewportHeight - previewHeight - catalogTop,
    titleClearance: Math.max(0, expandedY + expandedHeight + title.offsetTop - topbar.offsetHeight + 16),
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

  topbar.style.setProperty('--header-reveal', fold);
}

function finishIntro() {
  window.removeEventListener('resize', measure);
  motion.removeEventListener('change', updateMotion);
  if (frame !== null) cancelAnimationFrame(frame);
  frame = null;

  marketplace.classList.remove('has-intro');
  topbar.classList.remove('header-intro');
  topbar.style.removeProperty('--header-reveal');
  for (const control of headerControls) control.inert = false;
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
    finishIntro();
  } else {
    frame = requestAnimationFrame(animate);
  }
}

function updateMotion() {
  if (!motion.matches) finishIntro();
}

if (motion.matches && window.scrollY === 0 && !window.location.hash) {
  marketplace.classList.add('has-intro');
  topbar.classList.add('header-intro');
  for (const control of headerControls) control.inert = true;
  title.setAttribute('aria-label', titleText);
  title.replaceChildren(letters);
  measure();
  draw(0);
  window.addEventListener('resize', measure);
  motion.addEventListener('change', updateMotion);
  frame = requestAnimationFrame(animate);
}
