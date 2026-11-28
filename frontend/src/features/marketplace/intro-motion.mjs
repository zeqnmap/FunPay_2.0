export function letterOffset(progress, index, letterCount) {
  const delay = (index / Math.max(1, letterCount - 1)) * 0.32;
  const phase = Math.max(0, Math.min(1, (progress - delay) / 0.68));
  const eased = phase * phase * (3 - 2 * phase);
  return 112 * (1 - eased);
}

export function catalogReveal(progress) {
  const revealStart = 0.69;
  const phase = Math.max(0, Math.min(1, (progress - revealStart) / (1 - revealStart)));
  return phase * phase * (3 - 2 * phase);
}
