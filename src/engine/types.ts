/**
 * World-space layout constants for the logical 1280x720 HTML5 Canvas stage.
 * Zero React imports — pure TypeScript domain types and constants.
 */
export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;
/** World Y of the pole-top pulley rope line (matches the overscaled painting). */
export const BEAM_Y = 95;
export const STRIKE_ZONE_MIN_Y = 360;
export const HIGH_ROPE_LENGTH = 148;
export const LOW_ROPE_LENGTH = 330;
export const PLAY_MIN_X = 195;
export const PLAY_MAX_X = 1085;
export const FLOOR_SHADOW_Y = 635;
export const HIGH_SCORE_STORAGE_KEY = 'utti_uriyadi_best_v1';

/** Top-level finite state machine phases for the game loop. */
export type GamePhase =
  | 'TITLE'
  | 'SPIN_INTRO'
  | 'PLAYING'
  | 'HITSTOP'
  | 'CELEBRATION'
  | 'ROUND_CLEAR'
  | 'ROUND_FAIL'
  | 'VICTORY';

/** Vertical pulley rope operator state machine phases. */
export type PulleyPhase =
  | 'LOW_STRIKE_ZONE'
  | 'YANKING_UP'
  | 'HIGH_SAFE_ZONE'
  | 'DROPPING';

/** The 4 neighborhood crowd faction identifiers. */
export type FactionId =
  | 'backbench_cousins'
  | 'colony_elders'
  | 'akka_squad'
  | 'street_boys';

/** Corner anchor location for each crowd faction's speech bubbles. */
export type CrowdAnchorSide =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';

/** Directional callout intent relative to the player's current stance. */
export type CalloutIntent = 'LEFT' | 'RIGHT' | 'STRIKE' | 'WAIT_HIGH';

/** Regional South Indian flavor driving banter and round identity. */
export type RegionalFlavor = 'telugu' | 'tamil' | 'malayalam';

/** Reason recorded when a stick swing misses the True Pot. */
export type MissReason = 'LEFT' | 'RIGHT' | 'TOO_HIGH' | null;

/** End-of-game letter grade awarded after clearing Round 3. */
export type FinalGrade = 'S' | 'A' | 'B' | 'C';

/** Visual & physics category for shatter and straw burst particles. */
export type ParticleKind =
  | 'terracotta_shard'
  | 'turmeric_drop'
  | 'curd_blob'
  | 'gold_coin'
  | 'straw'
  | 'dust';

/** Individual physics particle emitted during True/Decoy pot impacts. */
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: ParticleKind;
  bounced: boolean;
  grounded: boolean;
  spinPhase: number;
  spinSpeed: number;
}

/** Yellow liquid drip streak sliding down the wet blindfold cloth. */
export interface TurmericStreak {
  offsetX: number;
  length: number;
  speed: number;
  width: number;
}

/** Passive turmeric water splash peek state (Rounds 2 & 3). */
export interface TurmericSplashState {
  active: boolean;
  peekTimer: number;
  peekDuration: number;
  dripTimer: number;
  dripDuration: number;
  nextSplashTimer: number;
  x: number;
  y: number;
  radius: number;
  streaks: TurmericStreak[];
}

/** Soft radial shout ring emitted from the courtyard edge when a faction yells. */
export interface ShoutWave {
  id: number;
  anchorSide: CrowdAnchorSide;
  color: string;
  age: number;
  duration: number;
}

/** Immutable spatial snapshot of a pot at a moment in time (e.g., miss flash). */
export interface PotSnapshot {
  x: number;
  y: number;
  radius: number;
  swayTilt: number;
  isDecoy: boolean;
  pulleyPhase: PulleyPhase;
}

/** Result returned by stick-arc collision detection against all active pots. */
export interface SwingHitResult {
  hit: boolean;
  hitDecoy: boolean;
  missReason: MissReason;
  potSnapshot: PotSnapshot;
}

/** Dynamic swinging clay pot hanging from the overhead pulley rope. */
export interface PotEntity {
  id: string;
  isDecoy: boolean;
  /** Horizontal attachment point of the pulley hanger on the top rope. */
  anchorX: number;
  /** Current world X coordinate of the pot center. */
  x: number;
  /** Current world Y coordinate of the pot center. */
  y: number;
  vx: number;
  vy: number;
  radius: number;
  /** Pendulum angle in radians from vertical. */
  angle: number;
  /** Phase offset driving harmonic pendulum oscillation. */
  pendulumPhase: number;
  /** Multiplier differentiating true vs decoy swing rhythm. */
  frequencyMultiplier: number;
  /** Horizontal swing amplitude multiplier relative to round config. */
  amplitudeMultiplier: number;
  /** Current distance from the top pulley wheel down to the pot center. */
  ropeLength: number;
  /** Target distance the pulley is currently seeking. */
  targetRopeLength: number;
  pulleyPhase: PulleyPhase;
  /** Countdown until the next pulley phase transition (seconds). */
  pulleyTimer: number;
  /** Cumulative pulley wheel rotation angle (radians). */
  pulleyWheelAngle: number;
  /** Normalized rope vibration intensity (0..1) for tautness rendering. */
  ropeVibration: number;
  /** Visual tilt angle (radians) induced by horizontal inertia. */
  swayTilt: number;
  /** True once this pot has been struck and broken. */
  shattered: boolean;
}

/** Player bamboo stick horizontal stance and upward swing state. */
export interface StickState {
  /** Current horizontal position anchored near the bottom edge. */
  stanceX: number;
  /** Target horizontal position (keyboard/mouse smoothed). */
  targetX: number;
  isSwinging: boolean;
  /** Normalized progress across the 120ms upward swing animation (0..1). */
  swingProgress: number;
  /** Remaining duration of the current swing animation (seconds). */
  swingTimer: number;
  /** Fixed duration of the upward swing animation (seconds). */
  swingDuration: number;
  /** Remaining cooldown before the player can swing again (seconds). */
  cooldownTimer: number;
  /** Fixed cooldown duration after a swing starts (seconds). */
  cooldownDuration: number;
  /** Prevents double collision resolution inside a single swing arc. */
  hitEvaluated: boolean;
}

/** Runtime state for one of the 4 neighborhood crowd factions. */
export interface CrowdFaction {
  id: FactionId;
  displayName: string;
  anchorSide: CrowdAnchorSide;
  /** 4 rotating local character names. */
  members: string[];
  memberIndex: number;
  /** Whether this faction participates in the current round. */
  isActive: boolean;
  /** Secret truth designation for the current round. */
  isHonest: boolean;
  /** True once the player clicks a bubble to tune out this faction. */
  tunedOut: boolean;
  accentColor: string;
}

/** Active speech callout bubble rendered near a crowd faction corner. */
export interface SpeechCallout {
  id: string;
  factionId: FactionId;
  factionName: string;
  speakerName: string;
  anchorSide: CrowdAnchorSide;
  intent: CalloutIntent;
  emoji: string;
  slang: string;
  subtitle: string;
  /** Revealed only on the round summary modal after the round ends. */
  isHonest: boolean;
  tunedOut: boolean;
  /** Remaining lifetime in seconds. */
  ttl: number;
  maxTtl: number;
}

/** Eagle Vision sonar flash ability state (0.65s active, 3.5s cooldown). */
export interface EagleVisionState {
  chargesRemaining: number;
  maxCharges: number;
  isActive: boolean;
  activeTimer: number;
  activeDuration: number;
  cooldownTimer: number;
  cooldownDuration: number;
  /** Normalized expansion of the golden sonar ring (0..1). */
  pulseProgress: number;
}

/** 0.5s Miss Ghost chalk outline shown after any missed swing. */
export interface MissGhostState {
  active: boolean;
  timer: number;
  duration: number;
  missReason: MissReason;
  hitDecoy: boolean;
  hintText: string;
  /** Remaining lifetime (seconds) of the directional hint toast (decoupled from chalk). */
  hintTimer: number;
  /** Full duration of the hint toast (1.1s). */
  hintDuration: number;
  potSnapshot: PotSnapshot | null;
}

/** Round 3 wind gust oscillation modulating pendulum speed and bias. */
export interface WindGustState {
  active: boolean;
  /** Signed direction (-1 left, +1 right). */
  direction: -1 | 1;
  /** Current smoothed gust strength (0..1). */
  strength: number;
  /** Remaining time in active gust or calm interval (seconds). */
  timer: number;
}

/** Static configuration for one curated festival round. */
export interface RoundConfig {
  roundNumber: number;
  title: string;
  festivalName: string;
  flavor: RegionalFlavor;
  flavorLabel: string;
  description: string;
  durationSeconds: number;
  maxSwings: number;
  maxEagleVision: number;
  pendulumAmplitude: number;
  pendulumFrequency: number;
  pulleyLowDuration: [number, number];
  pulleyHighDuration: [number, number];
  pulleyYankSpeed: number;
  pulleyDropSpeed: number;
  honestFactionCount: number;
  trollFactionCount: number;
  hasDecoyPot: boolean;
  windGustsEnabled: boolean;
  turmericPeeksEnabled: boolean;
  calloutInterval: number;
}

/** Itemized scoring breakdown computed when a round clears. */
export interface ScoreBreakdown {
  basePoints: number;
  timeBonus: number;
  timeRemainingRounded: number;
  swingsBonus: number;
  unusedSwings: number;
  eagleVisionBonus: number;
  unusedEagleVision: number;
  trollTuneOutBonus: number;
  trollsTunedOut: number;
  honestTuneOutPenalty: number;
  honestTunedOut: number;
  roundTotal: number;
}

/** Complete read-only game state snapshot shared with renderers and UI. */
export interface GameState {
  phase: GamePhase;
  roundIndex: number;
  totalRounds: number;
  roundConfig: RoundConfig;
  elapsedTime: number;
  /** Seconds spent in PLAYING during the current round (drives onboarding hints). */
  roundPlayTime: number;
  spinIntroTimer: number;
  spinIntroDuration: number;
  hitstopTimer: number;
  celebrationTimer: number;
  celebrationDuration: number;
  /** 0 = blindfold closed, 1 = fully torn away during celebration. */
  blindfoldTearProgress: number;
  timeRemaining: number;
  swingsRemaining: number;
  maxSwings: number;
  totalScore: number;
  bestScore: number;
  lastRoundScore: ScoreBreakdown | null;
  roundScores: ScoreBreakdown[];
  finalGrade: FinalGrade | null;
  failReason: string | null;
  celebrationText: string | null;
  pots: PotEntity[];
  stick: StickState;
  factions: CrowdFaction[];
  callouts: SpeechCallout[];
  eagleVision: EagleVisionState;
  missGhost: MissGhostState;
  turmericSplash: TurmericSplashState;
  windGust: WindGustState;
  particles: Particle[];
  shoutWaves: ShoutWave[];
  /** Reactive bounce envelope (0..1) applied to foreground crowd silhouettes. */
  crowdBounce: number;
  /** Countdown (seconds) for the bold "HOLLOW DECOY!" flash warning. */
  decoyFlashTimer: number;
  strikeZoneMinY: number;
  /** Internal flag (kept false in Pass 2 so blindfold stays ON during play). */
  debugBlindfoldOff: boolean;
  /** Muted state mirrored from AudioEngine for TopBar display. */
  muted: boolean;
  /** Subtle screen shake magnitude (0..1) decayed over time. */
  screenShake: number;
}
