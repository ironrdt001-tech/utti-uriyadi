import {
  WORLD_HEIGHT,
  type GameState,
} from '../engine/types';

/**
 * Renders the bottom-anchored bamboo stick tracking the player's horizontal
 * stance with a snappy 120ms upward swing animation and motion smear.
 * Drawn ABOVE the blindfold with a warm-gold glow so stance and swing arc are
 * always crisp and readable against the dark woven cloth.
 */
export class StickRenderer {
  /** Renders the bamboo stick, glowing stance reticle, and swing smear. */
  public renderStick(ctx: CanvasRenderingContext2D, state: GameState): void {
    const { stick, strikeZoneMinY } = state;
    const x = stick.stanceX;
    const baseY = WORLD_HEIGHT - 16;
    const playing = state.phase === 'PLAYING';

    // Faint vertical stance guide so the player always feels where they stand.
    if (playing) {
      ctx.save();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 9]);
      ctx.beginPath();
      ctx.moveTo(x, baseY - 190);
      ctx.lineTo(x, strikeZoneMinY - 12);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const p = stick.isSwinging ? stick.swingProgress : 0;
    const thrust = Math.sin(p * Math.PI);
    const tipY = stick.isSwinging
      ? baseY - 155 - thrust * (baseY - strikeZoneMinY + 25)
      : baseY - 165;
    const tilt = stick.isSwinging
      ? -0.26 + thrust * 0.34
      : -0.06 + Math.sin(state.elapsedTime * 2.2) * 0.015;

    ctx.save();

    // Glowing warm-gold stance reticle on the ground.
    const onCooldown = stick.cooldownTimer > 0;
    ctx.shadowColor = onCooldown ? '#f87171' : '#fbbf24';
    ctx.shadowBlur = 14;
    ctx.fillStyle = onCooldown ? 'rgba(248, 113, 113, 0.28)' : 'rgba(251, 191, 36, 0.4)';
    ctx.beginPath();
    ctx.ellipse(x, baseY + 2, 38, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = onCooldown ? 'rgba(252, 165, 165, 0.95)' : 'rgba(253, 224, 71, 1)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Swing motion smear.
    if (stick.isSwinging && thrust > 0.12) {
      ctx.save();
      const smearGrad = ctx.createLinearGradient(x, tipY, x, baseY - 110);
      smearGrad.addColorStop(0, `rgba(254, 240, 138, ${0.85 * thrust})`);
      smearGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.strokeStyle = smearGrad;
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 20;
      ctx.lineWidth = 28 * thrust;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 16 * thrust, baseY - 135);
      ctx.lineTo(x + 6 * thrust, tipY);
      ctx.stroke();
      ctx.restore();
    }

    // Bamboo shaft with a bright rim-light so it reads against dark cloth.
    ctx.translate(x, baseY);
    ctx.rotate(tilt);

    const stickLength = baseY - tipY;
    ctx.shadowColor = 'rgba(253, 224, 71, 0.85)';
    ctx.shadowBlur = 16;

    const shaftGrad = ctx.createLinearGradient(-7, 0, 7, 0);
    shaftGrad.addColorStop(0, '#a16207');
    shaftGrad.addColorStop(0.35, '#fde047');
    shaftGrad.addColorStop(0.7, '#eab308');
    shaftGrad.addColorStop(1, '#854d0e');
    ctx.fillStyle = shaftGrad;
    ctx.beginPath();
    ctx.roundRect(-6.5, -stickLength, 13, stickLength, 6);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.9)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Bamboo node rings.
    ctx.fillStyle = '#5c2d0c';
    for (let ny = -42; ny > -stickLength + 16; ny -= 46) {
      ctx.fillRect(-7.5, ny, 15, 4);
      ctx.fillStyle = 'rgba(254, 249, 195, 0.5)';
      ctx.fillRect(-6.5, ny - 2, 13, 2);
      ctx.fillStyle = '#5c2d0c';
    }

    // Festive crimson & gold grip wrap.
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(-8, -56, 16, 48, 4);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    for (let gy = -50; gy <= -18; gy += 10) {
      ctx.beginPath();
      ctx.moveTo(-8, gy);
      ctx.lineTo(8, gy + 4);
      ctx.stroke();
    }

    // Glowing tip cap.
    ctx.shadowColor = '#fde047';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(0, -stickLength + 2, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
