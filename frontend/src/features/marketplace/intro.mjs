import { catalogPreview, letterOffset } from './intro-motion.mjs';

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

let frame = null;
let distance = 1;
let previewOffset = 0;
let shownProgress = 0;
let previousFrame = null;
let reachedEnd = false;
let locked = false;

function measure() {
  distance = topbar.offsetHeight + space.offsetHeight;
  const viewportHeight = window.innerHeight;
  const previewHeight = Math.min(108, Math.max(72, viewportHeight * 0.12));
  previewOffset = viewportHeight - previewHeight - distance - heading.offsetHeight;

  letters.style.removeProperty('font-size');
  const available = heading.clientWidth;
  const required = letters.getBoundingClientRect().width;
  if (required > available) {
    const fontSize = Number.parseFloat(getComputedStyle(title).fontSize);
    letters.style.fontSize = `${fontSize * (available - 2) / required}px`;
  }

  scheduleDraw();
}

function scrollProgress() {
  return Math.min(1, Math.max(0, window.scrollY / distance));
}

function draw(progress) {
  space.style.setProperty('--intro-progress', progress);
  const scrollOffset = Math.min(distance, Math.max(0, window.scrollY));
  const preview = catalogPreview(progress, previewOffset + scrollOffset);
  catalog.style.setProperty('--catalog-offset', `${preview.offset}px`);
  catalog.style.setProperty('--catalog-opacity', String(preview.opacity));
  catalog.inert = progress < 0.25;
  glyphs.forEach((glyph, index) => {
    const offset = letterOffset(progress, index, glyphs.length);
    glyph.style.transform = `translateY(-${offset}%)`;
  });
}

function animate(timestamp) {
  frame = null;
  const currentProgress = scrollProgress();
  reachedEnd ||= currentProgress === 1;
  const target = reachedEnd ? 1 : currentProgress;
  const elapsed = previousFrame === null ? 16 : timestamp - previousFrame;
  const difference = target - shownProgress;
  const atTarget = Math.abs(difference) < 0.001;
  shownProgress = atTarget ? target : shownProgress + difference * (1 - Math.exp(-elapsed / 54));
  draw(shownProgress);

  previousFrame = atTarget ? null : timestamp;
  if (shownProgress === 1) {
    lockIntro();
  } else if (!atTarget) {
    scheduleDraw();
  }
}

function scheduleDraw() {
  if (frame === null) frame = requestAnimationFrame(animate);
}

function drawImmediately() {
  if (frame !== null) cancelAnimationFrame(frame);
  frame = null;
  previousFrame = null;
  shownProgress = scrollProgress();
  draw(shownProgress);
  if (shownProgress === 1) lockIntro();
}

function stopTracking() {
  window.removeEventListener('scroll', scheduleDraw);
  window.removeEventListener('resize', measure);
  window.removeEventListener('pageshow', scheduleDraw);
  if (frame !== null) cancelAnimationFrame(frame);
  frame = null;
}

function lockIntro() {
  locked = true;
  stopTracking();
  const overflowScroll = Math.max(0, window.scrollY - distance);
  const before = title.getBoundingClientRect();

  marketplace.classList.remove('has-intro');
  catalog.inert = false;
  marketplace.classList.add('intro-locked');
  title.removeAttribute('aria-label');
  title.textContent = titleText;
  window.scrollTo({ top: topbar.offsetHeight + overflowScroll, behavior: 'instant' });

  const after = title.getBoundingClientRect();
  const deltaX = before.left - after.left;
  const deltaY = before.top - after.top;
  const scaleX = before.width / after.width;
  const scaleY = before.height / after.height;
  title.animate(
    [
      { transform: `translate(${deltaX}px, ${deltaY}px) scale(${scaleX}, ${scaleY})` },
      { transform: 'translate(0, 0) scale(1)' },
    ],
    { duration: 540, easing: 'cubic-bezier(.36, 0, .24, 1)' },
  );
}

function updateMotion() {
  if (locked) return;

  if (motion.matches) {
    marketplace.classList.add('has-intro');
    title.setAttribute('aria-label', titleText);
    title.replaceChildren(letters);
    measure();
    drawImmediately();
    if (locked) return;
    window.addEventListener('scroll', scheduleDraw, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('pageshow', scheduleDraw);
    return;
  }

  stopTracking();
  reachedEnd = false;
  marketplace.classList.remove('has-intro');
  catalog.inert = false;
  title.removeAttribute('aria-label');
  title.textContent = titleText;
}

motion.addEventListener('change', updateMotion);
updateMotion();
