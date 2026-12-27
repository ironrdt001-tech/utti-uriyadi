import { useState } from 'react';
import { HelpCircle, Play, Trophy } from 'lucide-react';

interface TitleScreenProps {
  bestScore: number;
  onStart: () => void;
  onShowHelp: () => void;
}

/**
 * Uncluttered cinematic hero splash letting the animated courtyard banner breathe
 * (`/assets/courtyard-title.gif`, falling back gracefully to `/assets/courtyard-bg.jpg`),
 * framed by a subtle Kasavu gold-and-mango-leaf toran hairline along the top edge.
 */
export function TitleScreen({ bestScore, onStart, onShowHelp }: TitleScreenProps) {
  const [bgSrc, setBgSrc] = useState<'gif' | 'jpg' | 'none'>('gif');

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center overflow-hidden p-4 sm:p-6"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Animated courtyard title banner with graceful JPG fallback */}
      {bgSrc !== 'none' && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={bgSrc === 'gif' ? '/assets/courtyard-title.gif' : '/assets/courtyard-bg.jpg'}
            alt="Sunlit South Indian festival courtyard"
            onError={() => setBgSrc((prev) => (prev === 'gif' ? 'jpg' : 'none'))}
            className="h-full w-full origin-center scale-[1.06] object-cover"
          />
        </div>
      )}

      {/* Light atmospheric vignette + subtle radial focus behind center typography */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1a0c04]/45 via-[#1a0c04]/15 to-[#160903]/62" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 46% at 50% 50%, rgba(22, 10, 4, 0.50) 0%, rgba(22, 10, 4, 0.14) 62%, transparent 100%)',
        }}
      />

      {/* Razor-thin repeating SVG Kasavu gold-and-mango-leaf toran hairline */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-6 w-full drop-shadow-[0_2px_4px_rgba(14,6,1,0.55)] sm:h-7"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern
            id="kasavu-toran"
            width="48"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            {/* Kasavu gold cord with gentle festoon sag */}
            <path
              d="M0 3 Q12 6 24 3 Q36 6 48 3"
              fill="none"
              stroke="#f4c458"
              strokeWidth="1.4"
              strokeOpacity="0.92"
            />
            <line
              x1="0"
              y1="1.2"
              x2="48"
              y2="1.2"
              stroke="#fff3cf"
              strokeWidth="0.6"
              strokeOpacity="0.5"
            />

            {/* Left slender mango leaf */}
            <path
              d="M12 4.5 C9.5 9.5 9.8 14.5 12 18.5 C14.2 14.5 14.5 9.5 12 4.5 Z"
              fill="#2d6a3e"
              stroke="#1a4225"
              strokeWidth="0.6"
            />
            <path
              d="M12 5.2 L12 17"
              stroke="#f4c458"
              strokeWidth="0.55"
              strokeOpacity="0.65"
            />

            {/* Center marigold bead */}
            <circle cx="24" cy="4.2" r="2.2" fill="#e86f1c" />
            <circle cx="24" cy="4.2" r="0.9" fill="#f4c458" />

            {/* Right slender mango leaf */}
            <path
              d="M36 4.5 C33.5 9.5 33.8 14.5 36 18.5 C38.2 14.5 38.5 9.5 36 4.5 Z"
              fill="#3f854d"
              stroke="#1f4d29"
              strokeWidth="0.6"
            />
            <path
              d="M36 5.2 L36 17"
              stroke="#f4c458"
              strokeWidth="0.55"
              strokeOpacity="0.65"
            />

            {/* Alternating tiny brass accent beads at seam */}
            <circle cx="0" cy="3.6" r="1.4" fill="#f4c458" />
            <circle cx="48" cy="3.6" r="1.4" fill="#f4c458" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="100%" height="24" fill="url(#kasavu-toran)" />
      </svg>

      {/* Center cinematic stack — no dark card rectangle */}
      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center px-4 text-center">
        <div className="subtitle-text-shadow text-xs font-semibold tracking-[0.22em] text-[#f4c458] sm:text-sm">
          ఉట్టి{'  •  '}உறியடி{'  •  '}ഉറിയടി
        </div>

        <h1 className="font-display title-text-shadow mt-1.5 text-4xl font-black tracking-tight text-[#fff8eb] sm:mt-2 sm:text-6xl md:text-7xl">
          UTTI <span className="text-[#f4c458]">//</span> URIYADI
        </h1>

        <p className="subtitle-text-shadow mt-2 text-xs font-medium text-[#ffefd4] sm:mt-2.5 sm:text-base">
          Blindfolded Courtyard Pot-Breaking • Listen. Deduce. Strike.
        </p>

        <button
          type="button"
          onClick={onStart}
          className="arcade-cta mt-6 inline-flex cursor-pointer items-center gap-2.5 rounded-2xl px-8 py-3.5 text-sm font-extrabold uppercase tracking-[0.12em] transition sm:mt-7 sm:px-10 sm:py-4 sm:text-base"
        >
          <Play className="h-4 w-4 fill-[#fff8eb] sm:h-5 sm:w-5" />
          PLAY GAME
        </button>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:mt-5">
          <button
            type="button"
            onClick={onShowHelp}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#f4c458]/40 bg-[#221208]/75 px-4 py-1.5 text-xs font-semibold text-[#fff3dc] backdrop-blur-sm transition hover:bg-[#311a0c]/85"
          >
            <HelpCircle className="h-3.5 w-3.5 text-[#f4c458]" />
            How to Play
          </button>

          {bestScore > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f4c458]/40 bg-[#221208]/75 px-3.5 py-1.5 text-xs font-semibold text-[#f8d784] backdrop-blur-sm">
              <Trophy className="h-3.5 w-3.5 text-[#f4c458]" />
              Best: {bestScore}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
