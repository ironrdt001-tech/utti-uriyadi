import type {
  CrowdAnchorSide,
  FactionId,
  SpeechCallout,
} from '../engine/types';

interface CrowdBubblesProps {
  callouts: SpeechCallout[];
  onTuneOut: (factionId: FactionId) => void;
}

/** Positioned over the back verandah and left/right courtyard crowd zones. */
const ANCHOR_POSITION_CLASS: Record<CrowdAnchorSide, string> = {
  'top-left': 'top-[19%] left-[12%] sm:left-[16%] items-start',
  'top-right': 'top-[19%] right-[12%] sm:right-[16%] items-end',
  'bottom-left': 'bottom-16 left-3 sm:left-4 items-start',
  'bottom-right': 'bottom-16 right-3 sm:right-4 items-end',
};

/**
 * Spring-pop interactive crowd speech bubbles anchored around the real
 * courtyard crowd and verandah zones. Clicking any bubble tunes out that
 * entire faction for the round and stamps a bold red `[TUNED OUT]` over it
 * (the bubble is held on screen for at least 2.2s by the engine).
 */
export function CrowdBubbles({ callouts, onTuneOut }: CrowdBubblesProps) {
  if (callouts.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {callouts.map((callout) => {
        const positionClass = ANCHOR_POSITION_CLASS[callout.anchorSide];

        return (
          <div
            key={callout.id}
            className={`absolute flex flex-col ${positionClass}`}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                onTuneOut(callout.factionId);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              title={
                callout.tunedOut
                  ? `${callout.factionName} already tuned out`
                  : `Click to tune out ${callout.factionName}`
              }
              className={`animate-bubble-pop pointer-events-auto relative max-w-[248px] cursor-pointer rounded-2xl border px-3 py-2 text-left transition-all duration-300 ${
                callout.tunedOut
                  ? 'scale-[0.84] border-rose-500/40 bg-stone-900/70'
                  : 'border-amber-300/40 bg-stone-950/80 shadow-xl backdrop-blur-md hover:scale-[1.03] hover:border-rose-400/75 hover:bg-stone-900/92'
              }`}
            >
              <div className={callout.tunedOut ? 'opacity-45' : ''}>
                {/* Speaker + faction + animated sound bars */}
                <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
                  <span className="truncate text-amber-300">
                    {callout.speakerName}{' '}
                    <span className="text-amber-100/55">
                      · {callout.factionName}
                    </span>
                  </span>

                  <span
                    aria-hidden="true"
                    className="flex h-3 shrink-0 items-end gap-[2px]"
                  >
                    <span
                      className={`w-[2.5px] rounded-full ${
                        callout.tunedOut ? 'h-1 bg-stone-500' : 'eq-bar-1 bg-amber-400'
                      }`}
                    />
                    <span
                      className={`w-[2.5px] rounded-full ${
                        callout.tunedOut ? 'h-1 bg-stone-500' : 'eq-bar-2 bg-amber-300'
                      }`}
                    />
                    <span
                      className={`w-[2.5px] rounded-full ${
                        callout.tunedOut ? 'h-1 bg-stone-500' : 'eq-bar-3 bg-orange-400'
                      }`}
                    />
                  </span>
                </div>

                <div
                  className={`mt-1 flex items-center gap-1.5 text-sm font-bold text-amber-50 ${
                    callout.tunedOut
                      ? 'line-through decoration-rose-400 decoration-2'
                      : ''
                  }`}
                >
                  <span className="text-base leading-none">{callout.emoji}</span>
                  <span className="leading-tight">&ldquo;{callout.slang}&rdquo;</span>
                </div>

                <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-semibold">
                  <span className="tracking-wide text-amber-200/85">
                    · {callout.subtitle.replace(/^\[|\]$/g, '')}
                  </span>
                  {!callout.tunedOut && (
                    <span className="text-[9px] text-amber-100/45">
                      click to mute
                    </span>
                  )}
                </div>
              </div>

              {/* Bold red stamp (kept at full contrast above the dimmed content) */}
              {callout.tunedOut && (
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <span className="-rotate-6 rounded-md border-2 border-rose-500 bg-rose-950/90 px-2.5 py-0.5 text-sm font-black tracking-[0.18em] text-rose-400 shadow-lg shadow-black/60">
                    [TUNED OUT]
                  </span>
                </span>
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
}
