import {
  BEAM_Y,
  FLOOR_SHADOW_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type GameState,
  type PotEntity,
} from '../engine/types';

/**
 * Normalized pole-top pulley coordinates on `courtyard-bg.jpg`, mapped through
 * the SAME overscaled cover-fit rect used to draw the painting.
 * x: measured painted pole centers (left ~0.080, right ~0.9225).
 * y: 0.1528 maps (after the 1.06x overscale) exactly to `BEAM_Y = 95`,
 *    i.e. just beneath the painted marigold collar on each pole.
 */
const LEFT_POLE_NORM = { x: 0.08, y: 0.1528 };
const RIGHT_POLE_NORM = { x: 0.9225, y: 0.1528 };

/** Centered overscale that trims painted edges so tiles/borders never show. */
const BG_OVERSCALE = 1.06;

interface CoverRect {
  drawX: number;
  drawY: number;
  drawW: number;
  drawH: number;
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

interface AmbientPetal {
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  color: string;
}

/** Small deterministic PRNG so the baked patch looks identical every load. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Renders the painted sunlit South Indian festival courtyard background
 * (`/assets/courtyard-bg.jpg`) using a centered 1.06x overscaled cover-fit,
 * welds the two rotating wooden pulley wheels onto the painted pole tops
 * through that exact same rect, draws taut vibrating pulley ropes, and
 * animates drifting sunlit dust motes and marigold petals.
 */
export class CourtyardRenderer {
  private bgSource: CanvasImageSource | null = null;
  private bgWidth = 16;
  private bgHeight = 9;
  private bgLoaded = false;
  private bgFailed = false;
  private readonly dustMotes: DustMote[] = [];
  private readonly petals: AmbientPetal[] = [];
  private lastTime = 0;

  constructor(imagePath = '/assets/courtyard-bg.jpg') {
    this.loadBackgroundImage(imagePath);
    this.seedAmbientParticles();
  }

  private loadBackgroundImage(path: string): void {
    const img = new Image();
    img.onload = () => {
      this.bgSource = this.bakeBackground(img);
      this.bgWidth = img.naturalWidth;
      this.bgHeight = img.naturalHeight;
      this.bgLoaded = true;
    };
    img.onerror = () => {
      this.bgFailed = true;
    };
    img.src = path;
  }

  /**
   * Bakes the painting into an offscreen canvas (max 1920px wide) and covers
   * the baked-in corner sparkle watermark with a painted marigold offering heap
   * so it can never show up on the title, spin intro, or celebration frames.
   */
  private bakeBackground(img: HTMLImageElement): CanvasImageSource {
    const scale = Math.min(1, 1920 / img.naturalWidth);
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d');
    if (!g) return img;

    g.drawImage(img, 0, 0, w, h);
    this.paintMarigoldOffering(g, w * 0.9585, h * 0.922, w / 1920);
    return canvas;
  }

  private paintMarigoldOffering(
    g: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    u: number
  ): void {
    const rnd = mulberry32(11);

    // Contact shadow under the heap.
    g.fillStyle = 'rgba(70, 28, 10, 0.5)';
    g.beginPath();
    g.ellipse(cx, cy + 34 * u, 78 * u, 20 * u, 0, 0, Math.PI * 2);
    g.fill();

    // Mango leaves peeking out around the heap.
    for (let i = 0; i < 16; i += 1) {
      const a = rnd() * Math.PI * 2;
      const dist = (34 + rnd() * 34) * u;
      g.save();
      g.translate(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist * 0.62);
      g.rotate(a);
      g.fillStyle = i % 2 === 0 ? '#3f6212' : '#4d7c0f';
      g.beginPath();
      g.ellipse(0, 0, 20 * u, 7 * u, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // Marigold blossoms sorted back-to-front.
    const blossoms: { x: number; y: number; r: number; c: string }[] = [];
    const palette = ['#f97316', '#fb923c', '#facc15', '#f59e0b', '#ea580c'];
    for (let i = 0; i < 46; i += 1) {
      const a = rnd() * Math.PI * 2;
      const rad = Math.sqrt(rnd());
      blossoms.push({
        x: cx + Math.cos(a) * rad * 60 * u,
        y: cy + Math.sin(a) * rad * 42 * u - (1 - rad) * 10 * u,
        r: (11 + rnd() * 7) * u,
        c: palette[Math.floor(rnd() * palette.length)],
      });
    }
    blossoms.sort((a, b) => a.y - b.y);
    for (const b of blossoms) {
      g.fillStyle = b.c;
      for (let p = 0; p < 8; p += 1) {
        const pa = (p / 8) * Math.PI * 2;
        g.beginPath();
        g.arc(b.x + Math.cos(pa) * b.r * 0.55, b.y + Math.sin(pa) * b.r * 0.55, b.r * 0.5, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#b45309';
      g.beginPath();
      g.arc(b.x, b.y, b.r * 0.3, 0, Math.PI * 2);
      g.fill();
    }
  }

  private seedAmbientParticles(): void {
    for (let i = 0; i < 28; i += 1) {
      this.dustMotes.push({
        x: Math.random() * WORLD_WIDTH,
        y: 60 + Math.random() * (WORLD_HEIGHT - 120),
        r: 1.2 + Math.random() * 2.2,
        vx: 8 + Math.random() * 14,
        vy: -4 + Math.random() * 8,
        alpha: 0.18 + Math.random() * 0.32,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const petalColors = ['#f97316', '#fb923c', '#facc15', '#f59e0b'];
    for (let i = 0; i < 14; i += 1) {
      this.petals.push({
        x: Math.random() * WORLD_WIDTH,
        y: Math.random() * WORLD_HEIGHT,
        size: 4 + Math.random() * 4.5,
        vx: 22 + Math.random() * 34,
        vy: 18 + Math.random() * 26,
        rot: Math.random() * Math.PI * 2,
        vRot: -1.8 + Math.random() * 3.6,
        color: petalColors[i % petalColors.length],
      });
    }
  }

  /** Centered cover-fit rect with `BG_OVERSCALE`; poles are mapped through this. */
  private getCoverRect(): CoverRect {
    const scale =
      Math.max(WORLD_WIDTH / this.bgWidth, WORLD_HEIGHT / this.bgHeight) * BG_OVERSCALE;
    const drawW = this.bgWidth * scale;
    const drawH = this.bgHeight * scale;
    return {
      drawX: (WORLD_WIDTH - drawW) * 0.5,
      drawY: (WORLD_HEIGHT - drawH) * 0.5,
      drawW,
      drawH,
    };
  }

  /** Converts normalized image coordinates `(0..1, 0..1)` into world coords. */
  private normToWorld(nx: number, ny: number, rect: CoverRect) {
    return {
      x: rect.drawX + nx * rect.drawW,
      y: rect.drawY + ny * rect.drawH,
    };
  }

  /**
   * Renders background courtyard, pole-welded pulleys, ropes, and ambient motes.
   * (The spin-intro camera pan is applied by the caller via `getSpinPanX`.)
   */
  public renderBackground(ctx: CanvasRenderingContext2D, state: GameState): void {
    const dt =
      this.lastTime === 0
        ? 0.016
        : Math.min(0.05, Math.max(0, state.elapsedTime - this.lastTime));
    this.lastTime = state.elapsedTime;

    const cover = this.getCoverRect();
    const leftPole = this.normToWorld(LEFT_POLE_NORM.x, LEFT_POLE_NORM.y, cover);
    const rightPole = this.normToWorld(RIGHT_POLE_NORM.x, RIGHT_POLE_NORM.y, cover);

    ctx.save();

    this.drawBackdrop(ctx, cover, state);
    this.drawSunRays(ctx, state.elapsedTime);
    this.updateAndDrawAmbient(ctx, state, dt);

    if (state.roundConfig.windGustsEnabled && state.windGust.strength > 0.08) {
      this.drawWindStreaks(ctx, state);
    }

    this.drawStrikeZoneLine(ctx, state);
    this.drawRightPullerRope(ctx, rightPole, state);
    this.drawHorizontalRope(ctx, leftPole, rightPole, state);

    for (const pot of state.pots) {
      this.drawPotRopeAndHanger(ctx, pot, BEAM_Y, state.elapsedTime);
    }

    // Two rotating wooden pulley wheels welded directly to the painted pole tops.
    const primaryWheelAngle = state.pots[0]?.pulleyWheelAngle ?? 0;
    const secondaryWheelAngle =
      state.pots[1]?.pulleyWheelAngle ?? -primaryWheelAngle;
    this.drawWoodenPulleyWheel(ctx, leftPole.x, leftPole.y, 16, primaryWheelAngle);
    this.drawWoodenPulleyWheel(ctx, rightPole.x, rightPole.y, 16, secondaryWheelAngle);

    ctx.restore();
  }

  private drawBackdrop(
    ctx: CanvasRenderingContext2D,
    cover: CoverRect,
    state: GameState
  ): void {
    if (this.bgLoaded && this.bgSource && !this.bgFailed) {
      const { drawX, drawY, drawW, drawH } = cover;
      ctx.drawImage(this.bgSource, drawX, drawY, drawW, drawH);

      // Mirror-tile the neighbours during the spin pan so no seam ever shows.
      if (state.phase === 'SPIN_INTRO') {
        ctx.save();
        ctx.translate(drawX, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(this.bgSource, 0, drawY, drawW, drawH);
        ctx.restore();

        ctx.save();
        ctx.translate(drawX + drawW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(this.bgSource, -drawW, drawY, drawW, drawH);
        ctx.restore();
      }

      // Soft warm vignette so foreground pot and particles pop crisply.
      const vig = ctx.createRadialGradient(
        WORLD_WIDTH * 0.5,
        WORLD_HEIGHT * 0.48,
        240,
        WORLD_WIDTH * 0.5,
        WORLD_HEIGHT * 0.5,
        WORLD_WIDTH * 0.72
      );
      vig.addColorStop(0, 'rgba(30, 14, 6, 0)');
      vig.addColorStop(1, 'rgba(20, 9, 4, 0.3)');
      ctx.fillStyle = vig;
      ctx.fillRect(-320, 0, WORLD_WIDTH + 640, WORLD_HEIGHT);
      return;
    }

    this.drawFallbackCourtyard(ctx, state.elapsedTime);
  }

  private drawHorizontalRope(
    ctx: CanvasRenderingContext2D,
    leftPole: { x: number; y: number },
    rightPole: { x: number; y: number },
    state: GameState
  ): void {
    const maxVib = state.pots.reduce((m, p) => Math.max(m, p.ropeVibration), 0);
    const vibOffset = Math.sin(state.elapsedTime * 52) * maxVib * 2.8;
    const midX = (leftPole.x + rightPole.x) * 0.5;
    const midY = (leftPole.y + rightPole.y) * 0.5 + 3 + vibOffset;

    ctx.save();
    ctx.strokeStyle = 'rgba(42, 18, 6, 0.36)';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(leftPole.x, leftPole.y + 3);
    ctx.quadraticCurveTo(midX, midY + 4, rightPole.x, rightPole.y + 3);
    ctx.stroke();

    ctx.strokeStyle = '#d9b574';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(leftPole.x, leftPole.y);
    ctx.quadraticCurveTo(midX, midY, rightPole.x, rightPole.y);
    ctx.stroke();

    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(leftPole.x, leftPole.y - 1);
    ctx.quadraticCurveTo(midX, midY - 1, rightPole.x, rightPole.y - 1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  /** Puller rope hugging the right painted pole down to the unseen rope-puller. */
  private drawRightPullerRope(
    ctx: CanvasRenderingContext2D,
    rightPole: { x: number; y: number },
    state: GameState
  ): void {
    const maxVib = state.pots.reduce((m, p) => Math.max(m, p.ropeVibration), 0);
    const vib = Math.sin(state.elapsedTime * 46) * maxVib * 1.6;
    const ropeX = rightPole.x - 12;
    ctx.save();
    ctx.strokeStyle = 'rgba(42, 18, 6, 0.35)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(ropeX + 1.5, rightPole.y + 12);
    ctx.quadraticCurveTo(ropeX + 1.5 + vib, WORLD_HEIGHT * 0.42, ropeX + 1.5, WORLD_HEIGHT * 0.64);
    ctx.stroke();
    ctx.strokeStyle = '#cbb079';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ropeX, rightPole.y + 12);
    ctx.quadraticCurveTo(ropeX + vib, WORLD_HEIGHT * 0.42, ropeX, WORLD_HEIGHT * 0.64);
    ctx.stroke();
    ctx.restore();
  }

  private drawPotRopeAndHanger(
    ctx: CanvasRenderingContext2D,
    pot: PotEntity,
    ropeY: number,
    elapsedTime: number
  ): void {
    const ax = pot.anchorX;

    ctx.save();
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(ax, ropeY + 4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (!pot.shattered) {
      const potNeckX = pot.x - Math.sin(pot.swayTilt) * (pot.radius * 0.92);
      const potNeckY = pot.y - Math.cos(pot.swayTilt) * (pot.radius * 0.92);

      const vibAmp = pot.ropeVibration * 5.2;
      const midX = (ax + potNeckX) * 0.5;
      const midY = (ropeY + potNeckY) * 0.5;
      const wave = Math.sin(elapsedTime * 58) * vibAmp;

      ctx.strokeStyle = 'rgba(28, 12, 4, 0.35)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(ax + 2, ropeY + 8);
      ctx.quadraticCurveTo(midX + wave + 2, midY, potNeckX + 2, potNeckY);
      ctx.stroke();

      ctx.strokeStyle = pot.isDecoy ? '#cbb68a' : '#e6c88a';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(ax, ropeY + 8);
      ctx.quadraticCurveTo(midX + wave, midY, potNeckX, potNeckY);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawWoodenPulleyWheel(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    angle: number
  ): void {
    ctx.save();
    ctx.translate(x, y);

    // Iron mounting strap wrapped around the painted pole.
    ctx.fillStyle = 'rgba(41, 27, 18, 0.9)';
    ctx.beginPath();
    ctx.roundRect(-9, -radius - 4, 18, radius * 2 + 8, 4);
    ctx.fill();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.rotate(angle);
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(0, 0, radius - 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (radius - 3), Math.sin(a) * (radius - 3));
      ctx.stroke();
    }

    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawStrikeZoneLine(ctx: CanvasRenderingContext2D, state: GameState): void {
    const y = state.strikeZoneMinY;
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([10, 12]);
    ctx.beginPath();
    ctx.moveTo(190, y);
    ctx.lineTo(WORLD_WIDTH - 190, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  private updateAndDrawAmbient(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    dt: number
  ): void {
    const windBoost = state.roundConfig.windGustsEnabled
      ? state.windGust.direction * state.windGust.strength * 180
      : 0;

    ctx.save();
    for (const m of this.dustMotes) {
      m.x += (m.vx + windBoost * 0.4) * dt;
      m.y += (m.vy + Math.sin(state.elapsedTime * 1.4 + m.phase) * 6) * dt;
      if (m.x > WORLD_WIDTH + 20) m.x = -20;
      if (m.x < -20) m.x = WORLD_WIDTH + 20;
      if (m.y < 40) m.y = WORLD_HEIGHT - 80;
      if (m.y > WORLD_HEIGHT - 40) m.y = 60;

      const twinkle = 0.65 + Math.sin(state.elapsedTime * 2.2 + m.phase) * 0.35;
      ctx.fillStyle = `rgba(255, 245, 200, ${m.alpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const p of this.petals) {
      p.x += (p.vx + windBoost * 0.9) * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
      if (p.x > WORLD_WIDTH + 30) p.x = -30;
      if (p.x < -30) p.x = WORLD_WIDTH + 30;
      if (p.y > WORLD_HEIGHT + 20) {
        p.y = -20;
        p.x = Math.random() * WORLD_WIDTH;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawSunRays(ctx: CanvasRenderingContext2D, time: number): void {
    ctx.save();
    const drift = Math.sin(time * 0.25) * 18;
    const grad = ctx.createLinearGradient(160 + drift, 0, 820 + drift, WORLD_HEIGHT);
    grad.addColorStop(0, 'rgba(255, 240, 180, 0.12)');
    grad.addColorStop(0.55, 'rgba(255, 224, 145, 0.04)');
    grad.addColorStop(1, 'rgba(255, 224, 145, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(80 + drift, 0);
    ctx.lineTo(390 + drift, 0);
    ctx.lineTo(960 + drift, WORLD_HEIGHT);
    ctx.lineTo(440 + drift, WORLD_HEIGHT);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawWindStreaks(ctx: CanvasRenderingContext2D, state: GameState): void {
    const dir = state.windGust.direction;
    const strength = state.windGust.strength;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 246, 220, ${0.28 * strength})`;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i += 1) {
      const y = 175 + i * 74;
      const baseX =
        (((state.elapsedTime * 440 * dir + i * 240) % (WORLD_WIDTH + 200)) +
          WORLD_WIDTH +
          200) %
          (WORLD_WIDTH + 200) -
        100;
      ctx.beginPath();
      ctx.moveTo(baseX, y);
      ctx.lineTo(baseX + dir * (65 + i * 10), y + 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Warm stylized terracotta fallback if `courtyard-bg.jpg` fails to load. */
  private drawFallbackCourtyard(ctx: CanvasRenderingContext2D, time: number): void {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 390);
    skyGrad.addColorStop(0, '#c2592c');
    skyGrad.addColorStop(0.5, '#e89543');
    skyGrad.addColorStop(1, '#fce6ad');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-320, 0, WORLD_WIDTH + 640, 410);

    const wallGrad = ctx.createLinearGradient(0, 320, 0, 520);
    wallGrad.addColorStop(0, '#c9713f');
    wallGrad.addColorStop(1, '#7c341d');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(-320, 330, WORLD_WIDTH + 640, 210);

    const floorGrad = ctx.createLinearGradient(0, 500, 0, WORLD_HEIGHT);
    floorGrad.addColorStop(0, '#a64d2b');
    floorGrad.addColorStop(1, '#4c1e10');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(-320, 500, WORLD_WIDTH + 640, WORLD_HEIGHT - 490);

    ctx.save();
    ctx.translate(WORLD_WIDTH * 0.5, FLOOR_SHADOW_Y);
    ctx.scale(1, 0.26);
    ctx.strokeStyle = 'rgba(255, 245, 224, 0.28)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 175 + Math.sin(time * 0.5) * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
