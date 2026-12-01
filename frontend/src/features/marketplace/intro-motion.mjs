export const openingDuration = 1150;
export const foldStart = 790;
export const introDuration = foldStart + 1350;

export function letterOffset(progress, index, letterCount) {
  const delay = (index / Math.max(1, letterCount - 1)) * 0.32;
  const phase = Math.max(0, Math.min(1, (progress - delay) / 0.68));
  const eased = phase * phase * (3 - 2 * phase);
  return 112 * (1 - eased);
}

export function catalogPreview(progress, distanceFromPreview) {
  return {
    offset: distanceFromPreview * (1 - progress),
    opacity: 0.46 + 0.54 * progress,
  };
}

export function openingProgress(elapsed) {
  const phase = Math.max(0, Math.min(1, elapsed / openingDuration));
  return phase * phase * (3 - 2 * phase);
}

export function foldProgress(elapsed) {
  const phase = Math.max(0, Math.min(1, (elapsed - foldStart) / (introDuration - foldStart)));
  return phase ** 3 * (phase * (phase * 6 - 15) + 10);
}
