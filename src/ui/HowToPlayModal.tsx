import { X } from 'lucide-react';

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
}

/** Concise frosted-glass instructions modal explaining core mechanics. */
export function HowToPlayModal({ open, onClose }: HowToPlayModalProps) {
  if (!open) return null;

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-4"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div
        className="glass-panel relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl p-4 text-left sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close How to Play"
          className="absolute right-4 top-4 cursor-pointer rounded-xl bg-white/10 p-1.5 text-amber-100 transition hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="font-display text-2xl font-black text-amber-50">
          How to Play
        </h2>
        <p className="mt-1 text-xs text-amber-200/75">
          Master rhythm, vertical timing, and neighborhood trust.
        </p>

        <div className="mt-4 space-y-3 text-xs leading-relaxed text-amber-50/90">
          <div className="rounded-xl border border-amber-300/20 bg-black/25 p-3">
            <div className="font-bold text-amber-300">1. Move & Swing (3 Sticks)</div>
            Move horizontally with <kbd className="rounded bg-white/15 px-1.5 py-0.5">Mouse X</kbd>,{' '}
            <kbd className="rounded bg-white/15 px-1.5 py-0.5">A / D</kbd>, or{' '}
            <kbd className="rounded bg-white/15 px-1.5 py-0.5">← / →</kbd>. Swing upward with{' '}
            <kbd className="rounded bg-white/15 px-1.5 py-0.5">Left-Click</kbd> or{' '}
            <kbd className="rounded bg-white/15 px-1.5 py-0.5">Space</kbd>.
          </div>

          <div className="rounded-xl border border-amber-300/20 bg-black/25 p-3">
            <div className="font-bold text-amber-300">2. Strike Zone vs High Zone</div>
            The pulley operator yanks the pot up into the safe High Zone. You can{' '}
            <strong>only hit the pot</strong> when it drops into the Lower Strike Zone!
            Watch the <strong>top-rope radar</strong>: a bright tight pulse = pot is LOW (strike!),
            a faint wide ripple = pot is HIGH (wait).
          </div>

          <div className="rounded-xl border border-amber-300/20 bg-black/25 p-3">
            <div className="font-bold text-amber-300">3. Eagle Vision (3 Charges)</div>
            Press <kbd className="rounded bg-white/15 px-1.5 py-0.5">Right-Click</kbd>,{' '}
            <kbd className="rounded bg-white/15 px-1.5 py-0.5">Shift</kbd>, or{' '}
            <kbd className="rounded bg-white/15 px-1.5 py-0.5">E</kbd> for a 0.65s golden sonar flash
            (3.5s cooldown). The <strong>True Pot glows Gold</strong>; Round 3&apos;s Hollow Decoy
            glows dull Grey.
          </div>

          <div className="rounded-xl border border-amber-300/20 bg-black/25 p-3">
            <div className="font-bold text-amber-300">4. Click-to-Tune-Out Crowd Factions</div>
            Every round, entire factions are secretly <strong>HONEST</strong> or{' '}
            <strong>TROLLS</strong>. Click any faction&apos;s speech bubble to mute them
            for the round (+100 per Troll tuned out, −50 if you mute Honest neighbors).
          </div>
          <div className="rounded-xl border border-amber-300/20 bg-black/25 p-3">
            <div className="font-bold text-amber-300">5. Turmeric Splash Peeks (Rounds 2–3)</div>
            Every few seconds rivals fling cold turmeric water (<strong>Chhapp!</strong>): a
            wet patch on your blindfold turns see-through for 0.45s, briefly revealing the
            courtyard and the swinging pot.
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full cursor-pointer rounded-2xl bg-amber-400 py-2.5 text-sm font-extrabold text-stone-950 transition hover:bg-amber-300"
        >
          Got it!
        </button>
      </div>
    </div>
  );
}
