import type { GameState, Particle } from '../engine/types';

/**
 * Renders True Pot shatter particles (angular terracotta shards, bright yellow
 * turmeric splatters, white curd blobs, spinning gold coins) and Round 3
 * Hollow Decoy bursts (tumbling dry straw wisps & pale ash dust).
 */
export class ParticleRenderer {
  /** Renders all active particles in sunlit courtyard space. */
  public renderParticles(ctx: CanvasRenderingContext2D, state: GameState): void {
    if (state.particles.length === 0) return;
    ctx.save();
    for (const p of state.particles) {
      this.drawParticle(ctx, p);
    }
    ctx.restore();
  }

  /**
   * Draws straw & dust particles above the blindfold when the player strikes
   * the Round 3 Hollow Decoy Pot while blindfolded.
   */
  public renderDecoyForeground(ctx: CanvasRenderingContext2D, state: GameState): void {
    if (state.phase !== 'PLAYING') return;
    ctx.save();
    for (const p of state.particles) {
      if (p.kind === 'straw' || p.kind === 'dust') {
        this.drawParticle(ctx, p);
      }
    }
    ctx.restore();
  }

  private drawParticle(ctx: CanvasRenderingContext2D, p: Particle): void {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.translate(p.x, p.y);

    switch (p.kind) {
      case 'terracotta_shard': {
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(-p.size * 0.65, -p.size * 0.4);
        ctx.lineTo(p.size * 0.7, -p.size * 0.25);
        ctx.lineTo(p.size * 0.35, p.size * 0.65);
        ctx.lineTo(-p.size * 0.5, p.size * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(67, 20, 7, 0.5)';
        ctx.lineWidth = 1;
        ctx.stroke();
        break;
      }

      case 'turmeric_drop': {
        ctx.fillStyle = p.color;
        if (p.grounded) {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 1.45, p.size * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.68, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 251, 235, 0.45)';
          ctx.beginPath();
          ctx.arc(-p.size * 0.2, -p.size * 0.2, p.size * 0.22, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'curd_blob': {
        ctx.fillStyle = p.color;
        if (p.grounded) {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 1.55, p.size * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.85, p.size * 0.68, 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'gold_coin': {
        const spinWidth = Math.max(0.18, Math.abs(Math.cos(p.spinPhase)));
        ctx.rotate(p.rotation);
        ctx.scale(spinWidth, 1);

        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Glinting highlight.
        ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
        ctx.beginPath();
        ctx.arc(-p.size * 0.28, -p.size * 0.28, p.size * 0.3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'straw': {
        ctx.rotate(p.rotation);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-p.size * 0.5, 0);
        ctx.lineTo(p.size * 0.5, 0);
        ctx.stroke();
        break;
      }

      case 'dust': {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }

    ctx.restore();
  }
}
