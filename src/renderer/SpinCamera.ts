import type { GameState } from '../engine/types';

/**
 * Horizontal camera pan (world px) simulating the disorienting 3x courtyard
 * spin during `SPIN_INTRO`. Applied to the whole sunlit scene (background,
 * pulleys, ropes, pots) so everything stays welded together.
 */
export function getSpinPanX(state: GameState): number {
  if (state.phase !== 'SPIN_INTRO') return 0;
  const progress = 1 - state.spinIntroTimer / state.spinIntroDuration;
  const damp = Math.pow(1 - progress, 1.55);
  return Math.sin(progress * Math.PI * 6) * 195 * damp;
}
