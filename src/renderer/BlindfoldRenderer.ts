import {
  BEAM_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type CrowdAnchorSide,
  type GameState,
} from '../engine/types';
import { eagleVisionEnvelope } from './EagleVisionFx';

/**
 * Renders the procedural handloom woven blindfold cloth, 3x spin intro swirl
 * + cloth snap-down, passive turmeric water splash circular peeks + yellow
 * streaks, Assassin's Creed indigo Eagle Vision (cloth fades to ~35%, golden
 * bloom sonar ring), mute-proof top-rope visual radar (+ onboarding legend),
 * reactive crowd silhouettes + shout rings, and tear-away on pot shatter.
 */
export class BlindfoldRenderer {
  private readonly clothCanvas: HTMLCanvasElement;
  private readonly clothCtx: CanvasRenderingContext2D;
  private readonly weavePattern: CanvasPattern | null;

  constructor() {
    this.clothCanvas = document.createElement('canvas');
    this.clothCanvas.width = WORLD_WIDTH;
    this.clothCanvas.height = WORLD_HEIGHT;
    const ctx = this.clothCanvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize offscreen cloth canvas.');
    }
    this.clothCtx = ctx;
    this.weavePattern = this.buildHandloomPattern();
  }

  /** Creates a rich tileable dark indigo/mahogany handloom cotton weave. */
  private buildHandloomPattern(): CanvasPattern | null {
    const tile = document.createElement('canvas');
    tile.width = 64;
    tile.height = 64;
    const tctx = tile.getContext('2d');
    if (!tctx) return null;

    tctx.fillStyle = '#1b1116';
    tctx.fillRect(0, 0, 64, 64);

    for (let y = 0; y < 64; y += 4) {
      tctx.fillStyle =
        y % 8 === 0 ? 'rgba(66, 38, 42, 0.42)' : 'rgba(28, 18, 30, 0.45)';
      tctx.fillRect(0, y, 64, 2);
    }
    for (let x = 0; x < 64; x += 4) {
      tctx.fillStyle =
        x % 8 === 0 ? 'rgba(84, 48, 36, 0.24)' : 'rgba(18, 12, 24, 0.35)';
      tctx.fillRect(x, 0, 2, 64);
    }
    for (let y = 0; y < 64; y += 8) {
      for (let x = 0; x < 64; x += 8) {
        tctx.fillStyle = 'rgba(217, 155, 82, 0.05)';
        tctx.fillRect(x + ((y / 8) % 2) * 2, y, 2, 2);
      }
    }

    return this.clothCtx.createPattern(tile, 'repeat');
  }

  /** Renders all blindfold, radar, turmeric peek, Eagle Vision, and crowd FX. */
  public renderOverlay(ctx: CanvasRenderingContext2D, state: GameState): void {
    switch (state.phase) {
      case 'SPIN_INTRO':
        this.renderSpinIntro(ctx, state);
        break;
      case 'PLAYING': {
        const env = eagleVisionEnvelope(state.eagleVision);
        // Cloth fades to ~35% so the courtyard bleeds through under Eagle Vision.
        this.renderActiveBlindfold(ctx, state, 1 - 0.65 * env, 0);
        this.renderEagleVisionVeil(ctx, state, env);
        this.renderReactiveCrowdAndWaves(ctx, state);
        this.renderTopRopeRadar(ctx, state);
        this.renderRadarLegend(ctx, state);
        break;
      }
      case 'HITSTOP':
        this.renderActiveBlindfold(ctx, state, 1.0, 0);
        this.renderReactiveCrowdAndWaves(ctx, state);
        break;
      case 'CELEBRATION':
        if (state.blindfoldTearProgress < 0.99) {
          this.renderActiveBlindfold(ctx, state, 1.0, state.blindfoldTearProgress);
        }
        this.renderReactiveCrowdAndWaves(ctx, state);
        this.renderCelebrationBubbles(ctx, state);
        break;
      default:
        break;
    }
  }

  /** Radial swirl vignette + 3 rotating arcs, then the cloth snaps down. */
  private renderSpinIntro(ctx: CanvasRenderingContext2D, state: GameState): void {
    const progress = 1 - state.spinIntroTimer / state.spinIntroDuration;

    if (progress < 0.85) {
      const env = Math.sin((progress / 0.85) * Math.PI);
      const cx = WORLD_WIDTH * 0.5;
      const cy = WORLD_HEIGHT * 0.5;

      ctx.save();
      const vig = ctx.createRadialGradient(cx, cy, WORLD_HEIGHT * 0.28, cx, cy, WORLD_WIDTH * 0.62);
      vig.addColorStop(0, 'rgba(255, 210, 130, 0)');
      vig.addColorStop(1, `rgba(214, 120, 30, ${0.42 * env})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      // Three swirl arcs sweeping through 3 full turns.
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i += 1) {
        const start = progress * Math.PI * 6 + (i * Math.PI * 2) / 3;
        ctx.strokeStyle = `rgba(255, 224, 150, ${0.3 * env})`;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 470, 260, 0, start, start + 0.9);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Snap the woven blindfold swiftly down over the final 0.34s of the intro.
    if (progress > 0.72) {
      const drop = (progress - 0.72) / 0.28;
      const eased = 1 - Math.pow(1 - drop, 3);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT * eased);
      ctx.clip();
      this.composeClothLayer(state, 1.0);
      ctx.drawImage(this.clothCanvas, 0, 0);
      ctx.restore();
    }
  }

  private renderActiveBlindfold(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    opacity: number,
    tearProgress: number
  ): void {
    this.composeClothLayer(state, opacity);

    ctx.save();
    if (tearProgress > 0.005) {
      const eased = tearProgress * tearProgress;
      const splitOffset = eased * (WORLD_WIDTH * 0.62);
      const tilt = eased * 0.14;
      ctx.globalAlpha = Math.max(0, 1 - tearProgress * 1.15);

      ctx.save();
      ctx.translate(-splitOffset, 0);
      ctx.rotate(-tilt);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(WORLD_WIDTH * 0.52, 0);
      ctx.lineTo(WORLD_WIDTH * 0.48, WORLD_HEIGHT * 0.35);
      ctx.lineTo(WORLD_WIDTH * 0.53, WORLD_HEIGHT * 0.65);
      ctx.lineTo(WORLD_WIDTH * 0.49, WORLD_HEIGHT);
      ctx.lineTo(0, WORLD_HEIGHT);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(this.clothCanvas, 0, 0);
      ctx.restore();

      ctx.save();
      ctx.translate(splitOffset, 0);
      ctx.rotate(tilt);
      ctx.beginPath();
      ctx.moveTo(WORLD_WIDTH * 0.52, 0);
      ctx.lineTo(WORLD_WIDTH, 0);
      ctx.lineTo(WORLD_WIDTH, WORLD_HEIGHT);
      ctx.lineTo(WORLD_WIDTH * 0.49, WORLD_HEIGHT);
      ctx.lineTo(WORLD_WIDTH * 0.53, WORLD_HEIGHT * 0.65);
      ctx.lineTo(WORLD_WIDTH * 0.48, WORLD_HEIGHT * 0.35);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(this.clothCanvas, 0, 0);
      ctx.restore();
    } else {
      ctx.drawImage(this.clothCanvas, 0, 0);
    }

    if (state.turmericSplash.active && tearProgress < 0.1) {
      this.drawTurmericRimAndStreaks(ctx, state);
    }

    ctx.restore();
  }

  private composeClothLayer(state: GameState, opacity: number): void {
    const cctx = this.clothCtx;
    cctx.save();
    cctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    const swayX = Math.sin(state.elapsedTime * 1.1) * 4;
    const swayY = Math.cos(state.elapsedTime * 0.85) * 3;

    cctx.globalAlpha = opacity;
    cctx.translate(swayX, swayY);
    cctx.fillStyle = this.weavePattern ?? '#1b1116';
    cctx.fillRect(-16, -16, WORLD_WIDTH + 32, WORLD_HEIGHT + 32);
    cctx.setTransform(1, 0, 0, 1, 0, 0);

    // Warm marigold/amber courtyard light bleeding around the cloth edges.
    const edgeGlow = cctx.createRadialGradient(
      WORLD_WIDTH * 0.5,
      WORLD_HEIGHT * 0.46,
      WORLD_WIDTH * 0.16,
      WORLD_WIDTH * 0.5,
      WORLD_HEIGHT * 0.5,
      WORLD_WIDTH * 0.62
    );
    edgeGlow.addColorStop(0, 'rgba(18, 10, 14, 0.35)');
    edgeGlow.addColorStop(0.68, 'rgba(42, 20, 16, 0.18)');
    edgeGlow.addColorStop(0.92, 'rgba(180, 88, 22, 0.34)');
    edgeGlow.addColorStop(1, 'rgba(245, 158, 11, 0.52)');
    cctx.fillStyle = edgeGlow;
    cctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    const topFold = cctx.createLinearGradient(0, 0, 0, 96);
    topFold.addColorStop(0, 'rgba(12, 6, 8, 0.65)');
    topFold.addColorStop(1, 'rgba(12, 6, 8, 0)');
    cctx.fillStyle = topFold;
    cctx.fillRect(0, 0, WORLD_WIDTH, 96);

    const sheen = cctx.createLinearGradient(WORLD_WIDTH * 0.42, 0, WORLD_WIDTH * 0.58, 0);
    sheen.addColorStop(0, 'rgba(255, 220, 160, 0)');
    sheen.addColorStop(0.5, 'rgba(255, 210, 130, 0.055)');
    sheen.addColorStop(1, 'rgba(255, 220, 160, 0)');
    cctx.fillStyle = sheen;
    cctx.fillRect(WORLD_WIDTH * 0.42, 0, WORLD_WIDTH * 0.16, WORLD_HEIGHT);

    // Feathered circular wet translucent peek during a Turmeric Splash.
    const splash = state.turmericSplash;
    if (splash.active && splash.peekTimer > 0) {
      const env = Math.min(1, splash.peekTimer / (splash.peekDuration * 0.45));
      const peekRadius = splash.radius * (0.9 + 0.1 * env);
      cctx.globalCompositeOperation = 'destination-out';
      const hole = cctx.createRadialGradient(
        splash.x,
        splash.y,
        peekRadius * 0.25,
        splash.x,
        splash.y,
        peekRadius
      );
      hole.addColorStop(0, `rgba(0, 0, 0, ${0.95 * env})`);
      hole.addColorStop(0.68, `rgba(0, 0, 0, ${0.84 * env})`);
      hole.addColorStop(1, 'rgba(0, 0, 0, 0)');
      cctx.fillStyle = hole;
      cctx.beginPath();
      cctx.arc(splash.x, splash.y, peekRadius, 0, Math.PI * 2);
      cctx.fill();
      cctx.globalCompositeOperation = 'source-over';
    }

    cctx.restore();
  }

  private drawTurmericRimAndStreaks(
    ctx: CanvasRenderingContext2D,
    state: GameState
  ): void {
    const splash = state.turmericSplash;
    const dripRatio = Math.max(0, Math.min(1, splash.dripTimer / splash.dripDuration));
    const elapsed = splash.dripDuration - splash.dripTimer;

    ctx.save();
    if (splash.peekTimer > 0) {
      const peekEnv = Math.min(1, splash.peekTimer / (splash.peekDuration * 0.5));
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.75 * peekEnv})`;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(splash.x, splash.y, splash.radius * 0.96, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '900 22px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(254, 240, 138, ${peekEnv})`;
      ctx.fillText('CHHAPP!', splash.x, splash.y - splash.radius - 14);
    }

    for (const s of splash.streaks) {
      const sx = splash.x + s.offsetX;
      const startY = splash.y - 20 + elapsed * (s.speed * 0.45);
      const streakLen = s.length * (0.45 + Math.min(0.85, elapsed * 1.1));
      const grad = ctx.createLinearGradient(sx, startY, sx, startY + streakLen);
      grad.addColorStop(0, `rgba(234, 179, 8, ${0.05 * dripRatio})`);
      grad.addColorStop(0.65, `rgba(250, 204, 21, ${0.72 * dripRatio})`);
      grad.addColorStop(1, `rgba(254, 240, 138, ${0.9 * dripRatio})`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(sx - s.width * 0.5, startY, s.width, streakLen, s.width * 0.5);
      ctx.fill();

      ctx.fillStyle = `rgba(253, 224, 71, ${0.9 * dripRatio})`;
      ctx.beginPath();
      ctx.arc(sx, startY + streakLen, s.width * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Assassin's Creed Eagle Vision: the scene is desaturated under an indigo-dark
   * veil (the cloth beneath is faded to ~35%), a glowing golden Strike Zone band
   * and an expanding golden bloom sonar ring sweep across the screen.
   * Peak brightness holds for the first 70% of the 0.65s window.
   */
  private renderEagleVisionVeil(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    env: number
  ): void {
    if (env <= 0.001) return;
    const ev = state.eagleVision;

    ctx.save();

    // 1. Desaturate everything beneath (courtyard bleeding through the thin cloth).
    ctx.globalCompositeOperation = 'saturation';
    ctx.globalAlpha = 0.9 * env;
    ctx.fillStyle = '#6b6b80';
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    // 2. Indigo-dark veil.
    const visionGrad = ctx.createRadialGradient(
      state.stick.stanceX,
      WORLD_HEIGHT * 0.52,
      40,
      state.stick.stanceX,
      WORLD_HEIGHT * 0.52,
      WORLD_WIDTH * 0.72
    );
    visionGrad.addColorStop(0, `rgba(24, 30, 88, ${0.5 * env})`);
    visionGrad.addColorStop(0.65, `rgba(12, 16, 58, ${0.68 * env})`);
    visionGrad.addColorStop(1, `rgba(5, 8, 30, ${0.84 * env})`);
    ctx.fillStyle = visionGrad;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // 3. Glowing golden Strike Zone band + dashed line with bloom.
    const bandY = state.strikeZoneMinY;
    const band = ctx.createLinearGradient(0, bandY, 0, bandY + 110);
    band.addColorStop(0, `rgba(250, 204, 21, ${0.26 * env})`);
    band.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(185, bandY, WORLD_WIDTH - 370, 110);

    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 28;
    ctx.strokeStyle = `rgba(253, 224, 71, ${0.9 * env})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(185, bandY);
    ctx.lineTo(WORLD_WIDTH - 185, bandY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.shadowBlur = 10;
    ctx.font = '800 12px "Space Grotesk", sans-serif';
    ctx.fillStyle = `rgba(254, 240, 138, ${env})`;
    ctx.textAlign = 'left';
    ctx.fillText('STRIKE ZONE', 195, bandY + 18);

    // 4. Expanding golden sonar rings with bloom.
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 28;
    const originY = WORLD_HEIGHT - 120;
    const ringRadius = 50 + ev.pulseProgress * 880;
    const ringAlpha = Math.max(0, 1 - ev.pulseProgress * 0.85);
    ctx.beginPath();
    ctx.arc(state.stick.stanceX, originY, ringRadius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(251, 191, 36, ${0.95 * ringAlpha})`;
    ctx.lineWidth = 5 + (1 - ev.pulseProgress) * 7;
    ctx.stroke();

    if (ev.pulseProgress > 0.12) {
      const innerR = 50 + (ev.pulseProgress - 0.12) * 800;
      ctx.beginPath();
      ctx.arc(state.stick.stanceX, originY, innerR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.6 * ringAlpha})`;
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Mute-proof top-rope visual radar drawn above the blindfold:
   * - Tight bright warm-gold pulses = True Pot is LOW in the Strike Zone!
   * - Faint wide stretched ripples = True Pot is yanked HIGH.
   * - Round 3 Decoy gets a cold-silver dashed arc (0.45 low / 0.24 high).
   */
  private renderTopRopeRadar(ctx: CanvasRenderingContext2D, state: GameState): void {
    if (state.phase !== 'PLAYING') return;

    ctx.save();
    const ropeGlow = ctx.createLinearGradient(140, BEAM_Y, WORLD_WIDTH - 140, BEAM_Y);
    ropeGlow.addColorStop(0, 'rgba(251, 191, 36, 0.08)');
    ropeGlow.addColorStop(0.5, 'rgba(251, 191, 36, 0.28)');
    ropeGlow.addColorStop(1, 'rgba(251, 191, 36, 0.08)');
    ctx.strokeStyle = ropeGlow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(140, BEAM_Y);
    ctx.lineTo(WORLD_WIDTH - 140, BEAM_Y);
    ctx.stroke();

    for (const pot of state.pots) {
      if (pot.shattered) continue;
      const isLow = pot.y >= state.strikeZoneMinY;
      const rate = isLow ? 3.1 : 1.35;
      const p1 = (state.elapsedTime * rate) % 1;
      const p2 = (state.elapsedTime * rate + 0.5) % 1;

      if (pot.isDecoy) {
        // Cold-silver dashed ripple pair so muted players sense two pots weaving.
        ctx.setLineDash([5, 5]);
        for (const phase of [p1, p2]) {
          const r = isLow ? 10 + phase * 26 : 22 + phase * 46;
          const baseAlpha = isLow ? 0.45 : 0.24;
          ctx.strokeStyle = `rgba(186, 200, 222, ${(1 - phase) * baseAlpha})`;
          ctx.lineWidth = isLow ? 2.2 : 1.5;
          ctx.beginPath();
          ctx.arc(pot.x, BEAM_Y, r, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.fillStyle = `rgba(186, 200, 222, ${isLow ? 0.5 : 0.28})`;
        ctx.beginPath();
        ctx.arc(pot.x, BEAM_Y, 3, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      for (const phase of [p1, p2]) {
        const radius = isLow ? 10 + phase * 30 : 24 + phase * 56;
        const alpha = isLow ? (1 - phase) * 0.92 : (1 - phase) * 0.34;
        ctx.strokeStyle = `rgba(251, 191, 36, ${alpha})`;
        ctx.lineWidth = isLow ? 3.2 : 1.6;
        ctx.beginPath();
        ctx.arc(pot.x, BEAM_Y, radius, 0.14 * Math.PI, 0.86 * Math.PI);
        ctx.stroke();
      }

      ctx.fillStyle = isLow ? 'rgba(254, 240, 138, 0.96)' : 'rgba(251, 191, 36, 0.45)';
      ctx.beginPath();
      ctx.arc(pot.x, BEAM_Y, isLow ? 5.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /** 4.5s Round 1 onboarding legend explaining the top-rope radar. */
  private renderRadarLegend(ctx: CanvasRenderingContext2D, state: GameState): void {
    if (state.roundIndex !== 0 || state.phase !== 'PLAYING') return;
    const t = state.roundPlayTime;
    const duration = 4.5;
    if (t >= duration) return;
    const alpha = Math.max(0, Math.min(1, t / 0.4, (duration - t) / 0.6));

    const text = 'BRIGHT PULSE = LOW (STRIKE!)  \u00b7  FAINT = HIGH (WAIT)';
    ctx.save();
    ctx.font = '700 12px "Space Grotesk", sans-serif';
    const w = ctx.measureText(text).width + 28;
    const x = WORLD_WIDTH * 0.5 - w * 0.5;
    const y = BEAM_Y + 56;

    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(20, 12, 8, 0.82)';
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 26, 13);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, WORLD_WIDTH * 0.5, y + 13.5);
    ctx.restore();
  }

  /**
   * Subtle dark bobbing crowd silhouettes in bottom-left/right corners + soft
   * radial shout rings pulsing inward whenever a crowd faction yells.
   */
  private renderReactiveCrowdAndWaves(
    ctx: CanvasRenderingContext2D,
    state: GameState
  ): void {
    const bounceOffset = state.crowdBounce * 10;

    ctx.save();
    for (const wave of state.shoutWaves) {
      const t = wave.age / wave.duration;
      const origin = this.getShoutOrigin(wave.anchorSide);
      const radius = 36 + t * 290;
      const alpha = (1 - t) * 0.42;

      ctx.strokeStyle = wave.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 3 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(origin.x, origin.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    if (state.phase === 'PLAYING' || state.phase === 'CELEBRATION') {
      ctx.save();
      ctx.fillStyle =
        state.phase === 'CELEBRATION'
          ? 'rgba(32, 16, 10, 0.52)'
          : 'rgba(14, 8, 12, 0.65)';

      const leftHeads = [
        { x: 34, y: WORLD_HEIGHT - 22, r: 22, phase: 0 },
        { x: 76, y: WORLD_HEIGHT - 16, r: 19, phase: 1.4 },
        { x: 118, y: WORLD_HEIGHT - 10, r: 17, phase: 2.3 },
      ];
      const rightHeads = [
        { x: WORLD_WIDTH - 34, y: WORLD_HEIGHT - 22, r: 22, phase: 0.7 },
        { x: WORLD_WIDTH - 76, y: WORLD_HEIGHT - 16, r: 19, phase: 1.9 },
        { x: WORLD_WIDTH - 118, y: WORLD_HEIGHT - 10, r: 17, phase: 3.1 },
      ];

      for (const h of [...leftHeads, ...rightHeads]) {
        const idle = Math.sin(state.elapsedTime * 3.0 + h.phase) * 2.5;
        const cy = h.y - Math.abs(idle) - bounceOffset * (0.6 + (h.r / 22) * 0.4);
        ctx.beginPath();
        ctx.ellipse(h.x, cy + h.r * 1.45, h.r * 1.25, h.r * 0.95, 0, Math.PI, 0);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(h.x, cy, h.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /**
   * 4 festive floating crowd celebration bubbles synced to the staggered
   * multi-voice street eruption (`win_*` clips) after a True Pot shatter.
   */
  private renderCelebrationBubbles(
    ctx: CanvasRenderingContext2D,
    state: GameState
  ): void {
    const elapsed = Math.max(0, state.celebrationDuration - state.celebrationTimer);
    const bubbles: Array<{
      text: string;
      delay: number;
      startX: number;
      startY: number;
      driftX: number;
      color: string;
    }> = [
      { text: 'KEKA RAA!', delay: 0.06, startX: 190, startY: WORLD_HEIGHT - 135, driftX: 28, color: '#fde047' },
      { text: 'PODI GETHU!', delay: 0.24, startX: WORLD_WIDTH - 195, startY: WORLD_HEIGHT - 150, driftX: -32, color: '#fb923c' },
      { text: 'SHABASH!', delay: 0.44, startX: 260, startY: WORLD_HEIGHT - 235, driftX: 18, color: '#a3e635' },
      { text: 'PWOLI!', delay: 0.62, startX: WORLD_WIDTH - 265, startY: WORLD_HEIGHT - 245, driftX: -20, color: '#fb7185' },
    ];

    ctx.save();
    for (const b of bubbles) {
      const localT = elapsed - b.delay;
      if (localT < 0) continue;

      const life = 1.25;
      if (localT > life) continue;

      const pop = Math.min(1, localT / 0.16);
      // Slight elastic overshoot spring.
      const scale =
        pop < 1
          ? 0.5 + 0.62 * Math.sin(pop * Math.PI * 0.65)
          : 1 + Math.sin(localT * 6) * 0.03;
      const alpha = localT > life - 0.32 ? Math.max(0, (life - localT) / 0.32) : 1;

      const x = b.startX + b.driftX * (localT / life);
      const y = b.startY - localT * 78;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      ctx.font = '900 18px "Space Grotesk", sans-serif';
      const w = ctx.measureText(b.text).width + 32;
      const h = 38;

      ctx.fillStyle = 'rgba(20, 11, 8, 0.88)';
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 999);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fffbeb';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.text, 0, 1);
      ctx.restore();
    }
    ctx.restore();
  }

  private getShoutOrigin(side: CrowdAnchorSide): { x: number; y: number } {
    switch (side) {
      case 'top-left':
        return { x: 220, y: 150 };
      case 'top-right':
        return { x: WORLD_WIDTH - 220, y: 150 };
      case 'bottom-left':
        return { x: 95, y: WORLD_HEIGHT - 90 };
      case 'bottom-right':
        return { x: WORLD_WIDTH - 95, y: WORLD_HEIGHT - 90 };
    }
  }
}
