import {
  BEAM_Y,
  HIGH_ROPE_LENGTH,
  LOW_ROPE_LENGTH,
  WORLD_WIDTH,
  type MissReason,
  type PotEntity,
  type PotSnapshot,
  type RoundConfig,
  type SwingHitResult,
  type WindGustState,
} from './types';

const PULLEY_WHEEL_RADIUS = 16;
const TRUE_POT_RADIUS = 38;
const DECOY_POT_RADIUS = 36;
const HORIZONTAL_HIT_PADDING = 32;
const HIGH_MISS_PADDING = 72;

/** Returns a random float between `min` and `max` inclusive. */
function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Pure TypeScript physics engine governing swinging clay pots, the 4-state
 * pulley rope operator (`LOW_STRIKE_ZONE`, `YANKING_UP`, `HIGH_SAFE_ZONE`,
 * `DROPPING`), Round 3 wind gusts, and bamboo stick arc collision detection.
 *
 * Contains ZERO React imports.
 */
export class PotPhysics {
  /**
   * Spawns the clay pot entities for a round.
   * Rounds 1-2 spawn a single True Pot centered on the overhead beam.
   * Round 3 spawns both a True Pot and a Hollow Decoy Pot with randomized
   * left/right anchor positions and staggered rhythms.
   */
  public createPotsForRound(config: RoundConfig): PotEntity[] {
    if (!config.hasDecoyPot) {
      const startAngle = randomRange(-0.22, 0.22);
      const startPhase = randomRange(0, Math.PI * 2);
      const pot = this.buildPot({
        id: 'pot-true',
        isDecoy: false,
        anchorX: WORLD_WIDTH * 0.5,
        radius: TRUE_POT_RADIUS,
        ropeLength: LOW_ROPE_LENGTH,
        pendulumPhase: startPhase,
        frequencyMultiplier: 1.0,
        amplitudeMultiplier: 1.0,
        pulleyTimer: randomRange(config.pulleyLowDuration[0], config.pulleyLowDuration[1]),
        initialAngle: startAngle,
      });
      return [pot];
    }

    const swapSides = Math.random() < 0.5;
    const trueAnchorX = swapSides ? 750 : 530;
    const decoyAnchorX = swapSides ? 530 : 750;
    const basePhase = randomRange(0, Math.PI * 2);

    const truePot = this.buildPot({
      id: 'pot-true',
      isDecoy: false,
      anchorX: trueAnchorX,
      radius: TRUE_POT_RADIUS,
      ropeLength: LOW_ROPE_LENGTH - 8,
      pendulumPhase: basePhase,
      frequencyMultiplier: 1.0,
      amplitudeMultiplier: 1.0,
      pulleyTimer: randomRange(config.pulleyLowDuration[0], config.pulleyLowDuration[1]),
      initialAngle: 0,
    });

    const decoyPot = this.buildPot({
      id: 'pot-decoy',
      isDecoy: true,
      anchorX: decoyAnchorX,
      radius: DECOY_POT_RADIUS,
      ropeLength: LOW_ROPE_LENGTH - 24,
      pendulumPhase: basePhase + Math.PI * 0.9,
      frequencyMultiplier: 1.12,
      amplitudeMultiplier: 0.96,
      pulleyTimer: randomRange(
        config.pulleyLowDuration[0] * 0.65,
        config.pulleyLowDuration[1] * 0.85
      ),
      initialAngle: 0,
    });

    // Place decoy slightly offset at spawn so both pots separate cleanly on frame 1.
    this.syncCoordinates(truePot);
    this.syncCoordinates(decoyPot);

    return [truePot, decoyPot];
  }

  /**
   * Advances the courtyard wind gust state (active only in Round 3).
   * Gusts periodically shift direction and smoothly ramp up/down to perturb
   * pendulum speed and equilibrium lean.
   */
  public updateWindGust(wind: WindGustState, config: RoundConfig, dt: number): void {
    if (!config.windGustsEnabled) {
      wind.active = false;
      wind.strength = 0;
      wind.timer = 0;
      return;
    }

    wind.timer -= dt;
    if (wind.timer <= 0) {
      wind.active = !wind.active;
      if (wind.active) {
        wind.direction = Math.random() < 0.5 ? -1 : 1;
        wind.timer = randomRange(2.2, 3.6);
      } else {
        wind.timer = randomRange(3.5, 6.0);
      }
    }

    const targetStrength = wind.active ? 1 : 0;
    const rampRate = wind.active ? 1.8 : 1.4;
    wind.strength += (targetStrength - wind.strength) * Math.min(1, dt * rampRate);
  }

  /**
   * Steps pendulum swing physics and the 4-state pulley rope machine for every
   * unshattered pot in the scene.
   */
  public updatePots(
    pots: PotEntity[],
    config: RoundConfig,
    wind: WindGustState,
    dt: number
  ): void {
    for (const pot of pots) {
      if (pot.shattered) continue;

      const prevX = pot.x;
      const prevY = pot.y;
      const prevRopeLength = pot.ropeLength;

      this.stepPulleyStateMachine(pot, config, dt);

      // Rotate pulley wheel proportionally to vertical rope travel.
      const ropeDelta = pot.ropeLength - prevRopeLength;
      pot.pulleyWheelAngle += ropeDelta / PULLEY_WHEEL_RADIUS;

      // Decay rope vibration smoothly back to taut rest.
      pot.ropeVibration = Math.max(0, pot.ropeVibration - dt * 2.2);

      // Shorter ropes swing slightly faster for authentic pendulum feel.
      const lengthFactor = Math.sqrt(LOW_ROPE_LENGTH / Math.max(130, pot.ropeLength));
      const windSpeedBoost = config.windGustsEnabled ? 1 + wind.strength * 0.28 : 1;
      const angularSpeed =
        config.pendulumFrequency * pot.frequencyMultiplier * lengthFactor * windSpeedBoost;

      pot.pendulumPhase += angularSpeed * dt;

      const windBias = config.windGustsEnabled ? wind.direction * wind.strength * 0.17 : 0;
      const effectiveAmplitude =
        config.pendulumAmplitude * pot.amplitudeMultiplier * (1 + wind.strength * 0.12);
      const harmonicX = Math.sin(pot.pendulumPhase) * effectiveAmplitude;
      const microDrift = Math.sin(pot.pendulumPhase * 2.0 + 0.6) * 0.035;

      // Clamp maximum angle so pots remain inside playable courtyard margins.
      const rawAngle = harmonicX + microDrift + windBias;
      pot.angle = Math.max(-0.92, Math.min(0.92, rawAngle));

      this.syncCoordinates(pot);

      if (dt > 0) {
        pot.vx = (pot.x - prevX) / dt;
        pot.vy = (pot.y - prevY) / dt;
      }

      // Subtle trailing tilt sells the weight of the hanging clay vessel.
      const targetTilt = Math.max(-0.28, Math.min(0.28, pot.angle * 0.45 - pot.vx * 0.00022));
      pot.swayTilt += (targetTilt - pot.swayTilt) * Math.min(1, dt * 10);
    }
  }

  /**
   * Evaluates a bamboo stick upward swing at `stanceX` against all active pots.
   *
   * Strike Zone rule: pots above `strikeZoneMinY` cannot be struck even if
   * horizontally aligned — the player whiffs underneath (`TOO_HIGH`).
   */
  public checkStickCollision(
    stanceX: number,
    pots: PotEntity[],
    strikeZoneMinY: number
  ): SwingHitResult {
    const truePot = pots.find((p) => !p.isDecoy) ?? pots[0];
    const trueSnapshot = this.createSnapshot(truePot);

    // Check True Pot first when aligned and inside the Lower Strike Zone.
    if (truePot && !truePot.shattered) {
      const dxTrue = Math.abs(stanceX - truePot.x);
      const inStrikeZone = truePot.y >= strikeZoneMinY;
      if (inStrikeZone && dxTrue <= truePot.radius + HORIZONTAL_HIT_PADDING) {
        return {
          hit: true,
          hitDecoy: false,
          missReason: null,
          potSnapshot: trueSnapshot,
        };
      }
    }

    // Check Hollow Decoy Pot (Round 3).
    const decoyPot = pots.find((p) => p.isDecoy && !p.shattered);
    if (decoyPot) {
      const dxDecoy = Math.abs(stanceX - decoyPot.x);
      const decoyInStrikeZone = decoyPot.y >= strikeZoneMinY;
      if (decoyInStrikeZone && dxDecoy <= decoyPot.radius + HORIZONTAL_HIT_PADDING) {
        return {
          hit: false,
          hitDecoy: true,
          missReason: null,
          potSnapshot: trueSnapshot,
        };
      }
    }

    // Otherwise compute the clearest directional miss reason relative to the True Pot.
    let missReason: MissReason = null;
    if (truePot) {
      const dx = stanceX - truePot.x;
      if (truePot.y < strikeZoneMinY && Math.abs(dx) <= truePot.radius + HIGH_MISS_PADDING) {
        missReason = 'TOO_HIGH';
      } else if (dx < 0) {
        missReason = 'LEFT';
      } else {
        missReason = 'RIGHT';
      }
    }

    return {
      hit: false,
      hitDecoy: false,
      missReason,
      potSnapshot: trueSnapshot,
    };
  }

  /** Creates a read-only spatial snapshot of a pot entity. */
  public createSnapshot(pot: PotEntity): PotSnapshot {
    return {
      x: pot.x,
      y: pot.y,
      radius: pot.radius,
      swayTilt: pot.swayTilt,
      isDecoy: pot.isDecoy,
      pulleyPhase: pot.pulleyPhase,
    };
  }

  private buildPot(params: {
    id: string;
    isDecoy: boolean;
    anchorX: number;
    radius: number;
    ropeLength: number;
    pendulumPhase: number;
    frequencyMultiplier: number;
    amplitudeMultiplier: number;
    pulleyTimer: number;
    initialAngle: number;
  }): PotEntity {
    const pot: PotEntity = {
      id: params.id,
      isDecoy: params.isDecoy,
      anchorX: params.anchorX,
      x: params.anchorX,
      y: BEAM_Y + params.ropeLength,
      vx: 0,
      vy: 0,
      radius: params.radius,
      angle: params.initialAngle,
      pendulumPhase: params.pendulumPhase,
      frequencyMultiplier: params.frequencyMultiplier,
      amplitudeMultiplier: params.amplitudeMultiplier,
      ropeLength: params.ropeLength,
      targetRopeLength: params.ropeLength,
      pulleyPhase: 'LOW_STRIKE_ZONE',
      pulleyTimer: params.pulleyTimer,
      pulleyWheelAngle: 0,
      ropeVibration: 0,
      swayTilt: 0,
      shattered: false,
    };
    this.syncCoordinates(pot);
    return pot;
  }

  private syncCoordinates(pot: PotEntity): void {
    pot.x = pot.anchorX + Math.sin(pot.angle) * pot.ropeLength;
    pot.y = BEAM_Y + Math.cos(pot.angle) * pot.ropeLength;
  }

  private stepPulleyStateMachine(pot: PotEntity, config: RoundConfig, dt: number): void {
    switch (pot.pulleyPhase) {
      case 'LOW_STRIKE_ZONE': {
        pot.pulleyTimer -= dt;
        // Subtle anticipation dip wiggle when low.
        if (pot.pulleyTimer <= 0) {
          pot.pulleyPhase = 'YANKING_UP';
          pot.targetRopeLength = HIGH_ROPE_LENGTH + randomRange(-12, 26);
          pot.ropeVibration = 1.0;
        }
        break;
      }
      case 'YANKING_UP': {
        pot.ropeLength = Math.max(
          pot.targetRopeLength,
          pot.ropeLength - config.pulleyYankSpeed * dt
        );
        pot.ropeVibration = Math.max(pot.ropeVibration, 0.72);
        if (pot.ropeLength <= pot.targetRopeLength + 0.5) {
          pot.ropeLength = pot.targetRopeLength;
          pot.pulleyPhase = 'HIGH_SAFE_ZONE';
          pot.pulleyTimer = randomRange(
            config.pulleyHighDuration[0],
            config.pulleyHighDuration[1]
          );
          pot.ropeVibration = 0.5;
        }
        break;
      }
      case 'HIGH_SAFE_ZONE': {
        pot.pulleyTimer -= dt;
        if (pot.pulleyTimer <= 0) {
          pot.pulleyPhase = 'DROPPING';
          pot.targetRopeLength = LOW_ROPE_LENGTH + randomRange(-24, 18);
          pot.ropeVibration = 0.65;
        }
        break;
      }
      case 'DROPPING': {
        pot.ropeLength = Math.min(
          pot.targetRopeLength,
          pot.ropeLength + config.pulleyDropSpeed * dt
        );
        pot.ropeVibration = Math.max(pot.ropeVibration, 0.45);
        if (pot.ropeLength >= pot.targetRopeLength - 0.5) {
          pot.ropeLength = pot.targetRopeLength;
          pot.pulleyPhase = 'LOW_STRIKE_ZONE';
          pot.pulleyTimer = randomRange(
            config.pulleyLowDuration[0],
            config.pulleyLowDuration[1]
          );
          pot.ropeVibration = 0.35;
        }
        break;
      }
    }
  }
}
