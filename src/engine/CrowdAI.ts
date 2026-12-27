import { CALLOUT_LINES, FACTIONS_DATA } from '../data/culturalData';
import type {
  CalloutIntent,
  CrowdFaction,
  FactionId,
  PotEntity,
  RoundConfig,
  SpeechCallout,
} from './types';

const CALLOUT_MAX_TTL = 4.2;
const STRIKE_ALIGNMENT_TOLERANCE = 58;
/** Minimum seconds a clicked bubble stays visible so the [TUNED OUT] stamp is readable. */
const TUNED_OUT_MIN_TTL = 2.2;

/** Shuffles a shallow copy of an array using Fisher-Yates. */
function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Pure TypeScript social-deduction crowd manager for the 4 neighborhood
 * factions (16 rotating local voices).
 *
 * Every round secretly designates whole factions as HONEST or TROLLS,
 * emitting contextual directional callouts every ~1.8s relative to the
 * player's stance and the True Pot's position and height.
 *
 * Contains ZERO React imports.
 */
export class CrowdAI {
  private calloutTimer = 0.55;
  private rotationCursor = 0;
  private calloutSeq = 0;

  /**
   * Initializes the 4 neighborhood factions for the upcoming round,
   * randomly assigning Honest vs Troll roles per round config.
   */
  public setupRound(config: RoundConfig): CrowdFaction[] {
    this.calloutTimer = 0.55;
    this.rotationCursor = 0;

    const totalActive = Math.min(
      FACTIONS_DATA.length,
      config.honestFactionCount + config.trollFactionCount
    );

    const shuffledIndices = shuffle(FACTIONS_DATA.map((_, idx) => idx));
    const activeIndices = new Set(shuffledIndices.slice(0, totalActive));
    const trollIndices = new Set(shuffledIndices.slice(0, config.trollFactionCount));

    return FACTIONS_DATA.map((template, idx) => ({
      id: template.id,
      displayName: template.displayName,
      anchorSide: template.anchorSide,
      members: [...template.members],
      memberIndex: Math.floor(Math.random() * template.members.length),
      isActive: activeIndices.has(idx),
      isHonest: !trollIndices.has(idx),
      tunedOut: false,
      accentColor: template.accentColor,
    }));
  }

  /**
   * Expires aged bubbles and emits a fresh contextual callout every
   * `~config.calloutInterval` seconds from rotating active factions.
   * Returns the newly emitted callout (if any) so GameLoop can trigger
   * reactive crowd ripples and subtle audio cues.
   */
  public update(
    dt: number,
    factions: CrowdFaction[],
    callouts: SpeechCallout[],
    stanceX: number,
    truePot: PotEntity | undefined,
    strikeZoneMinY: number,
    config: RoundConfig
  ): SpeechCallout | null {
    // Decrement TTL and prune expired bubbles.
    for (let i = callouts.length - 1; i >= 0; i -= 1) {
      callouts[i].ttl -= dt;
      if (callouts[i].ttl <= 0) {
        callouts.splice(i, 1);
      }
    }

    if (!truePot || truePot.shattered) return null;

    this.calloutTimer -= dt;
    if (this.calloutTimer > 0) return null;

    const jitter = (Math.random() - 0.5) * 0.25;
    this.calloutTimer = Math.max(1.0, config.calloutInterval + jitter);

    const activeFactions = factions.filter((f) => f.isActive);
    if (activeFactions.length === 0) return null;

    const faction = activeFactions[this.rotationCursor % activeFactions.length];
    this.rotationCursor += 1;

    const speakerName = faction.members[faction.memberIndex % faction.members.length];
    faction.memberIndex = (faction.memberIndex + 1) % faction.members.length;

    const trueIntent = this.computeTrueIntent(stanceX, truePot, strikeZoneMinY);
    const spokenIntent = faction.isHonest
      ? trueIntent
      : this.invertIntentForTroll(trueIntent);

    const bank = CALLOUT_LINES[config.flavor][spokenIntent];
    const phrase = bank[Math.floor(Math.random() * bank.length)];

    this.calloutSeq += 1;
    const nextCallout: SpeechCallout = {
      id: `callout-${this.calloutSeq}`,
      factionId: faction.id,
      factionName: faction.displayName,
      speakerName,
      anchorSide: faction.anchorSide,
      intent: spokenIntent,
      emoji: phrase.emoji,
      slang: phrase.slang,
      subtitle: phrase.subtitle,
      isHonest: faction.isHonest,
      tunedOut: faction.tunedOut,
      ttl: faction.tunedOut ? CALLOUT_MAX_TTL * 0.6 : CALLOUT_MAX_TTL,
      maxTtl: faction.tunedOut ? CALLOUT_MAX_TTL * 0.6 : CALLOUT_MAX_TTL,
    };

    // Replace existing bubble from this faction so each corner stays crisp.
    const existingIndex = callouts.findIndex((c) => c.factionId === faction.id);
    if (existingIndex >= 0) {
      callouts[existingIndex] = nextCallout;
    } else {
      callouts.push(nextCallout);
    }

    return nextCallout;
  }

  /**
   * Mutes/tunes out an entire neighborhood faction for the remainder of the
   * round. Immediately stamps any visible bubble from that faction as tuned out.
   */
  public tuneOutFaction(
    factions: CrowdFaction[],
    callouts: SpeechCallout[],
    factionId: FactionId
  ): boolean {
    const faction = factions.find((f) => f.id === factionId);
    if (!faction || !faction.isActive || faction.tunedOut) return false;

    faction.tunedOut = true;
    for (const callout of callouts) {
      if (callout.factionId === factionId) {
        callout.tunedOut = true;
        callout.ttl = Math.max(callout.ttl, TUNED_OUT_MIN_TTL);
        callout.maxTtl = Math.max(callout.maxTtl, callout.ttl);
      }
    }
    return true;
  }

  private computeTrueIntent(
    stanceX: number,
    truePot: PotEntity,
    strikeZoneMinY: number
  ): CalloutIntent {
    const dx = truePot.x - stanceX;
    if (truePot.y < strikeZoneMinY) {
      return 'WAIT_HIGH';
    }
    if (Math.abs(dx) <= STRIKE_ALIGNMENT_TOLERANCE) {
      return 'STRIKE';
    }
    return dx < 0 ? 'LEFT' : 'RIGHT';
  }

  private invertIntentForTroll(trueIntent: CalloutIntent): CalloutIntent {
    switch (trueIntent) {
      case 'LEFT':
        return 'RIGHT';
      case 'RIGHT':
        return 'LEFT';
      case 'WAIT_HIGH':
        return 'STRIKE';
      case 'STRIKE':
        return Math.random() < 0.5 ? 'LEFT' : 'RIGHT';
    }
  }
}
