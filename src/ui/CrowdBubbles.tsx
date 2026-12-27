import type {
  CrowdAnchorSide,
  FactionId,
  SpeechCallout,
} from '../engine/types';

export type BubbleLayoutMode = 'desktop' | 'portrait' | 'landscape';

interface CrowdBubblesProps {
  callouts: SpeechCallout[];
  layoutMode?: BubbleLayoutMode;
  onTuneOut: (factionId: FactionId) => void;
}

const ANCHOR_POSITION_MAP: Record<BubbleLayoutMode, Record<CrowdAnchorSide, string>> = {
  desktop: {
    'top-left': 'top-[19%] left-[12%] sm:left-[16%] items-start',
    'top-right': 'top-[19%] right-[12%] sm:right-[16%] items-end',
    'bottom-left': 'bottom-16 left-3 sm:left-4 items-start',
    'bottom-right': 'bottom-16 right-3 sm:right-4 items-end',
  },
  portrait: {
    'top-left': 'top-2 left-1.5 items-start',
    'top-right': 'top-2 right-1.5 items-end',
    'bottom-left': 'bottom-2 left-1.5 items-start',
    'bottom-right': 'bottom-2 right-1.5 items-end',
  },
  landscape: {
    'top-left': 'top-12 left-3 items-start',
    'top-right': 'top-12 right-3 items-end',
    'bottom-left': 'bottom-20 left-3 items-start',
    'bottom-right': 'bottom-20 right-3 items-end',
  },
};

/**
 * Spring-pop interactive crowd speech bubbles anchored around the real
 * courtyard crowd and verandah zones. Tapping any bubble tunes out that
 * entire faction for the round and stamps `[TUNED OUT]` without triggering
 * an accidental stick swing.
 */
export function CrowdBubbles({
  callouts,
  layoutMode = 'desktop',
  onTuneOut,
}: CrowdBubblesProps) {
  if (callouts.length === 0) return null;

  const isPortrait = layoutMode === 'portrait';
  const isLandscape = layoutMode === 'landscape';
  const anchors = ANCHOR_POSITION_MAP[layoutMode];

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {callouts.map((callout) => {
        const positionClass = anchors[callout.anchorSide];

        return (
          <div
            key={callout.id}
            className={`absolute flex flex-col ${positionClass}`}
          >
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
              }}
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
                  : `Tap to tune out ${callout.factionName}`
              }
              className={`animate-bubble-pop pointer-events-auto relative cursor-pointer border text-left transition-all duration-300 ${
                isPortrait
                  ? 'max-w-[158px] rounded-xl px-2 py-1'
                  : isLandscape
                    ? 'max-w-[196px] rounded-xl px-2.5 py-1.5'
                    : 'max-w-[248px] rounded-2xl px-3 py-2'
              } ${
                callout.tunedOut
                  ? 'scale-[0.84] border-rose-500/40 bg-stone-900/70'
                  : 'border-amber-300/40 bg-stone-950/82 shadow-xl backdrop-blur-md hover:scale-[1.03] hover:border-rose-400/75 hover:bg-stone-900/92'
              }`}
            >
              <div className={callout.tunedOut ? 'opacity-45' : ''}>
                {/* Speaker + faction + animated sound bars */}
                <div
                  className={`flex items-center justify-between gap-1.5 font-bold uppercase tracking-wider ${
                    isPortrait ? 'text-[8px]' : 'text-[10px]'
                  }`}
                >
                  <span className="truncate text-amber-300">
                    {callout.speakerName}
                    {!isPortrait && (
                      <span className="text-amber-100/55">
                        {' '}· {callout.factionName}
                      </span>
                    )}
                  </span>

                  <span
                    aria-hidden="true"
                    className="flex h-2.5 shrink-0 items-end gap-[2px]"
                  >
                    <span
                      className={`w-[2px] rounded-full ${
                        callout.tunedOut ? 'h-1 bg-stone-500' : 'eq-bar-1 bg-amber-400'
                      }`}
                    />
                    <span
                      className={`w-[2px] rounded-full ${
                        callout.tunedOut ? 'h-1 bg-stone-500' : 'eq-bar-2 bg-amber-300'
                      }`}
                    />
                    <span
                      className={`w-[2px] rounded-full ${
                        callout.tunedOut ? 'h-1 bg-stone-500' : 'eq-bar-3 bg-orange-400'
                      }`}
                    />
                  </span>
                </div>

                <div
                  className={`mt-0.5 flex items-center gap-1 font-bold text-amber-50 ${
                    isPortrait ? 'text-[10px]' : isLandscape ? 'text-xs' : 'text-sm'
                  } ${
                    callout.tunedOut
                      ? 'line-through decoration-rose-400 decoration-2'
                      : ''
                  }`}
                >
                  <span className={isPortrait ? 'text-xs leading-none' : 'text-base leading-none'}>
                    {callout.emoji}
                  </span>
                  <span className="truncate leading-tight">
                    &ldquo;{callout.slang}&rdquo;
                  </span>
                </div>

                <div
                  className={`mt-0.5 flex items-center justify-between gap-1 font-semibold ${
                    isPortrait ? 'text-[8px]' : 'text-[10px]'
                  }`}
                >
                  <span className="truncate tracking-wide text-amber-200/85">
                    · {callout.subtitle.replace(/^\[|\]$/g, '')}
                  </span>
                  {!callout.tunedOut && !isPortrait && (
                    <span className="shrink-0 text-[9px] text-amber-100/45">
                      tap to mute
                    </span>
                  )}
                </div>
              </div>

              {callout.tunedOut && (
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <span
                    className={`-rotate-6 rounded-md border-2 border-rose-500 bg-rose-950/90 font-black tracking-[0.14em] text-rose-400 shadow-lg shadow-black/60 ${
                      isPortrait ? 'px-1.5 py-0.5 text-[9px]' : 'px-2.5 py-0.5 text-sm'
                    }`}
                  >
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
