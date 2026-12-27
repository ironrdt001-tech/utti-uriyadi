import { useState } from 'react';
import { HelpCircle, Play, Trophy } from 'lucide-react';

interface TitleScreenProps {
  bestScore: number;
  onStart: () => void;
  onShowHelp: () => void;
}

/**
 * Frosted-glass title overlay displayed over the animated courtyard banner
 * (`/assets/courtyard-title.gif`, falling back gracefully to `/assets/courtyard-bg.jpg`).
 */
export function TitleScreen({ bestScore, onStart, onShowHelp }: TitleScreenProps) {
  const [bgSrc, setBgSrc] = useState<'gif' | 'png' | 'none'>('gif');

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center overflow-hidden p-3 sm:p-6"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Animated courtyard title banner with graceful JPG fallback */}
      {bgSrc !== 'none' && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={bgSrc === 'gif' ? '/assets/courtyard-title.gif' : '/assets/courtyard-bg.jpg'}
            alt="Sunlit South Indian festival courtyard"
            onError={() => setBgSrc((prev) => (prev === 'gif' ? 'png' : 'none'))}
            className="h-full w-full origin-center scale-[1.06] object-cover"
          />
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-stone-950/75 via-stone-950/32 to-stone-950/50" />

      <div className="glass-panel relative z-10 max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-3xl p-5 text-center sm:p-8">
        <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-500/15 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-200 sm:mb-3 sm:px-4 sm:text-xs">
          Krishnashtami · Pongal · Onam
        </div>

        <h1 className="font-display text-3xl font-black tracking-tight text-amber-50 sm:text-5xl md:text-6xl">
          UTTI <span className="text-amber-400">//</span> URIYADI
        </h1>

        <p className="mt-2.5 text-xs font-medium text-amber-100/90 sm:mt-3 sm:text-base">
          The Blindfolded Festival Courtyard Challenge — listen to spatial rope
          creaks, pulse Eagle Vision, and tune out lying neighborhood factions.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2 text-left text-xs text-amber-100/85 sm:mt-6 sm:grid-cols-2">
          <div className="rounded-xl border border-amber-300/20 bg-black/30 p-2.5 sm:p-3">
            <div className="font-bold text-amber-300">Stance</div>
            <div className="mt-0.5">Mouse X / A-D / Drag Aim Rail</div>
          </div>
          <div className="rounded-xl border border-amber-300/20 bg-black/30 p-2.5 sm:p-3">
            <div className="font-bold text-amber-300">Swing (×3)</div>
            <div className="mt-0.5">Click / Space / Swing Button</div>
          </div>
          <div className="rounded-xl border border-amber-300/20 bg-black/30 p-2.5 sm:p-3">
            <div className="font-bold text-amber-300">Eagle Vision</div>
            <div className="mt-0.5">Right-Click / Shift / E / Vision</div>
          </div>
          <div className="rounded-xl border border-amber-300/20 bg-black/30 p-2.5 sm:p-3">
            <div className="font-bold text-amber-300">Crowd</div>
            <div className="mt-0.5">Tap bubble to mute trolls</div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 sm:mt-6 sm:gap-3">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 px-7 py-3 text-sm font-extrabold tracking-wide text-stone-950 shadow-lg shadow-orange-950/40 transition hover:brightness-110 active:scale-[0.98] sm:px-8 sm:py-3.5 sm:text-base"
          >
            <Play className="h-5 w-5 fill-stone-950" />
            PLAY NOW
          </button>

          <button
            type="button"
            onClick={onShowHelp}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-amber-300/30 bg-white/10 px-5 py-3 text-sm font-semibold text-amber-50 transition hover:bg-white/15 active:scale-[0.98] sm:py-3.5"
          >
            <HelpCircle className="h-4 w-4 text-amber-300" />
            How to Play
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] text-amber-200/85 sm:mt-5 sm:gap-3 sm:text-xs">
          {bestScore > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 font-semibold text-amber-200">
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
              Best: {bestScore}
            </span>
          )}
          <span className="rounded-full border border-amber-300/20 bg-black/25 px-3 py-1 font-medium text-amber-100/80">
            Spatial Audio · Eagle Vision · Social Deduction
          </span>
        </div>
      </div>
    </div>
  );
}
