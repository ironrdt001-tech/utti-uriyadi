import type { EagleVisionState } from '../engine/types';

/**
 * Shared Eagle Vision brightness envelope (0..1).
 * Quick 60ms rise, holds peak brightness for the first 70% of the 0.65s window,
 * then fades smoothly over the final ~0.2s.
 */
export function eagleVisionEnvelope(ev: EagleVisionState): number {
  if (!ev.isActive) return 0;
  const elapsed = ev.activeDuration - ev.activeTimer;
  const rise = 0.06;
  const holdEnd = ev.activeDuration * 0.7;
  if (elapsed < rise) return Math.max(0, elapsed / rise);
  if (elapsed <= holdEnd) return 1;
  return Math.max(0, (ev.activeDuration - elapsed) / (ev.activeDuration - holdEnd));
}
