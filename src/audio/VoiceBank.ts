import type {
  CalloutIntent,
  CrowdAnchorSide,
  FactionId,
} from '../engine/types';
import { createPanNode } from './audioUtils';

const FACTION_PREFIX: Record<FactionId, string> = {
  backbench_cousins: 'cousins',
  akka_squad: 'akka',
  colony_elders: 'elders',
  street_boys: 'street',
};

const INTENT_SUFFIX: Record<CalloutIntent, string> = {
  LEFT: 'left',
  RIGHT: 'right',
  STRIKE: 'strike',
  WAIT_HIGH: 'wait',
};

const ZONE_PAN: Record<CrowdAnchorSide, number> = {
  'bottom-left': -0.72,
  'bottom-right': 0.72,
  'top-left': -0.28,
  'top-right': 0.28,
};

const CROWD_ROAR_URL = '/assets/sfx/crowd-celebration.mp3';

type ReactionCategory = 'win' | 'miss' | 'fail' | 'decoy' | 'splash';

const REACTION_COUNTS: Record<ReactionCategory, number> = {
  win: 6,
  miss: 5,
  fail: 3,
  decoy: 2,
  splash: 2,
};

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/** Non-repeating Fisher-Yates shuffle bag guaranteeing back-to-back variety. */
class ShuffleBag<T> {
  private readonly items: readonly T[];
  private bag: T[] = [];
  private lastItem: T | null = null;

  constructor(items: readonly T[]) {
    this.items = items;
  }

  /** Draws the next item without repeating the previous pick if possible. */
  public draw(): T {
    if (this.bag.length === 0) {
      this.refill();
    }
    const item = this.bag.pop()!;
    this.lastItem = item;
    return item;
  }

  private refill(): void {
    const copy = shuffle(this.items);
    if (
      copy.length > 1 &&
      this.lastItem !== null &&
      copy[copy.length - 1] === this.lastItem
    ) {
      const tmp = copy[0];
      copy[0] = copy[copy.length - 1];
      copy[copy.length - 1] = tmp;
    }
    this.bag = copy;
  }
}

interface ActiveVoice {
  source: AudioBufferSourceNode;
  gain: GainNode;
  factionId?: FactionId;
  isTunedOut: boolean;
}

interface CourtyardBus {
  ctx: AudioContext;
  input: GainNode;
  dryGain: GainNode;
  wetGain: GainNode;
  convolver: ConvolverNode;
}

/**
 * Computes an urgent street-shout `playbackRate` hashed deterministically per
 * speaker into `[1.09, 1.18]` plus small per-shout jitter (`±0.03`), clamped
 * cleanly to `[1.07, 1.20]`.
 */
function speakerPlaybackRate(speakerName: string): number {
  let hash = 2166136261;
  for (let i = 0; i < speakerName.length; i += 1) {
    hash ^= speakerName.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const normalized = ((hash >>> 0) % 1000) / 1000;
  const base = 1.09 + normalized * 0.09;
  const jitter = rand(-0.03, 0.03);
  return clamp(base + jitter, 1.07, 1.2);
}

/**
 * Generates a gentle warm soft-clipping `WaveShaperNode` transfer curve
 * (~12–15% drive) so loud voices gain outdoor vocal projection/grit without
 * harsh digital distortion.
 */
function makeSoftClipCurve(drive = 0.14): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  const k = 1 + drive * 4;
  const norm = Math.tanh(k);
  for (let i = 0; i < samples; i += 1) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.tanh(x * k) / norm;
  }
  return curve;
}

/**
 * Builds a procedural 110ms stereo outdoor courtyard slapback impulse response
 * with fast exponential decay and 3 distinct early wall reflections.
 */
function createCourtyardImpulse(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * 0.11));
  const buffer = ctx.createBuffer(2, length, sampleRate);

  const reflections: Array<[number, number, number]> = [
    [0.018, 0.023, 0.62],
    [0.046, 0.052, 0.36],
    [0.079, 0.086, 0.2],
  ];

  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  for (let i = 0; i < length; i += 1) {
    const t = i / sampleRate;
    const decay = Math.exp(-t * 28);
    left[i] = (Math.random() * 2 - 1) * decay * 0.22;
    right[i] = (Math.random() * 2 - 1) * decay * 0.22;
  }

  for (const [lSec, rSec, amp] of reflections) {
    const li = Math.min(length - 1, Math.floor(lSec * sampleRate));
    const ri = Math.min(length - 1, Math.floor(rSec * sampleRate));
    left[li] += amp;
    right[ri] += amp * 0.94;
  }

  return buffer;
}

/**
 * Studio-grade Web Audio cache & spatialized playback engine for the 12-actor,
 * 66-clip South Indian festival crowd voice cast plus optional live crowd roar
 * (`/assets/sfx/crowd-celebration.mp3`):
 * - Urgent directional shouts (`1.07–1.20x` rate) with subtle outdoor grit
 *   (`WaveShaperNode` soft-clipping + `2.2kHz +3dB` projection EQ).
 * - Randomized close/distant crowd depth variation + up to 2 concurrent active
 *   directional voices for natural street bustle.
 * - Live Tune-Out muffling (`480Hz` low-pass @ `0.15` gain).
 * - Strictly one-shot (`source.loop = false`) randomized Celebration Director
 *   mixing live crowd roar micro-variation with non-repeating `win_*` combos.
 */
export class VoiceBank {
  private readonly buffers = new Map<string, AudioBuffer>();
  private crowdRoarBuffer: AudioBuffer | null = null;
  private readonly directionSources = new Set<ActiveVoice>();
  private readonly reactionSources = new Set<ActiveVoice>();
  private readonly directionBags = new Map<string, ShuffleBag<number>>();
  private readonly reactionBags = new Map<ReactionCategory, ShuffleBag<number>>();

  private courtyardBus: CourtyardBus | null = null;
  private preloadStarted = false;
  private preloadContext: AudioContext | null = null;

  constructor() {
    for (const prefix of Object.values(FACTION_PREFIX)) {
      for (const suffix of Object.values(INTENT_SUFFIX)) {
        this.directionBags.set(`${prefix}_${suffix}`, new ShuffleBag([1, 2, 3]));
      }
    }
    (Object.keys(REACTION_COUNTS) as ReactionCategory[]).forEach((cat) => {
      const count = REACTION_COUNTS[cat];
      this.reactionBags.set(
        cat,
        new ShuffleBag(Array.from({ length: count }, (_, i) => i + 1))
      );
    });
  }

  /**
   * Smart two-tier non-blocking preload:
   * Tier 1 (concurrency 6): all 16 `_1` directions + `win_1..3` + `miss_1..2`
   *   + optional live `/assets/sfx/crowd-celebration.mp3`.
   * Tier 2 (concurrency 4): all `_2`/`_3` directions + remaining reactions.
   */
  public preload(ctx: AudioContext): void {
    if (this.preloadStarted && this.preloadContext === ctx) return;
    this.preloadStarted = true;
    this.preloadContext = ctx;

    const tier1: Array<{ key: string; url: string }> = [];
    const tier2: Array<{ key: string; url: string }> = [];

    for (const prefix of Object.values(FACTION_PREFIX)) {
      for (const suffix of Object.values(INTENT_SUFFIX)) {
        const base = `${prefix}_${suffix}`;
        tier1.push({ key: `${base}_1`, url: `/assets/voices/${base}_1.mp3` });
        tier2.push({ key: `${base}_2`, url: `/assets/voices/${base}_2.mp3` });
        tier2.push({ key: `${base}_3`, url: `/assets/voices/${base}_3.mp3` });
      }
    }

    for (let i = 1; i <= REACTION_COUNTS.win; i += 1) {
      const item = {
        key: `reactions/win_${i}`,
        url: `/assets/voices/reactions/win_${i}.mp3`,
      };
      (i <= 3 ? tier1 : tier2).push(item);
    }
    for (let i = 1; i <= REACTION_COUNTS.miss; i += 1) {
      const item = {
        key: `reactions/miss_${i}`,
        url: `/assets/voices/reactions/miss_${i}.mp3`,
      };
      (i <= 2 ? tier1 : tier2).push(item);
    }
    for (const cat of ['fail', 'decoy', 'splash'] as const) {
      for (let i = 1; i <= REACTION_COUNTS[cat]; i += 1) {
        tier2.push({
          key: `reactions/${cat}_${i}`,
          url: `/assets/voices/reactions/${cat}_${i}.mp3`,
        });
      }
    }

    void this.loadCrowdRoar(ctx);
    void this.loadBatch(ctx, tier1, 6).then(() => {
      if (ctx.state === 'closed') return;
      void this.loadBatch(ctx, tier2, 4);
    });
  }

  /**
   * Plays an urgent, non-repeating directional shout routed through the outdoor
   * courtyard grit & slapback bus (or `480Hz` low-pass muffled at `0.15` gain
   * if tuned out). Allows up to 2 concurrent active loud directional voices.
   */
  public playCallout(
    ctx: AudioContext,
    dest: AudioNode,
    factionId: FactionId,
    direction: CalloutIntent,
    bubbleZone: CrowdAnchorSide,
    speakerName: string,
    isTunedOut: boolean
  ): boolean {
    const base = `${FACTION_PREFIX[factionId]}_${INTENT_SUFFIX[direction]}`;
    const variant = this.pickDecodedDirectionVariant(base);
    if (variant === null) return false;

    const buffer = this.buffers.get(`${base}_${variant}`);
    if (!buffer) return false;

    const bus = this.ensureCourtyardBus(ctx, dest);
    const now = ctx.currentTime;

    // Always stop a prior overlapping shout from the same faction.
    for (const voice of [...this.directionSources]) {
      if (voice.factionId === factionId) {
        this.fadeOutAndStop(this.directionSources, voice, now, 0.045);
      }
    }

    // Natural micro-overlap: allow up to 2 concurrent active loud voices.
    if (!isTunedOut) {
      const loudVoices = [...this.directionSources].filter((v) => !v.isTunedOut);
      if (loudVoices.length >= 2) {
        this.fadeOutAndStop(this.directionSources, loudVoices[0], now, 0.06);
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = false;
    source.playbackRate.value = speakerPlaybackRate(speakerName);

    const panner = createPanNode(ctx, ZONE_PAN[bubbleZone] ?? 0);
    const gain = ctx.createGain();

    if (isTunedOut) {
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.018);

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 480;
      lowpass.Q.value = 0.7;
      source.connect(lowpass).connect(gain).connect(panner).connect(bus.input);
    } else {
      // Crowd depth variation: close vs further back in the courtyard.
      const isDistant = Math.random() >= 0.5;
      const targetGain = isDistant ? 0.72 : 0.95;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(targetGain, now + 0.018);

      const depthShelf = ctx.createBiquadFilter();
      depthShelf.type = 'highshelf';
      if (isDistant) {
        depthShelf.frequency.value = 3800;
        depthShelf.gain.value = -4.5;
      } else {
        depthShelf.frequency.value = 3200;
        depthShelf.gain.value = 1.2;
      }

      source.connect(depthShelf).connect(gain).connect(panner).connect(bus.input);

      // Extra subtle courtyard slapback send for distant crowd shouts.
      if (isDistant) {
        const extraReverb = ctx.createGain();
        extraReverb.gain.value = 0.18;
        panner.connect(extraReverb).connect(bus.convolver);
      }
    }

    const record: ActiveVoice = { source, gain, factionId, isTunedOut };
    this.directionSources.add(record);
    source.onended = () => {
      this.directionSources.delete(record);
    };

    try {
      source.start(now);
      return true;
    } catch {
      this.directionSources.delete(record);
      return false;
    }
  }

  /**
   * Plays the optional real live crowd roar (`/assets/sfx/crowd-celebration.mp3`)
   * ~180ms after impact (leaving `t+0..160ms` unobstructed for the clay shatter)
   * with a smooth `70ms` fade-in to `0.38` gain, randomized start offset
   * (`0.00–0.15s`), pitch (`0.95–1.05`), and subtle stereo lean (`-0.18..+0.18`).
   * Strictly one-shot (`loop = false`).
   */
  public playCrowdRoar(ctx: AudioContext, dest: AudioNode): boolean {
    const buffer = this.crowdRoarBuffer;
    if (!buffer) return false;

    const now = ctx.currentTime;
    const startTime = now + 0.18;
    const maxOffset = Math.max(0, buffer.duration - 0.5);
    const startOffset = Math.min(rand(0.0, 0.15), maxOffset);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = false;
    source.playbackRate.value = rand(0.95, 1.05);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(0.38, startTime + 0.07);

    const panner = createPanNode(ctx, rand(-0.18, 0.18));
    source.connect(gain).connect(panner).connect(dest);

    const record: ActiveVoice = { source, gain, isTunedOut: false };
    this.reactionSources.add(record);
    source.onended = () => {
      this.reactionSources.delete(record);
    };

    try {
      source.start(startTime, startOffset);
      return true;
    } catch {
      this.reactionSources.delete(record);
      return false;
    }
  }

  /**
   * Choreographed Celebration Director: draws 2 to 3 distinct `win_*` clips
   * from the persistent cross-round shuffle bag:
   * - Lead cheer (`t+170..210ms`): near-center (`-0.18..+0.18`), `0.86` gain.
   * - Secondary 1 (`t+450..560ms`): panned L/R (`0.62–0.74`), `0.56` gain (`~0.65×`).
   * - Secondary 2 (`t+720..850ms`, 55% chance): opposite side, `0.50` gain (`~0.58×`).
   * Strictly one-shot (`loop = false`).
   */
  public playCelebrationEruption(ctx: AudioContext, dest: AudioNode): void {
    this.stopDirections(ctx, 0.06);

    const count = Math.random() < 0.45 ? 2 : 3;
    const firstSide = Math.random() < 0.5 ? -1 : 1;
    const used = new Set<number>();
    const now = ctx.currentTime;

    const slots: Array<{ delay: number; pan: number; gain: number; rate: number }> = [
      {
        delay: rand(0.17, 0.21),
        pan: rand(-0.18, 0.18),
        gain: 0.86,
        rate: rand(1.03, 1.1),
      },
      {
        delay: rand(0.45, 0.56),
        pan: clamp(firstSide * rand(0.62, 0.74), -0.8, 0.8),
        gain: 0.56,
        rate: rand(1.04, 1.12),
      },
      {
        delay: rand(0.72, 0.85),
        pan: clamp(-firstSide * rand(0.62, 0.74), -0.8, 0.8),
        gain: 0.5,
        rate: rand(1.04, 1.12),
      },
    ];

    for (let i = 0; i < count; i += 1) {
      const idx = this.pickDecodedReaction('win', used);
      if (idx === null) continue;
      used.add(idx);

      const slot = slots[i];
      this.scheduleReaction(
        ctx,
        dest,
        `reactions/win_${idx}`,
        now + slot.delay,
        slot.pan,
        slot.gain,
        slot.rate
      );
    }
  }

  /** Plays 1 non-repeating whiff/miss tease ~120ms after a missed swing. */
  public playMissTease(ctx: AudioContext, dest: AudioNode): void {
    const idx = this.pickDecodedReaction('miss');
    if (idx === null) return;
    const pan = Math.random() < 0.5 ? -0.62 : 0.62;
    this.scheduleReaction(
      ctx,
      dest,
      `reactions/miss_${idx}`,
      ctx.currentTime + 0.12,
      pan,
      0.86,
      rand(1.03, 1.1)
    );
  }

  /** Stops directional shouts and plays 1 non-repeating round-fail tease. */
  public playFailTease(ctx: AudioContext, dest: AudioNode): void {
    this.stopDirections(ctx);
    const idx = this.pickDecodedReaction('fail');
    if (idx === null) return;
    const pan = Math.random() < 0.5 ? -0.25 : 0.25;
    this.scheduleReaction(
      ctx,
      dest,
      `reactions/fail_${idx}`,
      ctx.currentTime + 0.14,
      pan,
      0.9,
      rand(1.0, 1.06)
    );
  }

  /** Plays 1 non-repeating laugh clip when smashing Round 3's Hollow Decoy. */
  public playDecoyLaugh(ctx: AudioContext, dest: AudioNode): void {
    const idx = this.pickDecodedReaction('decoy');
    if (idx === null) return;
    const pan = Math.random() < 0.5 ? -0.58 : 0.58;
    this.scheduleReaction(
      ctx,
      dest,
      `reactions/decoy_${idx}`,
      ctx.currentTime + 0.08,
      pan,
      0.92,
      rand(1.04, 1.12)
    );
  }

  /** Plays 1 non-repeating splash laugh right after `"CHHAPP!"`. */
  public playSplashLaugh(ctx: AudioContext, dest: AudioNode): void {
    const idx = this.pickDecodedReaction('splash');
    if (idx === null) return;
    const pan = Math.random() < 0.5 ? -0.65 : 0.65;
    this.scheduleReaction(
      ctx,
      dest,
      `reactions/splash_${idx}`,
      ctx.currentTime + 0.14,
      pan,
      0.88,
      rand(1.04, 1.12)
    );
  }

  /** Returns true if an active (non-tuned-out) directional voice is playing. */
  public isLoudVoiceActive(): boolean {
    for (const voice of this.directionSources) {
      if (!voice.isTunedOut) return true;
    }
    return false;
  }

  /** Immediately fades out any active directional shout from a muted faction. */
  public stopFaction(ctx: AudioContext, factionId: FactionId): void {
    const now = ctx.currentTime;
    for (const voice of [...this.directionSources]) {
      if (voice.factionId === factionId) {
        this.fadeOutAndStop(this.directionSources, voice, now, 0.06);
      }
    }
  }

  /** Stops ONLY directional callouts, letting celebrations ring out cleanly. */
  public stopDirections(ctx: AudioContext | null, fadeSeconds = 0.05): void {
    if (!ctx) {
      this.directionSources.clear();
      return;
    }
    const now = ctx.currentTime;
    for (const voice of [...this.directionSources]) {
      this.fadeOutAndStop(this.directionSources, voice, now, fadeSeconds);
    }
  }

  /** Cleanly fades out and stops ALL directional and reaction voice playback. */
  public stopAll(ctx: AudioContext | null, fadeSeconds = 0.05): void {
    this.stopDirections(ctx, fadeSeconds);
    if (!ctx) {
      this.reactionSources.clear();
      return;
    }
    const now = ctx.currentTime;
    for (const voice of [...this.reactionSources]) {
      this.fadeOutAndStop(this.reactionSources, voice, now, fadeSeconds);
    }
  }

  private scheduleReaction(
    ctx: AudioContext,
    dest: AudioNode,
    key: string,
    startTime: number,
    pan: number,
    targetGain: number,
    playbackRate = 1.0
  ): void {
    const buffer = this.buffers.get(key);
    if (!buffer) return;

    const bus = this.ensureCourtyardBus(ctx, dest);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = false;
    source.playbackRate.value = playbackRate;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(targetGain, startTime + 0.02);

    const panner = createPanNode(ctx, pan);
    source.connect(gain).connect(panner).connect(bus.input);

    const record: ActiveVoice = { source, gain, isTunedOut: false };
    this.reactionSources.add(record);
    source.onended = () => {
      this.reactionSources.delete(record);
    };

    try {
      source.start(startTime);
    } catch {
      this.reactionSources.delete(record);
    }
  }

  private pickDecodedDirectionVariant(base: string): number | null {
    const bag = this.directionBags.get(base);
    if (bag) {
      const drawn = bag.draw();
      if (this.buffers.has(`${base}_${drawn}`)) return drawn;
    }
    for (const fallback of [1, 2, 3]) {
      if (this.buffers.has(`${base}_${fallback}`)) return fallback;
    }
    return null;
  }

  private pickDecodedReaction(
    category: ReactionCategory,
    exclude?: Set<number>
  ): number | null {
    const bag = this.reactionBags.get(category);
    const count = REACTION_COUNTS[category];

    if (bag) {
      for (let attempt = 0; attempt < count; attempt += 1) {
        const candidate = bag.draw();
        if (exclude?.has(candidate)) continue;
        if (this.buffers.has(`reactions/${category}_${candidate}`)) {
          return candidate;
        }
      }
    }

    for (let i = 1; i <= count; i += 1) {
      if (exclude?.has(i)) continue;
      if (this.buffers.has(`reactions/${category}_${i}`)) return i;
    }
    return null;
  }

  /**
   * Builds the outdoor courtyard grit & slapback bus once per `AudioContext`:
   * `HPF(150Hz) -> SoftClip(~14% drive, 2x oversample) -> PeakingEQ(2200Hz, +3dB)
   *  -> Dry(0.86) + WetConvolver(0.16)`.
   */
  private ensureCourtyardBus(ctx: AudioContext, dest: AudioNode): CourtyardBus {
    if (this.courtyardBus && this.courtyardBus.ctx === ctx) {
      return this.courtyardBus;
    }

    const input = ctx.createGain();
    input.gain.value = 1;

    const hpf = ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.value = 150;
    hpf.Q.value = 0.7;

    const grit = ctx.createWaveShaper();
    grit.curve = makeSoftClipCurve(0.14);
    grit.oversample = '2x';

    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 2200;
    presence.gain.value = 3.0;
    presence.Q.value = 1.1;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.86;

    const convolver = ctx.createConvolver();
    convolver.buffer = createCourtyardImpulse(ctx);

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.16;

    input.connect(hpf).connect(grit).connect(presence);
    presence.connect(dryGain).connect(dest);
    presence.connect(convolver).connect(wetGain).connect(dest);

    this.courtyardBus = { ctx, input, dryGain, wetGain, convolver };
    return this.courtyardBus;
  }

  private fadeOutAndStop(
    set: Set<ActiveVoice>,
    voice: ActiveVoice,
    now: number,
    fadeSeconds: number
  ): void {
    set.delete(voice);
    try {
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setTargetAtTime(0.0001, now, fadeSeconds * 0.35);
      voice.source.stop(now + fadeSeconds + 0.02);
    } catch {
      // Source may have already finished naturally.
    }
  }

  private async loadBatch(
    ctx: AudioContext,
    items: Array<{ key: string; url: string }>,
    concurrency: number
  ): Promise<void> {
    let cursor = 0;
    const worker = async () => {
      while (cursor < items.length) {
        if (ctx.state === 'closed') return;
        const item = items[cursor];
        cursor += 1;
        await this.loadClip(ctx, item.key, item.url);
      }
    };
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
  }

  private async loadCrowdRoar(ctx: AudioContext): Promise<void> {
    try {
      const response = await fetch(CROWD_ROAR_URL);
      if (!response.ok) return;
      const arrayBuffer = await response.arrayBuffer();
      if (ctx.state === 'closed') return;
      const decoded = await ctx.decodeAudioData(arrayBuffer);
      this.crowdRoarBuffer = decoded;
    } catch {
      // Procedural stereo cheer swell acts as automatic fallback.
    }
  }

  private async loadClip(
    ctx: AudioContext,
    key: string,
    url: string
  ): Promise<void> {
    try {
      const response = await fetch(url);
      if (!response.ok) return;
      const arrayBuffer = await response.arrayBuffer();
      if (ctx.state === 'closed') return;
      const decoded = await ctx.decodeAudioData(arrayBuffer);
      this.buffers.set(key, decoded);
    } catch {
      // Keep silent — procedural shout chirp acts as automatic fallback.
    }
  }
}
