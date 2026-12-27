import {
  BEAM_Y,
  FLOOR_SHADOW_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type GameState,
  type PotEntity,
} from '../engine/types';
import { eagleVisionEnvelope } from './EagleVisionFx';

/**
 * Renders the painted terracotta True Clay Pot with crisp white/gold Kolam
 * motifs, the visually distinct Round 3 Hollow Decoy Pot, height-scaled ground
 * shadows, Eagle Vision gold/grey silhouettes + glowing rope & strike-arc
 * highlights, the Miss Ghost chalk outline (0.5s), the directional hint toast
 * (1.1s), and the `"HOLLOW DECOY!"` flash warning.
 */
export class PotRenderer {
  /** Renders ground shadows and all unshattered pots in sunlit world space. */
  public renderPots(ctx: CanvasRenderingContext2D, state: GameState): void {
    for (const pot of state.pots) {
      if (pot.shattered) continue;
      this.drawGroundShadow(ctx, pot);
      this.drawPot(ctx, pot, false);
    }
  }

  /**
   * Re-renders pots cleanly above the Eagle Vision veil:
   * - True Clay Pot blazes **Gold** (shadowBlur 28 bloom) with a glowing rope
   *   and strike arc.
   * - Round 3 Hollow Decoy Pot glows dull **cold Grey** (no gold bloom).
   */
  public renderEagleVisionPots(ctx: CanvasRenderingContext2D, state: GameState): void {
    const env = eagleVisionEnvelope(state.eagleVision);
    if (env <= 0.001) return;

    ctx.save();
    ctx.globalAlpha = env;

    for (const pot of state.pots) {
      if (pot.shattered) continue;

      const potNeckX = pot.x - Math.sin(pot.swayTilt) * (pot.radius * 0.92);
      const potNeckY = pot.y - Math.cos(pot.swayTilt) * (pot.radius * 0.92);

      // Highlighted rope from the top rope down to the pot neck.
      ctx.save();
      ctx.shadowColor = pot.isDecoy ? '#64748b' : '#facc15';
      ctx.shadowBlur = pot.isDecoy ? 8 : 28;
      ctx.strokeStyle = pot.isDecoy
        ? 'rgba(148, 163, 184, 0.5)'
        : 'rgba(253, 224, 71, 0.98)';
      ctx.lineWidth = pot.isDecoy ? 2.5 : 4.6;
      ctx.beginPath();
      ctx.moveTo(pot.anchorX, BEAM_Y);
      ctx.lineTo(potNeckX, potNeckY);
      ctx.stroke();

      // Strike alignment arc beneath the True Pot.
      if (!pot.isDecoy) {
        const isLow = pot.y >= state.strikeZoneMinY;
        ctx.strokeStyle = isLow
          ? 'rgba(253, 224, 71, 0.95)'
          : 'rgba(251, 146, 60, 0.6)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 7]);
        ctx.beginPath();
        ctx.moveTo(pot.x, pot.y + pot.radius);
        ctx.lineTo(pot.x, WORLD_HEIGHT - 80);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.beginPath();
        ctx.ellipse(pot.x, FLOOR_SHADOW_Y, 46, 13, 0, 0, Math.PI * 2);
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }
      ctx.restore();

      // Pot silhouette with luminous bloom (True = gold, Decoy = faint cold grey).
      ctx.save();
      ctx.shadowColor = pot.isDecoy ? '#64748b' : '#facc15';
      ctx.shadowBlur = pot.isDecoy ? 10 : 28;
      this.drawPot(ctx, pot, true);
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Miss Ghost: bold glowing chalk outline (full alpha for the first 0.35s of
   * its 0.5s life) + a decoupled 1.1s directional hint toast + Decoy flash.
   */
  public renderMissGhost(ctx: CanvasRenderingContext2D, state: GameState): void {
    const ghost = state.missGhost;
    const snap = ghost.potSnapshot;

    if (ghost.active && snap) {
      // Hold full alpha, then fade over the final 0.15s.
      const alpha = ghost.timer > 0.15 ? 1 : Math.max(0, ghost.timer / 0.15);

      ctx.save();
      ctx.translate(snap.x, snap.y);
      ctx.rotate(snap.swayTilt);
      ctx.shadowColor = '#fef08a';
      ctx.shadowBlur = 12;

      ctx.strokeStyle = ghost.hitDecoy
        ? `rgba(251, 146, 60, ${alpha})`
        : `rgba(255, 255, 255, ${alpha})`;
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, snap.radius + 5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, -snap.radius * 0.72, snap.radius * 0.44, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = `rgba(253, 224, 71, ${alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(11, 0);
      ctx.moveTo(0, -11);
      ctx.lineTo(0, 11);
      ctx.stroke();
      ctx.restore();
    }

    // Directional hint toast (lives 1.1s, independent of the chalk outline).
    if (ghost.hintTimer > 0 && snap && ghost.hintText) {
      const hintAlpha = Math.max(0, Math.min(1, ghost.hintTimer / 0.25));
      const pop = Math.min(1, (ghost.hintDuration - ghost.hintTimer) / 0.12);
      const scale = 0.85 + 0.15 * pop;

      ctx.save();
      ctx.font = '800 16px "Outfit", sans-serif';
      const textWidth = ctx.measureText(ghost.hintText).width;
      const boxW = textWidth + 36;
      const boxH = 36;
      const boxY = Math.max(128, snap.y - snap.radius - 58);
      const boxX = Math.max(20, Math.min(WORLD_WIDTH - 20 - boxW, snap.x - boxW * 0.5));
      const cx = boxX + boxW * 0.5;
      const cy = boxY + boxH * 0.5;

      ctx.globalAlpha = hintAlpha;
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);

      ctx.fillStyle = ghost.hitDecoy ? 'rgba(154, 52, 18, 0.96)' : 'rgba(15, 23, 42, 0.95)';
      ctx.strokeStyle = ghost.hitDecoy ? 'rgb(253, 186, 116)' : 'rgb(253, 224, 71)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fffbeb';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ghost.hintText, cx, cy + 1);
      ctx.restore();
    }

    // Bold center flash when Round 3 Hollow Decoy is smashed.
    if (state.decoyFlashTimer > 0) {
      const a = Math.min(1, state.decoyFlashTimer / 0.35);
      ctx.save();
      ctx.font = '900 42px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = `rgba(251, 146, 60, ${a * 0.95})`;
      ctx.strokeStyle = `rgba(41, 18, 6, ${a * 0.9})`;
      ctx.lineWidth = 6;
      ctx.strokeText('HOLLOW DECOY!', WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.38);
      ctx.fillText('HOLLOW DECOY!', WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.38);
      ctx.restore();
    }
  }

  private drawGroundShadow(ctx: CanvasRenderingContext2D, pot: PotEntity): void {
    const heightRatio = Math.max(0.25, Math.min(1, (pot.y - 160) / 360));
    const rx = pot.radius * (0.72 + heightRatio * 0.58);
    const ry = rx * 0.22;
    const alpha = 0.16 + heightRatio * 0.24;

    ctx.save();
    ctx.fillStyle = `rgba(20, 8, 2, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(pot.x, FLOOR_SHADOW_Y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawPot(
    ctx: CanvasRenderingContext2D,
    pot: PotEntity,
    eagleVisionMode: boolean
  ): void {
    const r = pot.radius;

    ctx.save();
    ctx.translate(pot.x, pot.y);
    ctx.rotate(pot.swayTilt);

    if (eagleVisionMode) {
      const glowRadius = pot.isDecoy ? r * 1.75 : r * 2.35;
      const glow = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, glowRadius);
      if (pot.isDecoy) {
        glow.addColorStop(0, 'rgba(148, 163, 184, 0.55)');
        glow.addColorStop(0.55, 'rgba(71, 85, 105, 0.22)');
        glow.addColorStop(1, 'rgba(71, 85, 105, 0)');
      } else {
        glow.addColorStop(0, 'rgba(254, 240, 138, 0.98)');
        glow.addColorStop(0.45, 'rgba(250, 204, 21, 0.62)');
        glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      }
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    const bodyGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.25, r * 0.14, 0, 0, r * 1.15);
    if (eagleVisionMode && !pot.isDecoy) {
      bodyGrad.addColorStop(0, '#fefce8');
      bodyGrad.addColorStop(0.48, '#facc15');
      bodyGrad.addColorStop(1, '#b45309');
    } else if (eagleVisionMode && pot.isDecoy) {
      bodyGrad.addColorStop(0, '#94a3b8');
      bodyGrad.addColorStop(0.55, '#475569');
      bodyGrad.addColorStop(1, '#1e293b');
    } else if (pot.isDecoy) {
      bodyGrad.addColorStop(0, '#d6c2b0');
      bodyGrad.addColorStop(0.55, '#9d816a');
      bodyGrad.addColorStop(1, '#584437');
    } else {
      bodyGrad.addColorStop(0, '#f08b55');
      bodyGrad.addColorStop(0.48, '#c24d25');
      bodyGrad.addColorStop(1, '#6f2310');
    }

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 3, r * 1.02, r * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = eagleVisionMode
      ? pot.isDecoy
        ? '#94a3b8'
        : '#fef08a'
      : pot.isDecoy
        ? '#4c3b30'
        : '#4c180a';
    ctx.lineWidth = eagleVisionMode ? 3 : 2;
    ctx.stroke();

    if (pot.isDecoy) {
      ctx.strokeStyle = eagleVisionMode
        ? 'rgba(203, 213, 225, 0.45)'
        : 'rgba(245, 235, 220, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.ellipse(0, 4, r * 0.98, r * 0.24, 0, 0, Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = eagleVisionMode ? '#0f172a' : '#2e221b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, -14);
      ctx.lineTo(-2, -3);
      ctx.lineTo(-9, 8);
      ctx.lineTo(-3, 21);
      ctx.stroke();
    } else {
      ctx.strokeStyle = eagleVisionMode ? '#fef9c3' : '#fff7ed';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      const teeth = 8;
      for (let i = 0; i <= teeth; i += 1) {
        const t = i / teeth;
        const x = -r * 0.9 + t * (r * 1.8);
        const y = i % 2 === 0 ? -4 : 11;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      for (let i = 0; i < teeth; i += 1) {
        const t = (i + 0.5) / teeth;
        const x = -r * 0.9 + t * (r * 1.8);
        const y = i % 2 === 0 ? 7 : -1;
        ctx.beginPath();
        ctx.arc(x, y, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#fef3c7';
      for (let x = -22; x <= 22; x += 11) {
        ctx.beginPath();
        ctx.arc(x, -16, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = eagleVisionMode
      ? pot.isDecoy
        ? '#475569'
        : '#f59e0b'
      : pot.isDecoy
        ? '#8b725e'
        : '#9a3412';
    ctx.beginPath();
    ctx.roundRect(-r * 0.36, -r * 0.98, r * 0.72, 16, 6);
    ctx.fill();

    ctx.fillStyle = eagleVisionMode
      ? pot.isDecoy
        ? '#64748b'
        : '#fde047'
      : pot.isDecoy
        ? '#b59c84'
        : '#ea580c';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.95, r * 0.44, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = pot.isDecoy ? '#c4af86' : '#f3d9a0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.24, -r * 0.86);
    ctx.quadraticCurveTo(-r * 0.65, 2, -r * 0.16, r * 0.95);
    ctx.moveTo(r * 0.24, -r * 0.86);
    ctx.quadraticCurveTo(r * 0.65, 2, r * 0.16, r * 0.95);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 250, 235, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, -r * 0.28, r * 0.18, r * 0.32, -0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
