import type {
  CalloutIntent,
  CrowdAnchorSide,
  FactionId,
  RegionalFlavor,
  RoundConfig,
} from '../engine/types';

/** Static definition of a neighborhood crowd faction. */
export interface FactionTemplate {
  id: FactionId;
  displayName: string;
  anchorSide: CrowdAnchorSide;
  members: string[];
  accentColor: string;
}

/** Regional callout line pairing emoji, local slang, and crisp English tag. */
export interface CalloutPhrase {
  emoji: string;
  slang: string;
  subtitle: string;
}

/**
 * The 4 neighborhood factions with 4 rotating local character names each
 * (16 distinct voices total) as specified in SPEC.md.
 */
export const FACTIONS_DATA: readonly FactionTemplate[] = [
  {
    id: 'colony_elders',
    displayName: 'Colony Elders',
    anchorSide: 'top-left',
    members: ['Thatha', 'Nannamma', 'Rao Garu', 'Ammamma'],
    accentColor: '#f59e0b',
  },
  {
    id: 'akka_squad',
    displayName: 'Akka Squad',
    anchorSide: 'top-right',
    members: ['Divya Akka', 'Kavya', 'Priya', 'Sneha'],
    accentColor: '#fb7185',
  },
  {
    id: 'backbench_cousins',
    displayName: 'Backbench Cousins',
    anchorSide: 'bottom-left',
    members: ['Chintu', 'Bunty', 'Sai', 'Vicky'],
    accentColor: '#38bdf8',
  },
  {
    id: 'street_boys',
    displayName: 'Street Boys',
    anchorSide: 'bottom-right',
    members: ['Kiran', 'Manoj', 'Karthik', 'Arjun'],
    accentColor: '#a3e635',
  },
];

/** Multi-language South Indian banter mapped by round flavor and intent. */
export const CALLOUT_LINES: Record<
  RegionalFlavor,
  Record<CalloutIntent, CalloutPhrase[]>
> = {
  telugu: {
    LEFT: [
      { emoji: '⬅️', slang: 'Leftu raa!', subtitle: '[LEFT]' },
      { emoji: '⬅️', slang: 'Edama vaipu jarugu!', subtitle: '[LEFT]' },
    ],
    RIGHT: [
      { emoji: '➡️', slang: 'Rightu raa!', subtitle: '[RIGHT]' },
      { emoji: '➡️', slang: 'Kudi vaipu vellu!', subtitle: '[RIGHT]' },
    ],
    STRIKE: [
      { emoji: '🎯', slang: 'Ippude kottu raa!', subtitle: '[CENTER — STRIKE!]' },
      { emoji: '🎯', slang: 'Correct ga undi — kottu!', subtitle: '[CENTER — STRIKE!]' },
    ],
    WAIT_HIGH: [
      { emoji: '⬆️', slang: 'Paina undi — aagu!', subtitle: '[TOO HIGH — WAIT!]' },
      { emoji: '⬆️', slang: 'Tadu laagaru, wait!', subtitle: '[TOO HIGH — WAIT!]' },
    ],
  },
  tamil: {
    LEFT: [
      { emoji: '⬅️', slang: 'Idadhu pakkam da!', subtitle: '[LEFT]' },
      { emoji: '⬅️', slang: 'Konjam left po!', subtitle: '[LEFT]' },
    ],
    RIGHT: [
      { emoji: '➡️', slang: 'Valadhu pakkam!', subtitle: '[RIGHT]' },
      { emoji: '➡️', slang: 'Konjam right po!', subtitle: '[RIGHT]' },
    ],
    STRIKE: [
      { emoji: '🎯', slang: 'Ippo adi da!', subtitle: '[CENTER — STRIKE!]' },
      { emoji: '🎯', slang: 'Sariyaa irukku — adi!', subtitle: '[CENTER — STRIKE!]' },
    ],
    WAIT_HIGH: [
      { emoji: '⬆️', slang: 'Mela irukku — nillu!', subtitle: '[TOO HIGH — WAIT!]' },
      { emoji: '⬆️', slang: 'Kayiru mela, wait pannu!', subtitle: '[TOO HIGH — WAIT!]' },
    ],
  },
  malayalam: {
    LEFT: [
      { emoji: '⬅️', slang: 'Idathottu nee!', subtitle: '[LEFT]' },
      { emoji: '⬅️', slang: 'Leftilottu maari!', subtitle: '[LEFT]' },
    ],
    RIGHT: [
      { emoji: '➡️', slang: 'Valathottu nee!', subtitle: '[RIGHT]' },
      { emoji: '➡️', slang: 'Rightilottu maari!', subtitle: '[RIGHT]' },
    ],
    STRIKE: [
      { emoji: '🎯', slang: 'Ippo adikk!', subtitle: '[CENTER — STRIKE!]' },
      { emoji: '🎯', slang: 'Kurey — adicholu!', subtitle: '[CENTER — STRIKE!]' },
    ],
    WAIT_HIGH: [
      { emoji: '⬆️', slang: 'Mukalil aanu — nillu!', subtitle: '[TOO HIGH — WAIT!]' },
      { emoji: '⬆️', slang: 'Ippo venda, kaathirikku!', subtitle: '[TOO HIGH — WAIT!]' },
    ],
  },
};

/** Pan-South Indian celebration callouts triggered on clean True Pot hits. */
export const CELEBRATION_CALLOUTS: readonly string[] = [
  'KEKA HIT!',
  'PODI GETHU!',
  'PWOLI!',
  'BHESH!',
];

export const FLAVOR_CELEBRATION: Record<RegionalFlavor, string> = {
  telugu: 'KEKA HIT!',
  tamil: 'PODI GETHU!',
  malayalam: 'PWOLI!',
};

/** Curated 3-round progression matching SPEC.md. */
export const ROUND_CONFIGS: readonly RoundConfig[] = [
  {
    roundNumber: 1,
    title: 'Sankranti Courtyard',
    festivalName: 'Sankranti / Krishnashtami',
    flavor: 'telugu',
    flavorLabel: 'Telugu Flavor',
    description:
      '1 hanging pot, moderate pendulum swing, gentle pulley dips. 2 Honest factions vs 1 Troll faction.',
    durationSeconds: 30,
    maxSwings: 3,
    maxEagleVision: 3,
    pendulumAmplitude: 0.42,
    pendulumFrequency: 1.35,
    pulleyLowDuration: [3.2, 4.8],
    pulleyHighDuration: [1.6, 2.4],
    pulleyYankSpeed: 210,
    pulleyDropSpeed: 170,
    honestFactionCount: 2,
    trollFactionCount: 1,
    hasDecoyPot: false,
    windGustsEnabled: false,
    turmericPeeksEnabled: false,
    calloutInterval: 1.8,
  },
  {
    roundNumber: 2,
    title: 'Pongal Street Chaos',
    festivalName: 'Pongal',
    flavor: 'tamil',
    flavorLabel: 'Tamil Flavor',
    description:
      'Faster swing and active pulley yanking! 2 Honest vs 2 Troll factions shouting over each other.',
    durationSeconds: 28,
    maxSwings: 3,
    maxEagleVision: 3,
    pendulumAmplitude: 0.56,
    pendulumFrequency: 1.85,
    pulleyLowDuration: [2.0, 3.2],
    pulleyHighDuration: [1.8, 2.8],
    pulleyYankSpeed: 310,
    pulleyDropSpeed: 250,
    honestFactionCount: 2,
    trollFactionCount: 2,
    hasDecoyPot: false,
    windGustsEnabled: false,
    turmericPeeksEnabled: true,
    calloutInterval: 1.7,
  },
  {
    roundNumber: 3,
    title: 'Onam Grand Finale',
    festivalName: 'Onam',
    flavor: 'malayalam',
    flavorLabel: 'Malayalam + Pan-South',
    description:
      'Dual pots (1 True Gold + 1 Hollow Decoy) with courtyard wind gusts! Don’t waste a swing on straw.',
    durationSeconds: 30,
    maxSwings: 3,
    maxEagleVision: 3,
    pendulumAmplitude: 0.52,
    pendulumFrequency: 2.0,
    pulleyLowDuration: [1.8, 3.0],
    pulleyHighDuration: [1.7, 2.7],
    pulleyYankSpeed: 340,
    pulleyDropSpeed: 260,
    honestFactionCount: 2,
    trollFactionCount: 2,
    hasDecoyPot: true,
    windGustsEnabled: true,
    turmericPeeksEnabled: true,
    calloutInterval: 1.65,
  },
];

/** Short heritage summary displayed on the Victory screen end-card. */
export const CULTURAL_HERITAGE_NOTE =
  'Across South India, communities gather in sunlit courtyards during Krishnashtami, Sankranti, Pongal, and Onam for Utti Kottadam / Uriyadi — a joyous game of trust, rhythm, and friendly mischief where blindfolded players swing bamboo sticks at a swinging clay pot while neighbors cheer, tease, and tug the pulley rope.';
