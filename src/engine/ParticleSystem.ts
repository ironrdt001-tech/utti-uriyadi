import {
  FLOOR_SHADOW_Y,
  type Particle,
} from './types';

const GRAVITY = 940;
const STRAW_GRAVITY = 210;
const DUST_GRAVITY = -35;

/** Returns a random float between `min` and `max`. */
function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/** Picks a random element from a readonly array. */
function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/**
 * Pure TypeScript particle simulation for True Pot shatter celebrations
 * (terracotta shards, turmeric splashes, curd blobs, spinning gold coins)
 * and Round 3 Hollow Decoy straw/dust bursts.
 *
 * Contains ZERO React imports.
 */
export class ParticleSystem {
  public particles: Particle[] = [];

  /** Clears all active particles when resetting or starting a round. */
  public clear(): void {
    this.particles.length = 0;
  }

  /**
   * Emits a lush celebratory explosion (~90 particles) when the True Clay
   * Pot breaks: angular terracotta shards, bright yellow turmeric drops,
   * creamy curd blobs, and spinning gold coins with gravity & floor bounce.
   */
  public spawnTruePotShatter(x: number, y: number): void {
    const shardColors = ['#c2410c', '#ea580c', '#9a3412', '#d97706', '#fff7ed'];
    const turmericColors = ['#facc15', '#eab308', '#fde047', '#f59e0b'];
    const curdColors = ['#ffffff', '#fffbeb', '#fef3c7'];
    const coinColors = ['#fbbf24', '#fde047', '#f59e0b'];

    // Terracotta shards.
    for (let i = 0; i < 26; i += 1) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(180, 560);
      this.particles.push({
        x: x + rand(-18, 18),
        y: y + rand(-18, 18),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(140, 320),
        size: rand(7, 17),
        rotation: rand(0, Math.PI * 2),
        vRot: rand(-12, 12),
        color: pick(shardColors),
        alpha: 1,
        life: rand(1.4, 2.5),
        maxLife: 2.5,
        kind: 'terracotta_shard',
        bounced: false,
        grounded: false,
        spinPhase: 0,
        spinSpeed: 0,
      });
    }

    // Bright yellow turmeric liquid droplets.
    for (let i = 0; i < 24; i += 1) {
      const angle = rand(-Math.PI, Math.PI);
      const speed = rand(140, 480);
      this.particles.push({
        x: x + rand(-12, 12),
        y: y + rand(-12, 12),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(110, 260),
        size: rand(5, 13),
        rotation: 0,
        vRot: 0,
        color: pick(turmericColors),
        alpha: 1,
        life: rand(1.2, 2.4),
        maxLife: 2.4,
        kind: 'turmeric_drop',
        bounced: false,
        grounded: false,
        spinPhase: 0,
        spinSpeed: 0,
      });
    }

    // White curd blobs.
    for (let i = 0; i < 18; i += 1) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(110, 390);
      this.particles.push({
        x: x + rand(-14, 14),
        y: y + rand(-10, 14),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(90, 240),
        size: rand(6, 14),
        rotation: 0,
        vRot: 0,
        color: pick(curdColors),
        alpha: 0.96,
        life: rand(1.3, 2.5),
        maxLife: 2.5,
        kind: 'curd_blob',
        bounced: false,
        grounded: false,
        spinPhase: 0,
        spinSpeed: 0,
      });
    }

    // Spinning gold coins.
    for (let i = 0; i < 22; i += 1) {
      const angle = rand(-Math.PI * 0.92, -Math.PI * 0.08);
      const speed = rand(140, 440);
      this.particles.push({
        x: x + rand(-10, 10),
        y: y + rand(-10, 10),
        vx: Math.cos(angle) * speed * rand(0.85, 1.35),
        vy: Math.sin(angle) * speed - rand(80, 210),
        size: rand(7.5, 11),
        rotation: rand(-0.4, 0.4),
        vRot: rand(-4, 4),
        color: pick(coinColors),
        alpha: 1,
        life: rand(1.8, 3.0),
        maxLife: 3.0,
        kind: 'gold_coin',
        bounced: false,
        grounded: false,
        spinPhase: rand(0, Math.PI * 2),
        spinSpeed: rand(11, 20),
      });
    }
  }

  /**
   * Emits dry tumbling straw wisps and pale ash dust when the player strikes
   * the Round 3 Hollow Decoy Pot.
   */
  public spawnDecoyStrawBurst(x: number, y: number): void {
    const strawColors = ['#d6b47c', '#eab308', '#bfa065', '#9c8356'];
    const dustColors = ['#e7e5e4', '#d6d3d1', '#cbd5e1'];

    for (let i = 0; i < 32; i += 1) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(110, 340);
      this.particles.push({
        x: x + rand(-20, 20),
        y: y + rand(-18, 18),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(60, 160),
        size: rand(14, 28),
        rotation: rand(0, Math.PI * 2),
        vRot: rand(-8, 8),
        color: pick(strawColors),
        alpha: 1,
        life: rand(0.9, 1.65),
        maxLife: 1.65,
        kind: 'straw',
        bounced: false,
        grounded: false,
        spinPhase: 0,
        spinSpeed: 0,
      });
    }

    for (let i = 0; i < 14; i += 1) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(40, 175);
      this.particles.push({
        x: x + rand(-18, 18),
        y: y + rand(-18, 18),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        size: rand(18, 36),
        rotation: 0,
        vRot: 0,
        color: pick(dustColors),
        alpha: 0.65,
        life: rand(0.55, 1.05),
        maxLife: 1.05,
        kind: 'dust',
        bounced: false,
        grounded: false,
        spinPhase: 0,
        spinSpeed: 0,
      });
    }
  }

  /** Steps gravity, drag, rotation, spin, and courtyard floor bounce physics. */
  public update(dt: number): void {
    const floorY = FLOOR_SHADOW_Y + rand(-6, 6);

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      if (p.kind === 'dust') {
        p.vx *= 1 - Math.min(1, dt * 3.2);
        p.vy = p.vy * (1 - Math.min(1, dt * 2.5)) + DUST_GRAVITY * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.size += dt * 36;
        p.alpha = Math.max(0, (p.life / p.maxLife) * 0.58);
        continue;
      }

      if (p.grounded) {
        p.vx *= 1 - Math.min(1, dt * 7);
        p.x += p.vx * dt;
        p.alpha = Math.max(0, Math.min(1, p.life / 0.55));
        continue;
      }

      const gravity = p.kind === 'straw' ? STRAW_GRAVITY : GRAVITY;
      p.vy += gravity * dt;

      if (p.kind === 'straw') {
        // Dry straw flutters gently through the air.
        p.vx *= 1 - Math.min(1, dt * 2.2);
        p.vx += Math.sin(p.life * 10 + p.rotation) * 28 * dt;
      } else {
        p.vx *= 1 - Math.min(1, dt * 0.55);
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;
      p.spinPhase += p.spinSpeed * dt;

      // Ground bounce / splatter collision at courtyard floor.
      if (p.y >= floorY) {
        p.y = floorY;
        if (p.kind === 'turmeric_drop' || p.kind === 'curd_blob') {
          p.grounded = true;
          p.vy = 0;
          p.vx *= 0.25;
        } else if (p.kind === 'gold_coin') {
          p.vy = -Math.abs(p.vy) * (p.bounced ? 0.34 : 0.56);
          p.vx *= 0.72;
          p.bounced = true;
          if (Math.abs(p.vy) < 42) {
            p.grounded = true;
            p.vy = 0;
          }
        } else if (p.kind === 'terracotta_shard') {
          p.vy = -Math.abs(p.vy) * (p.bounced ? 0.22 : 0.44);
          p.vx *= 0.62;
          p.vRot *= 0.45;
          p.bounced = true;
          if (Math.abs(p.vy) < 48) {
            p.grounded = true;
            p.vy = 0;
          }
        } else if (p.kind === 'straw') {
          p.grounded = true;
          p.vy = 0;
          p.vx *= 0.2;
        }
      }

      p.alpha = Math.max(0, Math.min(1, p.life / 0.48));
    }
  }
}
