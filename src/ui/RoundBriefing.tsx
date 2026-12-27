import type { ReactNode } from 'react';
import { Eye, Play, Radio, Target, VolumeX, Wind, Zap } from 'lucide-react';

interface BriefingBullet {
  icon: ReactNode;
  content: ReactNode;
}

interface BriefingCopy {
  badge: string;
  stage: string;
  headline: string;
  bullets: BriefingBullet[];
}

const BRIEFING_BY_ROUND: Record<1 | 2 | 3, BriefingCopy> = {
  1: {
    badge: 'Round 1 of 3',
    stage: 'Sankranti / Krishnashtami Courtyard',
    headline: 'Get Ready!',
    bullets: [
      {
        icon: <Target className="h-4 w-4" />,
        content: (
          <>
            Aim &amp; break the hanging pot in <strong className="text-[#fff8eb]">3 swings</strong> before the blindfold timer runs out.
          </>
        ),
      },
      {
        icon: <VolumeX className="h-4 w-4" />,
        content: (
          <>
            <strong className="text-[#fff8eb]">Tap lying crowd bubbles</strong> to tune out trolls; trust your friends.
          </>
        ),
      },
      {
        icon: <Eye className="h-4 w-4" />,
        content: (
          <>
            Pulse <strong className="text-[#fff8eb]">Eagle Vision</strong> (<span className="text-[#f4c458]">Shift</span>/<span className="text-[#f4c458]">E</span> or thumb button) for a brief sonar peek.
          </>
        ),
      },
    ],
  },
  2: {
    badge: 'Round 2 of 3',
    stage: 'Pongal Village Square',
    headline: 'Get Ready!',
    bullets: [
      {
        icon: <Zap className="h-4 w-4" />,
        content: (
          <>
            <strong className="text-[#fff8eb]">Faster pulley yanks</strong> and trickier neighborhood decoys.
          </>
        ),
      },
      {
        icon: <Radio className="h-4 w-4" />,
        content: (
          <>
            Watch the <strong className="text-[#fff8eb]">Top-Rope Radar</strong> and listen for the rope creak before swinging.
          </>
        ),
      },
    ],
  },
  3: {
    badge: 'Round 3 of 3',
    stage: 'Onam Grand Finale',
    headline: 'Get Ready!',
    bullets: [
      {
        icon: <Wind className="h-4 w-4" />,
        content: (
          <>
            <strong className="text-[#fff8eb]">Two pots hang overhead</strong>: one true prize pot and one hollow decoy, plus live wind gusts.
          </>
        ),
      },
      {
        icon: <Eye className="h-4 w-4" />,
        content: (
          <>
            Use <strong className="text-[#fff8eb]">Eagle Vision</strong> to spot the <strong className="text-[#f4c458]">Gold True Pot</strong> vs. the <strong className="text-stone-300">Cold-Grey Decoy</strong>.
          </>
        ),
      },
    ],
  },
};

interface RoundBriefingProps {
  roundNumber: 1 | 2 | 3;
  showBackdropImage?: boolean;
  onStartRound: () => void;
}

/**
 * Compact warm teak & Kasavu brass pre-round briefing overlay displayed over
 * the sunlit courtyard before the blindfold spin begins.
 */
export function RoundBriefing({
  roundNumber,
  showBackdropImage = false,
  onStartRound,
}: RoundBriefingProps) {
  const copy = BRIEFING_BY_ROUND[roundNumber];

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center overflow-hidden p-2.5 sm:p-5"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {/* Full courtyard backdrop for mobile portrait so the modal fills 100dvh cleanly */}
      {showBackdropImage && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src="/assets/courtyard-bg.jpg"
            alt=""
            className="h-full w-full origin-center scale-[1.06] object-cover"
          />
        </div>
      )}

      {/* Subtle warm dark scrim keeping the sunlit courtyard readable behind the card */}
      <div
        className={`pointer-events-none absolute inset-0 ${
          showBackdropImage ? 'bg-[#160903]/52' : 'bg-[#160903]/42'
        }`}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="round-briefing-title"
        className="teak-card relative z-10 max-h-[94dvh] w-full max-w-md overflow-y-auto rounded-2xl px-5 py-4 text-left sm:px-6 sm:py-5 [@media(max-height:500px)]:py-3.5"
      >
        <div className="flex flex-col items-start">
          <span className="inline-flex items-center rounded-full border border-[#f4c458]/45 bg-[#f4c458]/12 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#f4c458]">
            {copy.badge}
          </span>

          <h2
            id="round-briefing-title"
            className="font-display mt-2 text-2xl font-black tracking-tight text-[#fff8eb] sm:text-3xl [@media(max-height:500px)]:mt-1 [@media(max-height:500px)]:text-2xl"
          >
            {copy.headline}
          </h2>

          <p className="mt-0.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#f4c458]/90">
            {copy.stage}
          </p>
        </div>

        <div className="my-3 h-px w-full bg-gradient-to-r from-transparent via-[#f4c458]/40 to-transparent sm:my-3.5 [@media(max-height:500px)]:my-2" />

        <ul className="space-y-2 sm:space-y-2.5 [@media(max-height:500px)]:space-y-1.5">
          {copy.bullets.map((bullet, idx) => (
            <li key={idx} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#f4c458]/30 bg-[#f4c458]/12 text-[#f4c458]">
                {bullet.icon}
              </span>
              <span className="text-xs leading-snug text-[#ffefd4]/95 sm:text-sm">
                {bullet.content}
              </span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onStartRound}
          className="arcade-cta mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-extrabold uppercase tracking-[0.1em] transition sm:mt-5 sm:py-3.5 sm:text-base [@media(max-height:500px)]:mt-3 [@media(max-height:500px)]:py-2.5"
        >
          <Play className="h-4 w-4 fill-[#fff8eb]" />
          Start Round {roundNumber}
        </button>

        <p className="mt-2 hidden text-center text-[11px] text-[#f4c458]/65 sm:block [@media(max-height:500px)]:hidden">
          Press Enter or Space to start
        </p>
      </div>
    </div>
  );
}
