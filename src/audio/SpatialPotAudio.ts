import { createPanNode } from './audioUtils';
import {
  HIGH_ROPE_LENGTH,
  LOW_ROPE_LENGTH,
  type GameState,
  type PotEntity,
  type PulleyPhase,
} from '../engine/types';

/**
 * Spatialized Web Audio pot cue generator using `StereoPannerNode`.
 *
 * Pans rhythmic wooden rope-creak cues Left/Right relative to
 * `(pot.x - stick.stanceX)`, shifts pitch upward when the pulley yanks a pot
 * into the High Safe Zone, and differentiates the Round 3 True Pot (deep
 * resonant clay/rope creak) from the Hollow Decoy Pot (lighter tinny clink).
 */
export class SpatialPotAudio {
  private creakTimers = new Map<string, number>();
  private lastPhases = new Map<string, PulleyPhase>();

  /** Clears per-pot timers on round transitions. */
  public reset(): void {
    this.creakTimers.clear();
    this.lastPhases.clear();
  }

  /** Steps spatialized rope-creak cues for every unshattered pot during `PLAYING`. */
  public update(
    ctx: AudioContext,
    dest: AudioNode,
    state: GameState,
    dt: number
  ): void {
    for (const pot of state.pots) {
      if (pot.shattered) continue;

      const prevPhase = this.lastPhases.get(pot.id);
      this.lastPhases.set(pot.id, pot.pulleyPhase);

      // Normalized height: 0 = LOW (hittable), 1 = HIGH (safe zone).
      const heightRatio = Math.max(
        0,
        Math.min(
          1,
          (LOW_ROPE_LENGTH - pot.ropeLength) / (LOW_ROPE_LENGTH - HIGH_ROPE_LENGTH)
        )
      );
      const pan = Math.max(
        -0.95,
        Math.min(0.95, (pot.x - state.stick.stanceX) / 420)
      );

      // Immediate alert creak when the unseen puller yanks up or drops down.
      if (prevPhase && prevPhase !== pot.pulleyPhase) {
        if (pot.pulleyPhase === 'YANKING_UP') {
          this.playPulleySlide(ctx, dest, pan, true, pot.isDecoy);
        } else if (pot.pulleyPhase === 'DROPPING') {
          this.playPulleySlide(ctx, dest, pan, false, pot.isDecoy);
        }
      }

      const nextTimer = (this.creakTimers.get(pot.id) ?? (pot.isDecoy ? 0.28 : 0.14)) - dt;
      if (nextTimer <= 0) {
        if (pot.isDecoy) {
          this.playDecoyTinClink(ctx, dest, pan, heightRatio);
          this.creakTimers.set(pot.id, 0.56);
        } else {
          this.playTrueRopeCreak(ctx, dest, pan, heightRatio, pot.y >= state.strikeZoneMinY);
          // Slightly tighter rhythmic pulse when pot sits low and hittable.
          this.creakTimers.set(pot.id, pot.y >= state.strikeZoneMinY ? 0.42 : 0.58);
        }
      } else {
        this.creakTimers.set(pot.id, nextTimer);
      }
    }
  }

  /** Deep resonant wooden rope + clay pot creak for the True Pot. */
  private playTrueRopeCreak(
    ctx: AudioContext,
    dest: AudioNode,
    pan: number,
    heightRatio: number,
    isLow: boolean
  ): void {
    const now = ctx.currentTime;
    const pitchMult = 1 + heightRatio * 0.68;

    const panner = createPanNode(ctx, pan);

    // Resonant hemp/wood groan.
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(132 * pitchMult, now);
    osc.frequency.exponentialRampToValueAtTime(168 * pitchMult, now + 0.05);
    osc.frequency.exponentialRampToValueAtTime(122 * pitchMult, now + 0.12);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 6.5;
    filter.frequency.setValueAtTime(290 * pitchMult, now);

    const gain = ctx.createGain();
    const peak = isLow ? 0.19 : 0.11;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(filter).connect(gain).connect(panner).connect(dest);
    osc.start(now);
    osc.stop(now + 0.16);

    // Subtle deep clay belly thrum when low in the Strike Zone.
    if (isLow) {
      const clay = ctx.createOscillator();
      const cg = ctx.createGain();
      clay.type = 'sine';
      clay.frequency.setValueAtTime(176, now);
      clay.frequency.exponentialRampToValueAtTime(142, now + 0.09);
      cg.gain.setValueAtTime(0.001, now);
      cg.gain.linearRampToValueAtTime(0.09, now + 0.01);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      clay.connect(cg).connect(panner).connect(dest);
      clay.start(now);
      clay.stop(now + 0.12);
    }
  }

  /** Lighter, tinny hollow clink distinguishing the Round 3 Decoy Pot. */
  private playDecoyTinClink(
    ctx: AudioContext,
    dest: AudioNode,
    pan: number,
    heightRatio: number
  ): void {
    const now = ctx.currentTime;
    const pitchMult = 1 + heightRatio * 0.55;

    const panner = createPanNode(ctx, pan);

    const freqs = [620 * pitchMult, 975 * pitchMult];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 0.08);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.085 : 0.045, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      osc.connect(g).connect(panner).connect(dest);
      osc.start(now);
      osc.stop(now + 0.11);
    });
  }

  /** Pronounced upward yank or downward drop pulley creak. */
  private playPulleySlide(
    ctx: AudioContext,
    dest: AudioNode,
    pan: number,
    goingUp: boolean,
    isDecoy: boolean
  ): void {
    const now = ctx.currentTime;
    const panner = createPanNode(ctx, pan);

    const osc = ctx.createOscillator();
    osc.type = isDecoy ? 'triangle' : 'sawtooth';
    const startF = goingUp ? (isDecoy ? 340 : 160) : (isDecoy ? 560 : 320);
    const endF = goingUp ? (isDecoy ? 640 : 365) : (isDecoy ? 290 : 145);
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(endF, now + 0.24);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 4.2;
    filter.frequency.setValueAtTime(startF * 1.9, now);
    filter.frequency.exponentialRampToValueAtTime(endF * 1.9, now + 0.24);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isDecoy ? 0.08 : 0.14, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);

    osc.connect(filter).connect(gain).connect(panner).connect(dest);
    osc.start(now);
    osc.stop(now + 0.29);
  }
}

export type { PotEntity };
