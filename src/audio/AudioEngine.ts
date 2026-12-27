import type {
  CalloutIntent,
  CrowdAnchorSide,
  FactionId,
  GameState,
} from '../engine/types';
import { PercussionSynth } from './PercussionSynth';
import { SpatialPotAudio } from './SpatialPotAudio';
import { VoiceBank } from './VoiceBank';

export interface CrowdShoutPayload {
  factionId: FactionId;
  direction: CalloutIntent;
  anchorSide: CrowdAnchorSide;
  speakerName: string;
  tunedOut: boolean;
}

interface OneShotRecord {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

const SFX_URLS = {
  potShatter: '/assets/sfx/pot-shatter.mp3',
  streetDrumsLoop: '/assets/sfx/street-drums-loop.mp3',
  celebrationDrums: '/assets/sfx/celebration-drums.mp3',
} as const;

const STREET_BED_DEFAULT_GAIN = 0.19;
const STREET_BED_DUCK_GAIN = 0.12;
const STREET_BED_FOCUS_GAIN = 0.08;
const STREET_BED_DEFAULT_FREQ = 3400;
const STREET_BED_FOCUS_FREQ = 420;

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Facade managing the lazy-initialized Web Audio API context, master gain /
 * compressor chain, mute toggle, spatialized pot rope-creak tracking,
 * 12-actor / 66-clip South Indian crowd voice bank, real-world outdoor street
 * drum loop with Assassin's Creed Eagle Vision focus filtering, and layered
 * real clay shatter + street celebration eruptions.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private readonly percussion = new PercussionSynth();
  private readonly spatialPot = new SpatialPotAudio();
  private readonly voiceBank = new VoiceBank();

  // Real-world SFX buffers (with automatic procedural fallbacks if not decoded yet).
  private potShatterBuffer: AudioBuffer | null = null;
  private streetDrumsBuffer: AudioBuffer | null = null;
  private celebrationDrumsBuffer: AudioBuffer | null = null;
  private sfxPreloadStarted = false;

  // Dedicated street-drums bed chain (`source -> lowpass -> gain -> compressor`).
  private streetBedFilter: BiquadFilterNode | null = null;
  private streetBedGain: GainNode | null = null;
  private streetBedSource: AudioBufferSourceNode | null = null;

  // Active one-shot celebration SFX sources so they stop cleanly on Next Round / Title / Mute.
  private readonly celebrationSfxSources = new Set<OneShotRecord>();
  private celebrationTriggered = false;
  private muted = false;

  /**
   * Lazily constructs and resumes `AudioContext` on the first user gesture
   * and kicks off non-blocking decoding of all voice & real festival SFX clips.
   */
  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtor) return;
      this.ctx = new AudioCtor();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.85;
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Dedicated filter + gain bus for the looping real street drums bed.
      this.streetBedFilter = this.ctx.createBiquadFilter();
      this.streetBedFilter.type = 'lowpass';
      this.streetBedFilter.frequency.value = STREET_BED_DEFAULT_FREQ;
      this.streetBedFilter.Q.value = 0.8;

      this.streetBedGain = this.ctx.createGain();
      this.streetBedGain.gain.value = 0.0001;

      this.streetBedFilter.connect(this.streetBedGain);
      this.streetBedGain.connect(this.compressor);
    }

    this.voiceBank.preload(this.ctx);
    this.preloadSfx(this.ctx);

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Ignore resume rejections if not triggered by a gesture yet.
      });
    }
  }

  /** Sets mute state smoothly without audio clicks (mutes voices + SFX + drums). */
  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : 0.85,
        this.ctx.currentTime,
        0.025
      );
    }
    if (muted) {
      this.stopStreetDrums(0.05);
      this.stopCelebrationSfx(0.05);
    }
  }

  /** Returns whether audio output is currently muted. */
  public isMuted(): boolean {
    return this.muted;
  }

  /** Toggles mute state and returns the updated value. */
  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /**
   * Per-frame update driving:
   * - Real looping outdoor street drums (dynamic panic ramp, voice ducking,
   *   and Assassin's Creed Eagle Vision focus drop to `420Hz` / `0.08`).
   * - Gentle outdoor courtyard murmur bed.
   * - Spatialized wooden rope creaks (plus synthetic drum fallback if real MP3
   *   hasn't finished decoding).
   */
  public update(state: GameState, dt: number, paused = false): void {
    if (!this.ctx || !this.compressor || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const streetActive =
      !this.muted &&
      !paused &&
      (state.phase === 'SPIN_INTRO' || state.phase === 'PLAYING');

    if (streetActive && this.streetDrumsBuffer) {
      this.ensureStreetDrumsPlaying();

      const inEagleVision =
        state.phase === 'PLAYING' && state.eagleVision.isActive;
      const loudVoice = this.voiceBank.isLoudVoiceActive();

      // Eagle Vision focus drop: muffle street chaos into tense underwater focus.
      const targetFreq = inEagleVision
        ? STREET_BED_FOCUS_FREQ
        : STREET_BED_DEFAULT_FREQ;
      const targetGain = inEagleVision
        ? STREET_BED_FOCUS_GAIN
        : loudVoice
          ? STREET_BED_DUCK_GAIN
          : STREET_BED_DEFAULT_GAIN;

      this.streetBedFilter?.frequency.setTargetAtTime(
        targetFreq,
        now,
        inEagleVision ? 0.045 : 0.09
      );
      this.streetBedGain?.gain.setTargetAtTime(
        targetGain,
        now,
        inEagleVision ? 0.04 : 0.07
      );

      // Dynamic panic ramp: accelerate `1.00 -> 1.12` as timer drops below 12s.
      let targetRate = 1.0;
      if (state.phase === 'PLAYING' && state.timeRemaining < 12) {
        const panic = Math.max(0, Math.min(1, (12 - state.timeRemaining) / 12));
        targetRate = 1.0 + panic * 0.12;
      }
      this.streetBedSource?.playbackRate.setTargetAtTime(targetRate, now, 0.15);
    } else {
      this.stopStreetDrums(0.12);
    }

    // Subtle background courtyard murmur bed.
    let bedTarget = 0;
    if (!this.muted && !paused) {
      if (state.phase === 'HITSTOP' || state.phase === 'CELEBRATION') {
        bedTarget = 0.08;
      } else if (
        state.phase === 'SPIN_INTRO' ||
        state.phase === 'PLAYING' ||
        state.phase === 'ROUND_FAIL'
      ) {
        bedTarget = 0.05;
      }
    }
    this.percussion.updateCrowdBed(this.ctx, this.compressor, bedTarget);

    if (this.muted || paused || state.phase !== 'PLAYING') return;

    this.spatialPot.update(this.ctx, this.compressor, state, dt);

    // Silence the old synthetic Parai timer loop once the real street drums MP3 is loaded.
    if (!this.streetDrumsBuffer) {
      const drumScale = this.voiceBank.isLoudVoiceActive() ? 0.85 : 1.0;
      this.percussion.updateDrum(
        this.ctx,
        this.compressor,
        dt,
        state.timeRemaining,
        state.roundConfig.durationSeconds,
        drumScale
      );
    }
  }

  /** Resets loop timers, stops any ringing celebration, and plays spin whoosh. */
  public playSpinIntro(): void {
    this.celebrationTriggered = false;
    this.voiceBank.stopAll(this.ctx);
    this.stopCelebrationSfx(0.06);
    this.spatialPot.reset();
    this.percussion.resetDrum();
    this.runWhenRunning((ctx, dest) => this.percussion.playSpinWhoosh(ctx, dest));
  }

  public playStickSwing(): void {
    if (!this.ready()) return;
    this.percussion.playStickWhoosh(this.ctx!, this.compressor!);
  }

  /**
   * Choreographed Clay Shatter + Staggered Street Celebration (single-fire per round):
   * - Immediately cancels/fast-fades street drums (`65ms`) and ALL stale pre-hit
   *   voices/reactions (`60ms`) so nothing bleeds over impact.
   * - `t+0ms`: Crisp `pot-shatter.mp3` (`0.88` gain, `0.95–1.05` rate) + coin jingle tail (`t+110ms`).
   * - `t+160ms`: `celebration-drums.mp3` (`0.36` gain, `loop=false`).
   * - `t+180ms`: `crowd-celebration.mp3` (`0.38` gain, `70ms` fade-in, `loop=false`).
   * - `t+170–850ms`: 1 lead cheer + 1–2 lower-gain stereo-panned secondary shouts.
   */
  public playPotShatter(): void {
    if (this.celebrationTriggered) return;
    this.celebrationTriggered = true;

    this.stopStreetDrums(0.065);
    this.stopCelebrationSfx(0.05);
    this.voiceBank.stopAll(this.ctx, 0.06);
    if (!this.ready()) return;

    const ctx = this.ctx!;
    const dest = this.compressor!;
    const now = ctx.currentTime;

    const hasLiveShatter = this.playOneShotSfx(
      this.potShatterBuffer,
      now,
      0.88,
      rand(0.95, 1.05)
    );
    const hasLiveCelDrums = this.playOneShotSfx(
      this.celebrationDrumsBuffer,
      now + 0.16,
      0.36,
      rand(0.97, 1.03)
    );
    const hasLiveRoar = this.voiceBank.playCrowdRoar(ctx, dest);

    // Coin jingle tail + procedural fallback only for any clip not yet decoded.
    this.percussion.playPotShatter(
      ctx,
      dest,
      hasLiveRoar,
      hasLiveCelDrums,
      hasLiveShatter
    );

    this.voiceBank.playCelebrationEruption(ctx, dest);
  }

  /** Hollow decoy hit SFX + laugh reaction (skips laugh if round just failed). */
  public playDecoyHit(willFail = false): void {
    if (!this.ready()) return;
    this.percussion.playDecoyHit(this.ctx!, this.compressor!);
    if (!willFail) {
      this.voiceBank.playDecoyLaugh(this.ctx!, this.compressor!);
    }
  }

  /** Whiff stinger + playful miss tease (skips tease if round just failed). */
  public playWhiff(willFail = false): void {
    if (!this.ready()) return;
    this.percussion.playWhiff(this.ctx!, this.compressor!);
    if (!willFail) {
      this.voiceBank.playMissTease(this.ctx!, this.compressor!);
    }
  }

  /** Round fail: fades out street drums, stops directions, plays fail tease. */
  public playRoundFail(): void {
    this.celebrationTriggered = false;
    this.stopStreetDrums(0.14);
    this.voiceBank.stopDirections(this.ctx);
    if (!this.ready()) return;
    this.voiceBank.playFailTease(this.ctx!, this.compressor!);
  }

  public playEagleVision(): void {
    if (!this.ready()) return;
    this.percussion.playEagleVision(this.ctx!, this.compressor!);
  }

  /** Turmeric splash `"CHHAPP!"` + crowd splash laugh. */
  public playTurmericSplash(): void {
    if (!this.ready()) return;
    this.percussion.playTurmericSplash(this.ctx!, this.compressor!);
    this.voiceBank.playSplashLaugh(this.ctx!, this.compressor!);
  }

  /** Plays a non-repeating urgent spatialized human voice clip for a crowd callout. */
  public playCrowdShout(payload: CrowdShoutPayload): void {
    if (!this.ready()) return;
    const playedVoice = this.voiceBank.playCallout(
      this.ctx!,
      this.compressor!,
      payload.factionId,
      payload.direction,
      payload.anchorSide,
      payload.speakerName,
      payload.tunedOut
    );
    if (!playedVoice && !payload.tunedOut) {
      const pan =
        payload.anchorSide === 'bottom-left'
          ? -0.78
          : payload.anchorSide === 'bottom-right'
            ? 0.78
            : payload.anchorSide === 'top-left'
              ? -0.35
              : 0.35;
      this.percussion.playCrowdShout(this.ctx!, this.compressor!, pan);
    }
  }

  public playTuneOut(factionId?: FactionId): void {
    if (this.ctx && factionId) {
      this.voiceBank.stopFaction(this.ctx, factionId);
    }
    if (!this.ready()) return;
    this.percussion.playTuneOut(this.ctx!, this.compressor!);
  }

  /** Stops all active voices, celebration SFX, and street drums cleanly. */
  public stopVoices(): void {
    this.celebrationTriggered = false;
    this.voiceBank.stopAll(this.ctx);
    this.stopCelebrationSfx(0.06);
    this.stopStreetDrums(0.08);
  }

  /** Releases audio context and procedural loops cleanly on unmount. */
  public dispose(): void {
    this.celebrationTriggered = false;
    this.stopStreetDrums(0.02);
    this.stopCelebrationSfx(0.02);
    this.voiceBank.stopAll(this.ctx);
    this.percussion.dispose();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
      this.streetBedFilter = null;
      this.streetBedGain = null;
    }
  }

  private ensureStreetDrumsPlaying(): void {
    if (
      !this.ctx ||
      !this.streetDrumsBuffer ||
      !this.streetBedFilter ||
      !this.streetBedGain
    ) {
      return;
    }
    if (this.streetBedSource) return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.streetDrumsBuffer;
    src.loop = true;
    src.playbackRate.value = 1.0;
    src.connect(this.streetBedFilter);
    src.onended = () => {
      if (this.streetBedSource === src) {
        this.streetBedSource = null;
      }
    };

    const now = this.ctx.currentTime;
    this.streetBedGain.gain.cancelScheduledValues(now);
    this.streetBedGain.gain.setValueAtTime(0.001, now);
    this.streetBedGain.gain.setTargetAtTime(STREET_BED_DEFAULT_GAIN, now, 0.08);
    src.start(now);
    this.streetBedSource = src;
  }

  private stopStreetDrums(fadeSeconds: number): void {
    if (!this.ctx || !this.streetBedSource || !this.streetBedGain) return;
    const src = this.streetBedSource;
    this.streetBedSource = null;
    const now = this.ctx.currentTime;
    try {
      this.streetBedGain.gain.cancelScheduledValues(now);
      this.streetBedGain.gain.setTargetAtTime(0.0001, now, Math.max(0.015, fadeSeconds * 0.3));
      src.stop(now + fadeSeconds + 0.04);
    } catch {
      // Source may have already stopped.
    }
  }

  private playOneShotSfx(
    buffer: AudioBuffer | null,
    startTime: number,
    targetGain: number,
    playbackRate: number
  ): boolean {
    if (!this.ctx || !this.compressor || !buffer) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = false;
    src.playbackRate.value = playbackRate;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(targetGain, startTime);

    src.connect(gain).connect(this.compressor);
    const record: OneShotRecord = { source: src, gain };
    this.celebrationSfxSources.add(record);
    src.onended = () => {
      this.celebrationSfxSources.delete(record);
    };

    try {
      src.start(startTime);
      return true;
    } catch {
      this.celebrationSfxSources.delete(record);
      return false;
    }
  }

  private stopCelebrationSfx(fadeSeconds: number): void {
    if (!this.ctx) {
      this.celebrationSfxSources.clear();
      return;
    }
    const now = this.ctx.currentTime;
    for (const rec of [...this.celebrationSfxSources]) {
      this.celebrationSfxSources.delete(rec);
      try {
        rec.gain.gain.cancelScheduledValues(now);
        rec.gain.gain.setTargetAtTime(0.0001, now, Math.max(0.01, fadeSeconds * 0.35));
        rec.source.stop(now + fadeSeconds + 0.03);
      } catch {
        // Already ended.
      }
    }
  }

  private preloadSfx(ctx: AudioContext): void {
    if (this.sfxPreloadStarted) return;
    this.sfxPreloadStarted = true;

    void this.fetchAndDecode(ctx, SFX_URLS.potShatter).then((buf) => {
      if (buf) this.potShatterBuffer = buf;
    });
    void this.fetchAndDecode(ctx, SFX_URLS.streetDrumsLoop).then((buf) => {
      if (buf) this.streetDrumsBuffer = buf;
    });
    void this.fetchAndDecode(ctx, SFX_URLS.celebrationDrums).then((buf) => {
      if (buf) this.celebrationDrumsBuffer = buf;
    });
  }

  private async fetchAndDecode(
    ctx: AudioContext,
    url: string
  ): Promise<AudioBuffer | null> {
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      if (ctx.state === 'closed') return null;
      return await ctx.decodeAudioData(arr);
    } catch {
      return null;
    }
  }

  private runWhenRunning(fn: (ctx: AudioContext, dest: AudioNode) => void): void {
    const ctx = this.ctx;
    const dest = this.compressor;
    if (!ctx || !dest || this.muted) return;
    if (ctx.state === 'running') {
      fn(ctx, dest);
      return;
    }
    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          if (!this.muted && ctx.state === 'running') fn(ctx, dest);
        })
        .catch(() => {
          // Resume rejected — stay silent.
        });
    }
  }

  private ready(): boolean {
    return Boolean(
      this.ctx && this.compressor && !this.muted && this.ctx.state === 'running'
    );
  }
}
