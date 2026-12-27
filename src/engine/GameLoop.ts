import {
  CELEBRATION_CALLOUTS,
  FLAVOR_CELEBRATION,
  ROUND_CONFIGS,
} from '../data/culturalData';
import { CrowdAI } from './CrowdAI';
import { ParticleSystem } from './ParticleSystem';
import { PotPhysics } from './PotPhysics';
import {
  HIGH_SCORE_STORAGE_KEY,
  PLAY_MAX_X,
  PLAY_MIN_X,
  STRIKE_ZONE_MIN_Y,
  WORLD_WIDTH,
  type CrowdAnchorSide,
  type FactionId,
  type FinalGrade,
  type GameState,
  type MissReason,
  type ScoreBreakdown,
  type TurmericStreak,
} from './types';

const FIXED_DT = 1 / 60;
const MAX_FRAME_DT = 0.1;
const SPIN_INTRO_DURATION = 1.2;
const HITSTOP_DURATION = 0.08;
const CELEBRATION_DURATION = 1.85;
const SWING_DURATION = 0.12;
const SWING_COOLDOWN = 0.35;
const EAGLE_VISION_DURATION = 0.65;
const EAGLE_VISION_COOLDOWN = 3.5;
const MISS_GHOST_DURATION = 0.5;
const MISS_HINT_DURATION = 1.1;
const TURMERIC_PEEK_DURATION = 0.45;
const TURMERIC_DRIP_DURATION = 1.25;
const DECOY_FLASH_DURATION = 0.95;
const KEYBOARD_MOVE_SPEED = 650;
const UI_NOTIFY_INTERVAL = 1 / 15;

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export interface GameLoopCallbacks {
  /** Called every animation frame for smooth Canvas 2D rendering. */
  onRender: (state: GameState, dt: number) => void;
  /** Called on discrete state transitions and throttled timer updates for React UI. */
  onStateChange: (state: GameState) => void;
  /** Procedural Web Audio hooks. */
  onSpinIntro?: () => void;
  onSwing?: () => void;
  onHitTrue?: () => void;
  onHitDecoy?: (willFail: boolean) => void;
  onWhiff?: (willFail: boolean) => void;
  onRoundFail?: () => void;
  onEagleVision?: () => void;
  onTurmericSplash?: () => void;
  onCrowdShout?: (callout: {
    factionId: FactionId;
    direction: import('./types').CalloutIntent;
    anchorSide: CrowdAnchorSide;
    speakerName: string;
    tunedOut: boolean;
  }) => void;
  onTuneOut?: (factionId: FactionId) => void;
  onStopVoices?: () => void;
}

/**
 * Fixed-timestep `requestAnimationFrame` controller driving the entire
 * UTTI // URIYADI state machine, physics, turmeric splash peeks, particles,
 * reactive crowd waves, scoring, and persistence.
 *
 * Contains ZERO React imports.
 */
export class GameLoop {
  private readonly physics = new PotPhysics();
  private readonly crowdAI = new CrowdAI();
  private readonly particleSystem = new ParticleSystem();
  private readonly callbacks: GameLoopCallbacks;

  private state: GameState;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private accumulator = 0;
  private uiNotifyTimer = 0;
  private shoutWaveSeq = 0;
  private keysDown = new Set<string>();

  constructor(callbacks: GameLoopCallbacks) {
    this.callbacks = callbacks;
    this.state = this.createInitialState(0);
  }

  /** Starts the `requestAnimationFrame` loop and immediately emits initial state. */
  public start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    this.emitStateChange();
    this.callbacks.onRender(this.state, 0);
    this.rafId = requestAnimationFrame(this.tick);
  }

  /** Cancels the active animation loop cleanly on unmount. */
  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.keysDown.clear();
  }

  /** Returns the current live game state reference. */
  public getState(): GameState {
    return this.state;
  }

  /** Launches Round 1 from the Title screen or restarts a full run. */
  public startNewGame(): void {
    this.state.totalScore = 0;
    this.state.roundScores = [];
    this.state.lastRoundScore = null;
    this.state.finalGrade = null;
    this.loadRound(0);
  }

  /** Advances to the next curated festival round after a Round Clear. */
  public nextRound(): void {
    const nextIdx = this.state.roundIndex + 1;
    if (nextIdx >= ROUND_CONFIGS.length) {
      this.state.phase = 'VICTORY';
      this.emitStateChange();
      return;
    }
    this.loadRound(nextIdx);
  }

  /** Retries the current round after a Round Fail. */
  public retryRound(): void {
    this.loadRound(this.state.roundIndex);
  }

  /** Returns to the animated Title screen. */
  public returnToTitle(): void {
    const keepMuted = this.state.muted;
    this.particleSystem.clear();
    this.callbacks.onStopVoices?.();
    this.state = this.createInitialState(0);
    this.state.muted = keepMuted;
    this.emitStateChange();
  }

  /** Sets horizontal target stance from pointer world X coordinates. */
  public setPointerWorldX(worldX: number): void {
    if (this.state.phase !== 'PLAYING' && this.state.phase !== 'TITLE') return;
    this.state.stick.targetX = this.clampPlayX(worldX);
  }

  /** Tracks pressed keyboard keys for smooth A/D and Arrow stance movement. */
  public setKeyDown(code: string, isDown: boolean): void {
    if (isDown) {
      this.keysDown.add(code);
    } else {
      this.keysDown.delete(code);
    }
  }

  /** Clears held keys (e.g., on window blur). */
  public clearKeys(): void {
    this.keysDown.clear();
  }

  /** Attempts an upward bamboo stick swing during active play. */
  public triggerSwing(): boolean {
    if (this.state.phase !== 'PLAYING') return false;
    const { stick } = this.state;
    if (stick.isSwinging || stick.cooldownTimer > 0) return false;
    if (this.state.swingsRemaining <= 0) return false;

    stick.isSwinging = true;
    stick.swingProgress = 0;
    stick.swingTimer = stick.swingDuration;
    stick.cooldownTimer = stick.cooldownDuration;
    stick.hitEvaluated = false;
    this.state.swingsRemaining -= 1;

    this.callbacks.onSwing?.();
    this.emitStateChange();
    return true;
  }

  /** Activates Eagle Vision sonar flash if charges and cooldown permit. */
  public triggerEagleVision(): boolean {
    if (this.state.phase !== 'PLAYING') return false;
    const ev = this.state.eagleVision;
    if (ev.isActive || ev.chargesRemaining <= 0 || ev.cooldownTimer > 0) {
      return false;
    }

    ev.chargesRemaining -= 1;
    ev.isActive = true;
    ev.activeTimer = ev.activeDuration;
    ev.cooldownTimer = ev.cooldownDuration;
    ev.pulseProgress = 0;

    this.callbacks.onEagleVision?.();
    this.emitStateChange();
    return true;
  }

  /** Tunes out an entire neighborhood crowd faction for the current round. */
  public tuneOutFaction(factionId: FactionId): boolean {
    if (this.state.phase !== 'PLAYING') return false;
    const changed = this.crowdAI.tuneOutFaction(
      this.state.factions,
      this.state.callouts,
      factionId
    );
    if (changed) {
      this.callbacks.onTuneOut?.(factionId);
      this.emitStateChange();
    }
    return changed;
  }

  /** Updates the mirrored mute indicator state from AudioEngine. */
  public setMuted(muted: boolean): void {
    this.state.muted = muted;
    this.emitStateChange();
  }

  private createTurmericInitialState(enabled: boolean) {
    return {
      active: false,
      peekTimer: 0,
      peekDuration: TURMERIC_PEEK_DURATION,
      dripTimer: 0,
      dripDuration: TURMERIC_DRIP_DURATION,
      nextSplashTimer: enabled ? rand(4.0, 5.2) : 999,
      x: WORLD_WIDTH * 0.5,
      y: 330,
      radius: 128,
      streaks: [] as TurmericStreak[],
    };
  }

  private createInitialState(roundIndex: number): GameState {
    const config = ROUND_CONFIGS[roundIndex];
    this.particleSystem.clear();
    return {
      phase: 'TITLE',
      roundIndex,
      totalRounds: ROUND_CONFIGS.length,
      roundConfig: config,
      elapsedTime: 0,
      roundPlayTime: 0,
      spinIntroTimer: SPIN_INTRO_DURATION,
      spinIntroDuration: SPIN_INTRO_DURATION,
      hitstopTimer: 0,
      celebrationTimer: 0,
      celebrationDuration: CELEBRATION_DURATION,
      blindfoldTearProgress: 0,
      timeRemaining: config.durationSeconds,
      swingsRemaining: config.maxSwings,
      maxSwings: config.maxSwings,
      totalScore: 0,
      bestScore: this.loadBestScore(),
      lastRoundScore: null,
      roundScores: [],
      finalGrade: null,
      failReason: null,
      celebrationText: null,
      pots: this.physics.createPotsForRound(config),
      stick: {
        stanceX: WORLD_WIDTH * 0.5,
        targetX: WORLD_WIDTH * 0.5,
        isSwinging: false,
        swingProgress: 0,
        swingTimer: 0,
        swingDuration: SWING_DURATION,
        cooldownTimer: 0,
        cooldownDuration: SWING_COOLDOWN,
        hitEvaluated: false,
      },
      factions: this.crowdAI.setupRound(config),
      callouts: [],
      eagleVision: {
        chargesRemaining: config.maxEagleVision,
        maxCharges: config.maxEagleVision,
        isActive: false,
        activeTimer: 0,
        activeDuration: EAGLE_VISION_DURATION,
        cooldownTimer: 0,
        cooldownDuration: EAGLE_VISION_COOLDOWN,
        pulseProgress: 0,
      },
      missGhost: {
        active: false,
        timer: 0,
        duration: MISS_GHOST_DURATION,
        missReason: null,
        hitDecoy: false,
        hintText: '',
        hintTimer: 0,
        hintDuration: MISS_HINT_DURATION,
        potSnapshot: null,
      },
      turmericSplash: this.createTurmericInitialState(config.turmericPeeksEnabled),
      windGust: {
        active: false,
        direction: 1,
        strength: 0,
        timer: config.windGustsEnabled ? 2.5 : 0,
      },
      particles: this.particleSystem.particles,
      shoutWaves: [],
      crowdBounce: 0,
      decoyFlashTimer: 0,
      strikeZoneMinY: STRIKE_ZONE_MIN_Y,
      debugBlindfoldOff: false,
      muted: false,
      screenShake: 0,
    };
  }

  private loadRound(roundIndex: number): void {
    const config = ROUND_CONFIGS[roundIndex];
    this.particleSystem.clear();
    this.state.roundIndex = roundIndex;
    this.state.roundConfig = config;
    this.state.phase = 'SPIN_INTRO';
    this.state.roundPlayTime = 0;
    this.state.spinIntroTimer = SPIN_INTRO_DURATION;
    this.state.spinIntroDuration = SPIN_INTRO_DURATION;
    this.state.hitstopTimer = 0;
    this.state.celebrationTimer = 0;
    this.state.celebrationDuration = CELEBRATION_DURATION;
    this.state.blindfoldTearProgress = 0;
    this.state.timeRemaining = config.durationSeconds;
    this.state.swingsRemaining = config.maxSwings;
    this.state.maxSwings = config.maxSwings;
    this.state.lastRoundScore = null;
    this.state.failReason = null;
    this.state.celebrationText = null;
    this.state.screenShake = 0;
    this.state.crowdBounce = 0;
    this.state.decoyFlashTimer = 0;
    this.state.shoutWaves = [];
    this.state.pots = this.physics.createPotsForRound(config);
    this.state.stick = {
      stanceX: WORLD_WIDTH * 0.5,
      targetX: WORLD_WIDTH * 0.5,
      isSwinging: false,
      swingProgress: 0,
      swingTimer: 0,
      swingDuration: SWING_DURATION,
      cooldownTimer: 0,
      cooldownDuration: SWING_COOLDOWN,
      hitEvaluated: false,
    };
    this.state.factions = this.crowdAI.setupRound(config);
    this.state.callouts = [];
    this.state.eagleVision = {
      chargesRemaining: config.maxEagleVision,
      maxCharges: config.maxEagleVision,
      isActive: false,
      activeTimer: 0,
      activeDuration: EAGLE_VISION_DURATION,
      cooldownTimer: 0,
      cooldownDuration: EAGLE_VISION_COOLDOWN,
      pulseProgress: 0,
    };
    this.state.missGhost = {
      active: false,
      timer: 0,
      duration: MISS_GHOST_DURATION,
      missReason: null,
      hitDecoy: false,
      hintText: '',
      hintTimer: 0,
      hintDuration: MISS_HINT_DURATION,
      potSnapshot: null,
    };
    this.state.turmericSplash = this.createTurmericInitialState(
      config.turmericPeeksEnabled
    );
    this.state.windGust = {
      active: false,
      direction: 1,
      strength: 0,
      timer: config.windGustsEnabled ? 2.5 : 0,
    };
    this.state.particles = this.particleSystem.particles;

    this.callbacks.onSpinIntro?.();
    this.emitStateChange();
  }

  private tick = (timestamp: number): void => {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const frameDt = Math.min(MAX_FRAME_DT, Math.max(0, rawDt));

    this.accumulator += frameDt;
    while (this.accumulator >= FIXED_DT) {
      this.stepSimulation(FIXED_DT);
      this.accumulator -= FIXED_DT;
    }

    this.callbacks.onRender(this.state, frameDt);

    this.uiNotifyTimer += frameDt;
    if (this.uiNotifyTimer >= UI_NOTIFY_INTERVAL) {
      this.uiNotifyTimer = 0;
      if (
        this.state.phase === 'PLAYING' ||
        this.state.phase === 'SPIN_INTRO' ||
        this.state.phase === 'CELEBRATION'
      ) {
        this.emitStateChange();
      }
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  private stepSimulation(dt: number): void {
    const s = this.state;
    s.elapsedTime += dt;
    s.screenShake = Math.max(0, s.screenShake - dt * 3.8);
    s.crowdBounce = Math.max(0, s.crowdBounce - dt * 2.4);
    if (s.decoyFlashTimer > 0) {
      s.decoyFlashTimer = Math.max(0, s.decoyFlashTimer - dt);
    }

    // Age and prune inward radial crowd shout waves.
    for (let i = s.shoutWaves.length - 1; i >= 0; i -= 1) {
      s.shoutWaves[i].age += dt;
      if (s.shoutWaves[i].age >= s.shoutWaves[i].duration) {
        s.shoutWaves.splice(i, 1);
      }
    }

    if (s.phase === 'TITLE' || s.phase === 'PLAYING') {
      this.stepStickMovement(dt);
    }

    switch (s.phase) {
      case 'TITLE': {
        this.physics.updateWindGust(s.windGust, s.roundConfig, dt);
        this.physics.updatePots(s.pots, s.roundConfig, s.windGust, dt);
        break;
      }

      case 'SPIN_INTRO': {
        this.physics.updateWindGust(s.windGust, s.roundConfig, dt);
        this.physics.updatePots(s.pots, s.roundConfig, s.windGust, dt);
        s.spinIntroTimer -= dt;
        if (s.spinIntroTimer <= 0) {
          s.spinIntroTimer = 0;
          s.phase = 'PLAYING';
          this.emitStateChange();
        }
        break;
      }

      case 'PLAYING': {
        this.physics.updateWindGust(s.windGust, s.roundConfig, dt);
        this.physics.updatePots(s.pots, s.roundConfig, s.windGust, dt);
        this.stepTimers(dt);
        this.stepTurmericSplash(dt);
        this.stepStickSwing(dt);
        this.particleSystem.update(dt);

        const truePot = s.pots.find((p) => !p.isDecoy);
        const emitted = this.crowdAI.update(
          dt,
          s.factions,
          s.callouts,
          s.stick.stanceX,
          truePot,
          s.strikeZoneMinY,
          s.roundConfig
        );

        if (emitted) {
          if (!emitted.tunedOut) {
            this.shoutWaveSeq += 1;
            const faction = s.factions.find((f) => f.id === emitted.factionId);
            s.shoutWaves.push({
              id: this.shoutWaveSeq,
              anchorSide: emitted.anchorSide,
              color: faction?.accentColor ?? '#fbbf24',
              age: 0,
              duration: 0.72,
            });
            s.crowdBounce = Math.min(1, s.crowdBounce + 0.65);
          }
          // Always trigger audio so tuned-out factions play muffled (480Hz LP @ 0.15 gain).
          this.callbacks.onCrowdShout?.({
            factionId: emitted.factionId,
            direction: emitted.intent,
            anchorSide: emitted.anchorSide,
            speakerName: emitted.speakerName,
            tunedOut: emitted.tunedOut,
          });
        }

        if (s.phase === 'PLAYING' && s.timeRemaining <= 0) {
          s.timeRemaining = 0;
          this.triggerRoundFail('Time expired before the pot broke!');
        }
        break;
      }

      case 'HITSTOP': {
        s.hitstopTimer -= dt;
        if (s.hitstopTimer <= 0) {
          s.hitstopTimer = 0;
          s.phase = 'CELEBRATION';
          s.celebrationTimer = s.celebrationDuration;
          s.blindfoldTearProgress = 0;
          s.crowdBounce = 1;
          this.emitStateChange();
        }
        break;
      }

      case 'CELEBRATION': {
        s.celebrationTimer -= dt;
        const progress = 1 - Math.max(0, s.celebrationTimer) / s.celebrationDuration;
        // Tear blindfold open rapidly over the first 0.28s.
        s.blindfoldTearProgress = Math.min(1, progress / 0.2);
        // Slow-mo ramp from 0.42x up to 1.0x for juicy shatter payoff.
        const slowMoScale = 0.42 + Math.min(1, progress * 1.4) * 0.58;
        this.particleSystem.update(dt * slowMoScale);
        this.physics.updatePots(s.pots, s.roundConfig, s.windGust, dt * 0.4);
        s.crowdBounce = 0.4 + Math.abs(Math.sin(s.elapsedTime * 10)) * 0.45;

        if (s.celebrationTimer <= 0) {
          s.celebrationTimer = 0;
          s.blindfoldTearProgress = 1;
          this.completeRoundClear();
        }
        break;
      }

      case 'ROUND_CLEAR':
      case 'ROUND_FAIL':
      case 'VICTORY': {
        this.physics.updatePots(s.pots, s.roundConfig, s.windGust, dt * 0.45);
        this.particleSystem.update(dt * 0.65);
        this.stepMissGhost(dt);
        break;
      }
    }
  }

  private stepTurmericSplash(dt: number): void {
    const s = this.state;
    const splash = s.turmericSplash;
    if (!s.roundConfig.turmericPeeksEnabled) return;

    if (splash.peekTimer > 0) {
      splash.peekTimer = Math.max(0, splash.peekTimer - dt);
    }
    if (splash.dripTimer > 0) {
      splash.dripTimer = Math.max(0, splash.dripTimer - dt);
      if (splash.dripTimer <= 0) {
        splash.active = false;
      }
    }

    splash.nextSplashTimer -= dt;
    if (splash.nextSplashTimer <= 0) {
      const truePot = s.pots.find((p) => !p.isDecoy && !p.shattered);
      const centerX = truePot
        ? Math.max(260, Math.min(WORLD_WIDTH - 260, truePot.x + rand(-42, 42)))
        : WORLD_WIDTH * 0.5;
      const centerY = truePot
        ? Math.max(230, Math.min(470, truePot.y + rand(-25, 25)))
        : 340;

      const streaks: TurmericStreak[] = [];
      for (let i = 0; i < 12; i += 1) {
        streaks.push({
          offsetX: rand(-108, 108),
          length: rand(36, 155),
          speed: rand(70, 175),
          width: rand(4, 11),
        });
      }

      splash.active = true;
      splash.peekTimer = splash.peekDuration;
      splash.dripTimer = splash.dripDuration;
      splash.nextSplashTimer = rand(6.5, 8.0);
      splash.x = centerX;
      splash.y = centerY;
      splash.radius = 128;
      splash.streaks = streaks;

      s.screenShake = Math.max(s.screenShake, 0.45);
      s.crowdBounce = Math.min(1, s.crowdBounce + 0.7);
      this.callbacks.onTurmericSplash?.();
    }
  }

  private stepStickMovement(dt: number): void {
    const stick = this.state.stick;
    const moveLeft =
      this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft');
    const moveRight =
      this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight');

    if (moveLeft && !moveRight) {
      stick.targetX = this.clampPlayX(stick.targetX - KEYBOARD_MOVE_SPEED * dt);
    } else if (moveRight && !moveLeft) {
      stick.targetX = this.clampPlayX(stick.targetX + KEYBOARD_MOVE_SPEED * dt);
    }

    const followRate = 18;
    stick.stanceX += (stick.targetX - stick.stanceX) * Math.min(1, dt * followRate);
  }

  private stepTimers(dt: number): void {
    const s = this.state;
    s.timeRemaining = Math.max(0, s.timeRemaining - dt);
    s.roundPlayTime += dt;

    if (s.stick.cooldownTimer > 0) {
      s.stick.cooldownTimer = Math.max(0, s.stick.cooldownTimer - dt);
    }

    const ev = s.eagleVision;
    if (ev.cooldownTimer > 0) {
      ev.cooldownTimer = Math.max(0, ev.cooldownTimer - dt);
    }
    if (ev.isActive) {
      ev.activeTimer -= dt;
      ev.pulseProgress = Math.min(1, 1 - ev.activeTimer / ev.activeDuration);
      if (ev.activeTimer <= 0) {
        ev.isActive = false;
        ev.activeTimer = 0;
        ev.pulseProgress = 0;
        this.emitStateChange();
      }
    }

    this.stepMissGhost(dt);
  }

  private stepMissGhost(dt: number): void {
    const ghost = this.state.missGhost;
    // Chalk outline (0.5s) and hint toast (1.1s) expire independently.
    if (ghost.hintTimer > 0) {
      ghost.hintTimer = Math.max(0, ghost.hintTimer - dt);
    }
    if (!ghost.active) return;
    ghost.timer -= dt;
    if (ghost.timer <= 0) {
      ghost.active = false;
      ghost.timer = 0;
    }
  }

  private stepStickSwing(dt: number): void {
    const s = this.state;
    const stick = s.stick;
    if (!stick.isSwinging) return;

    stick.swingTimer -= dt;
    stick.swingProgress = Math.min(1, 1 - stick.swingTimer / stick.swingDuration);

    // Evaluate collision at the upward arc apex for crisp, responsive feel.
    if (!stick.hitEvaluated && stick.swingProgress >= 0.45) {
      stick.hitEvaluated = true;
      const result = this.physics.checkStickCollision(
        stick.stanceX,
        s.pots,
        s.strikeZoneMinY
      );

      if (result.hit) {
        const truePot = s.pots.find((p) => !p.isDecoy);
        if (truePot) {
          truePot.shattered = true;
          this.particleSystem.spawnTruePotShatter(truePot.x, truePot.y);
        }
        s.celebrationText = this.pickCelebrationCallout();
        s.screenShake = 0.95;
        s.phase = 'HITSTOP';
        s.hitstopTimer = HITSTOP_DURATION;
        s.callouts = [];
        s.shoutWaves = [];
        s.turmericSplash.active = false;
        s.eagleVision.isActive = false;
        this.callbacks.onHitTrue?.();
        this.emitStateChange();
        return;
      }

      if (result.hitDecoy) {
        const decoyPot = s.pots.find((p) => p.isDecoy);
        if (decoyPot) {
          decoyPot.shattered = true;
          this.particleSystem.spawnDecoyStrawBurst(decoyPot.x, decoyPot.y);
        }
        s.screenShake = 0.65;
        s.crowdBounce = 0.85;
        s.decoyFlashTimer = DECOY_FLASH_DURATION;
        s.missGhost = {
          active: true,
          timer: MISS_GHOST_DURATION,
          duration: MISS_GHOST_DURATION,
          missReason: null,
          hitDecoy: true,
          hintText: 'HOLLOW DECOY — THAT WAS STRAW!',
          hintTimer: MISS_HINT_DURATION,
          hintDuration: MISS_HINT_DURATION,
          potSnapshot: result.potSnapshot,
        };
        const willFail = s.swingsRemaining <= 0;
        this.callbacks.onHitDecoy?.(willFail);
        if (willFail) {
          this.triggerRoundFail('Out of swings — broke the hollow decoy pot!');
          return;
        }
        this.emitStateChange();
      } else {
        s.screenShake = 0.28;
        s.crowdBounce = Math.min(1, s.crowdBounce + 0.5);
        s.missGhost = {
          active: true,
          timer: MISS_GHOST_DURATION,
          duration: MISS_GHOST_DURATION,
          missReason: result.missReason,
          hitDecoy: false,
          hintText: this.getMissHint(result.missReason),
          hintTimer: MISS_HINT_DURATION,
          hintDuration: MISS_HINT_DURATION,
          potSnapshot: result.potSnapshot,
        };
        const willFail = s.swingsRemaining <= 0;
        this.callbacks.onWhiff?.(willFail);
        if (willFail) {
          this.triggerRoundFail('Out of swings! Listen & track the rope radar.');
          return;
        }
        this.emitStateChange();
      }
    }

    if (stick.swingTimer <= 0) {
      stick.isSwinging = false;
      stick.swingTimer = 0;
      stick.swingProgress = 0;
    }
  }

  private pickCelebrationCallout(): string {
    const primary = FLAVOR_CELEBRATION[this.state.roundConfig.flavor];
    // Favor the round's regional hype word, occasionally rotating pan-South.
    if (Math.random() < 0.72) return primary;
    return CELEBRATION_CALLOUTS[
      Math.floor(Math.random() * CELEBRATION_CALLOUTS.length)
    ];
  }

  private completeRoundClear(): void {
    const s = this.state;
    const breakdown = this.calculateScoreBreakdown();
    s.lastRoundScore = breakdown;
    s.roundScores.push(breakdown);
    s.totalScore += breakdown.roundTotal;
    if (!s.celebrationText) {
      s.celebrationText = FLAVOR_CELEBRATION[s.roundConfig.flavor];
    }

    if (s.totalScore > s.bestScore) {
      s.bestScore = s.totalScore;
      this.saveBestScore(s.bestScore);
    }

    if (s.roundIndex >= ROUND_CONFIGS.length - 1) {
      s.finalGrade = this.computeGrade(s.totalScore);
      s.phase = 'VICTORY';
    } else {
      s.phase = 'ROUND_CLEAR';
    }

    this.emitStateChange();
  }

  private triggerRoundFail(reason: string): void {
    this.state.failReason = reason;
    this.state.phase = 'ROUND_FAIL';
    this.state.stick.isSwinging = false;
    this.state.turmericSplash.active = false;
    this.callbacks.onRoundFail?.();
    this.emitStateChange();
  }

  private calculateScoreBreakdown(): ScoreBreakdown {
    const s = this.state;
    const basePoints = 500;
    const timeRemainingRounded = Math.max(0, Math.ceil(s.timeRemaining));
    const timeBonus = timeRemainingRounded * 25;
    const unusedSwings = Math.max(0, s.swingsRemaining);
    const swingsBonus = unusedSwings * 150;
    const unusedEagleVision = Math.max(0, s.eagleVision.chargesRemaining);
    const eagleVisionBonus = unusedEagleVision * 100;

    const trollsTunedOut = s.factions.filter(
      (f) => f.isActive && !f.isHonest && f.tunedOut
    ).length;
    const honestTunedOut = s.factions.filter(
      (f) => f.isActive && f.isHonest && f.tunedOut
    ).length;

    const trollTuneOutBonus = trollsTunedOut * 100;
    const honestTuneOutPenalty = honestTunedOut * 50;

    const roundTotal = Math.max(
      0,
      basePoints +
        timeBonus +
        swingsBonus +
        eagleVisionBonus +
        trollTuneOutBonus -
        honestTuneOutPenalty
    );

    return {
      basePoints,
      timeBonus,
      timeRemainingRounded,
      swingsBonus,
      unusedSwings,
      eagleVisionBonus,
      unusedEagleVision,
      trollTuneOutBonus,
      trollsTunedOut,
      honestTuneOutPenalty,
      honestTunedOut,
      roundTotal,
    };
  }

  private computeGrade(totalScore: number): FinalGrade {
    if (totalScore >= 3600) return 'S';
    if (totalScore >= 2800) return 'A';
    if (totalScore >= 2000) return 'B';
    return 'C';
  }

  private getMissHint(missReason: MissReason): string {
    switch (missReason) {
      case 'TOO_HIGH':
        return 'TOO HIGH — WAIT FOR DROP!';
      case 'LEFT':
        return 'WHIFFED LEFT — POT WAS RIGHT!';
      case 'RIGHT':
        return 'WHIFFED RIGHT — POT WAS LEFT!';
      default:
        return 'WHIFFED — TRACK THE RHYTHM!';
    }
  }

  private clampPlayX(x: number): number {
    return Math.max(PLAY_MIN_X, Math.min(PLAY_MAX_X, x));
  }

  private loadBestScore(): number {
    try {
      const raw = window.localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
      if (!raw) return 0;
      const parsed = Number.parseInt(raw, 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  private saveBestScore(score: number): void {
    try {
      window.localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(score));
    } catch {
      // Ignore storage quota or sandbox restrictions.
    }
  }

  private emitStateChange(): void {
    const s = this.state;
    this.callbacks.onStateChange({
      ...s,
      pots: [...s.pots],
      stick: { ...s.stick },
      factions: s.factions.map((f) => ({ ...f })),
      callouts: s.callouts.map((c) => ({ ...c })),
      eagleVision: { ...s.eagleVision },
      missGhost: { ...s.missGhost },
      turmericSplash: { ...s.turmericSplash },
      windGust: { ...s.windGust },
      shoutWaves: [...s.shoutWaves],
      roundScores: [...s.roundScores],
    });
  }
}
