import { useCallback, useRef } from 'react';
import { Eye, MoveHorizontal, RotateCw, Zap } from 'lucide-react';
import { PLAY_MAX_X, PLAY_MIN_X, type GameState } from '../engine/types';

interface MobileControlsProps {
  mode: 'portrait' | 'landscape';
  state: GameState;
  onAimNormalized: (t: number) => void;
  onTriggerSwing: () => void;
  onTriggerEagleVision: () => void;
}

function triggerHaptic(): void {
  try {
    navigator.vibrate?.(18);
  } catch {
    // Ignore unsupported vibration APIs.
  }
}

/**
 * Tactile mobile arcade controls:
 * - `portrait`: full-width Aim Rail slider + ergonomic Eagle Vision & Swing
 *   buttons filling the bottom deck below the 16:9 courtyard stage.
 * - `landscape`: translucent floating corner thumb buttons during `PLAYING`.
 */
export function MobileControls({
  mode,
  state,
  onAimNormalized,
  onTriggerSwing,
  onTriggerEagleVision,
}: MobileControlsProps) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const ev = state.eagleVision;
  const isPlaying = state.phase === 'PLAYING';
  const evReady =
    isPlaying && ev.chargesRemaining > 0 && ev.cooldownTimer <= 0 && !ev.isActive;
  const swingReady =
    isPlaying &&
    state.swingsRemaining > 0 &&
    !state.stick.isSwinging &&
    state.stick.cooldownTimer <= 0;

  const evCooldownPct =
    ev.cooldownTimer > 0
      ? Math.max(0, Math.min(100, (1 - ev.cooldownTimer / ev.cooldownDuration) * 100))
      : 100;

  const normX = Math.max(
    0,
    Math.min(1, (state.stick.stanceX - PLAY_MIN_X) / (PLAY_MAX_X - PLAY_MIN_X))
  );

  const updateAimFromClientX = useCallback(
    (clientX: number) => {
      const rail = railRef.current;
      if (!rail) return;
      const rect = rail.getBoundingClientRect();
      if (rect.width <= 0) return;
      // Slight horizontal inset matches the thumb handle width cleanly.
      const pad = 22;
      const usable = Math.max(1, rect.width - pad * 2);
      const t = Math.max(0, Math.min(1, (clientX - rect.left - pad) / usable));
      onAimNormalized(t);
    },
    [onAimNormalized]
  );

  if (mode === 'landscape') {
    if (!isPlaying) return null;

    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex items-end justify-between px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
        {/* Bottom-left: Floating Eagle Vision thumb button */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (evReady) {
              triggerHaptic();
              onTriggerEagleVision();
            }
          }}
          disabled={!evReady}
          aria-label="Eagle Vision"
          className={`pointer-events-auto relative flex h-16 w-20 touch-none flex-col items-center justify-center overflow-hidden rounded-2xl border backdrop-blur-md transition active:scale-95 ${
            ev.isActive
              ? 'border-yellow-300 bg-indigo-900/85 shadow-[0_0_20px_rgba(253,224,71,0.55)]'
              : evReady
                ? 'border-indigo-300/60 bg-indigo-950/75 text-amber-100 shadow-lg'
                : 'border-white/15 bg-stone-950/55 text-stone-400 opacity-75'
          }`}
        >
          {ev.cooldownTimer > 0 && (
            <div
              className="pointer-events-none absolute inset-y-0 left-0 bg-amber-400/20"
              style={{ width: `${evCooldownPct}%` }}
            />
          )}
          <Eye className="relative z-10 h-5 w-5 text-amber-300" />
          <span className="relative z-10 mt-0.5 text-[9px] font-extrabold uppercase tracking-wider text-amber-100">
            Vision
          </span>
          <div className="relative z-10 mt-0.5 flex gap-1">
            {Array.from({ length: ev.maxCharges }).map((_, i) => (
              <span
                key={i}
                className={`h-1.5 w-1.5 rounded-full ${
                  i < ev.chargesRemaining ? 'bg-yellow-300' : 'bg-white/20'
                }`}
              />
            ))}
          </div>
        </button>

        {/* Bottom-right: Floating Swing thumb button */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (swingReady) {
              triggerHaptic();
              onTriggerSwing();
            }
          }}
          disabled={!swingReady}
          aria-label="Swing Stick"
          className={`pointer-events-auto flex h-16 w-24 touch-none flex-col items-center justify-center rounded-2xl border-2 backdrop-blur-md transition active:scale-95 ${
            swingReady
              ? 'border-amber-200/80 bg-gradient-to-b from-amber-400/90 to-orange-500/90 text-stone-950 shadow-[0_0_20px_rgba(245,158,11,0.4)]'
              : 'border-white/15 bg-stone-900/65 text-stone-400 opacity-70'
          }`}
        >
          <span className="font-display text-sm font-black uppercase tracking-wider">
            Swing
          </span>
          <span className="text-[10px] font-extrabold opacity-85">
            {state.swingsRemaining}/{state.maxSwings} left
          </span>
        </button>
      </div>
    );
  }

  // Portrait handheld arcade bottom deck.
  return (
    <section
      className="flex flex-1 flex-col justify-between gap-3 border-t border-amber-400/20 bg-gradient-to-b from-stone-950/70 to-stone-950/95 px-4 pt-4 pb-[max(0.85rem,env(safe-area-inset-bottom))]"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {/* Aim Rail Header + Tactile Full-Width Slider */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em] text-amber-200/80">
          <span className="inline-flex items-center gap-1.5">
            <MoveHorizontal className="h-3.5 w-3.5 text-amber-400" />
            Slide to Aim Bamboo
          </span>
          <span className="font-display text-amber-300 tabular-nums">
            {Math.round(normX * 100)}%
          </span>
        </div>

        <div
          ref={railRef}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            draggingRef.current = true;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore if capture is unsupported.
            }
            updateAimFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            e.preventDefault();
            updateAimFromClientX(e.clientX);
          }}
          onPointerUp={(e) => {
            draggingRef.current = false;
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {
              // Ignore.
            }
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
          }}
          role="slider"
          aria-label="Aim Bamboo Stick Horizontally"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(normX * 100)}
          className="relative flex h-16 w-full touch-none items-center rounded-2xl border border-amber-300/35 bg-stone-950/85 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)]"
        >
          {/* Ruler tick marks */}
          <div className="pointer-events-none absolute inset-x-5 flex items-center justify-between">
            {Array.from({ length: 11 }).map((_, idx) => (
              <span
                key={idx}
                className={`w-[2px] rounded-full ${
                  idx === 5
                    ? 'h-7 bg-amber-400/75'
                    : idx % 2 === 0
                      ? 'h-4 bg-amber-200/35'
                      : 'h-2.5 bg-amber-100/20'
                }`}
              />
            ))}
          </div>

          {/* Glowing center track groove */}
          <div className="pointer-events-none absolute inset-x-5 h-1 rounded-full bg-amber-400/20" />

          {/* Live bamboo thumb handle */}
          <div
            className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-none"
            style={{ left: `calc(22px + (100% - 44px) * ${normX})` }}
          >
            <div className="flex h-12 w-11 items-center justify-center rounded-xl border-2 border-amber-100 bg-gradient-to-b from-amber-300 via-amber-500 to-orange-600 shadow-[0_0_18px_rgba(251,191,36,0.65)]">
              <div className="flex flex-col gap-1">
                <span className="h-[2px] w-4 rounded-full bg-stone-950/65" />
                <span className="h-[2px] w-4 rounded-full bg-stone-950/65" />
                <span className="h-[2px] w-4 rounded-full bg-stone-950/65" />
              </div>
            </div>
          </div>
        </div>

        <p className="text-center text-[10px] font-medium text-amber-100/55">
          Tap any crowd speech bubble above to tune out lying trolls
        </p>
      </div>

      {/* Large Ergonomic Action Buttons */}
      <div className="grid flex-1 grid-cols-2 items-stretch gap-3 max-h-40 min-h-[112px]">
        {/* Left: Eagle Vision */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (evReady) {
              triggerHaptic();
              onTriggerEagleVision();
            }
          }}
          disabled={!evReady}
          className={`relative flex touch-none flex-col items-center justify-center gap-1.5 overflow-hidden rounded-3xl border-2 px-3 py-4 text-center transition active:scale-[0.97] ${
            ev.isActive
              ? 'border-yellow-300 bg-gradient-to-b from-indigo-700 to-indigo-950 shadow-[0_0_28px_rgba(253,224,71,0.5)]'
              : evReady
                ? 'border-indigo-300/60 bg-gradient-to-b from-indigo-900/90 to-slate-950/95 text-amber-50 shadow-xl'
                : 'border-white/15 bg-stone-900/70 text-stone-400 opacity-75'
          }`}
        >
          {ev.cooldownTimer > 0 && (
            <div
              className="pointer-events-none absolute inset-y-0 left-0 bg-amber-400/20"
              style={{ width: `${evCooldownPct}%` }}
            />
          )}
          <Eye className="relative z-10 h-7 w-7 text-amber-300" />
          <span className="relative z-10 font-display text-sm font-black uppercase tracking-wider text-amber-50">
            Eagle Vision
          </span>
          <div className="relative z-10 flex items-center gap-1.5">
            {Array.from({ length: ev.maxCharges }).map((_, i) => (
              <span
                key={i}
                className={`h-2.5 w-2.5 rounded-full ${
                  i < ev.chargesRemaining
                    ? 'bg-yellow-300 shadow-[0_0_8px_rgba(253,224,71,0.85)]'
                    : 'bg-white/20'
                }`}
              />
            ))}
          </div>
          {ev.cooldownTimer > 0 && (
            <span className="relative z-10 text-[10px] font-bold text-amber-300">
              Recharging {ev.cooldownTimer.toFixed(1)}s
            </span>
          )}
        </button>

        {/* Right: Swing Stick */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (swingReady) {
              triggerHaptic();
              onTriggerSwing();
            }
          }}
          disabled={!swingReady}
          className={`flex touch-none flex-col items-center justify-center gap-1.5 rounded-3xl border-2 px-3 py-4 text-center transition active:scale-[0.96] ${
            swingReady
              ? 'border-amber-100/80 bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 text-stone-950 shadow-[0_10px_28px_rgba(245,158,11,0.4)]'
              : 'border-white/15 bg-stone-900/70 text-stone-400 opacity-75'
          }`}
        >
          <Zap className="h-7 w-7 fill-current" />
          <span className="font-display text-base font-black uppercase tracking-wider">
            Swing Stick
          </span>
          <span
            className={`rounded-full px-3 py-0.5 text-xs font-extrabold ${
              swingReady ? 'bg-stone-950/15 text-stone-950' : 'bg-white/10 text-stone-300'
            }`}
          >
            {state.swingsRemaining} / {state.maxSwings} swings
          </span>
        </button>
      </div>

      {/* Subtle Rotate Hint */}
      <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-amber-200/55">
        <RotateCw className="h-3 w-3" />
        <span>Tip: Rotate sideways for fullscreen</span>
      </div>
    </section>
  );
}
