import {
  Clock,
  Eye,
  HelpCircle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameState } from '../engine/types';

interface TopBarProps {
  state: GameState;
  docked?: boolean;
  compact?: boolean;
  onToggleMute: () => void;
  onShowHelp: () => void;
  onTriggerEagleVision: () => void;
}

/**
 * Sleek frosted-glass top HUD bar tracking round, score, timer, charges, and audio.
 * - Default (Desktop): identical floating top overlay inside the 16:9 stage.
 * - `docked` (Mobile Portrait): full-width readable strip above the 16:9 canvas.
 * - `compact` (Mobile Landscape): tighter overlay padding inside the top edge.
 */
export function TopBar({
  state,
  docked = false,
  compact = false,
  onToggleMute,
  onShowHelp,
  onTriggerEagleVision,
}: TopBarProps) {
  const isUrgent = state.phase === 'PLAYING' && state.timeRemaining <= 8;
  const ev = state.eagleVision;
  const evReady = ev.chargesRemaining > 0 && ev.cooldownTimer <= 0 && !ev.isActive;
  const cooldownPct =
    ev.cooldownTimer > 0
      ? Math.max(0, Math.min(100, (1 - ev.cooldownTimer / ev.cooldownDuration) * 100))
      : 100;

  if (docked) {
    return (
      <header
        className="pointer-events-auto relative z-20 flex w-full shrink-0 flex-col gap-2 border-b border-amber-400/20 bg-stone-950/80 px-3 pt-[max(0.6rem,env(safe-area-inset-top))] pb-2 backdrop-blur-md"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <div className="glass-pill rounded-xl px-2.5 py-1 text-xs font-extrabold text-amber-400 tabular-nums">
              {state.roundConfig.roundNumber}/{state.totalRounds}
            </div>
            <div className="glass-pill rounded-xl px-2.5 py-1 text-xs font-bold text-amber-50 tabular-nums">
              {state.totalScore} <span className="text-[10px] text-amber-300/75">pts</span>
            </div>
          </div>

          <div
            className={`glass-pill flex items-center gap-1 rounded-2xl px-3.5 py-1 font-display text-base font-black tabular-nums ${
              isUrgent
                ? 'animate-urgent border-red-400/70 bg-red-950/75 text-red-200'
                : 'text-amber-50'
            }`}
          >
            <Clock className={`h-4 w-4 ${isUrgent ? 'text-red-400' : 'text-amber-400'}`} />
            {Math.ceil(state.timeRemaining)}s
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={state.muted ? 'Unmute spatial audio' : 'Mute spatial audio'}
              className="glass-pill rounded-xl p-2 text-amber-100 active:scale-95"
            >
              {state.muted ? (
                <VolumeX className="h-4 w-4 text-rose-300" />
              ) : (
                <Volume2 className="h-4 w-4 text-amber-300" />
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onShowHelp();
              }}
              aria-label="How to Play"
              className="glass-pill rounded-xl p-2 text-amber-100 active:scale-95"
            >
              <HelpCircle className="h-4 w-4 text-amber-300" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate font-semibold text-amber-100/85">
            {state.roundConfig.title}
            {state.roundConfig.windGustsEnabled && (
              <span className="ml-2 text-sky-300">
                {state.windGust.active
                  ? `WIND ${state.windGust.direction > 0 ? '→' : '←'}`
                  : 'CALM'}
              </span>
            )}
          </span>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1" title="Sticks remaining">
              <span className="text-[10px] font-bold uppercase text-amber-200/70">Sticks</span>
              {Array.from({ length: state.maxSwings }).map((_, i) => (
                <span
                  key={i}
                  className={`h-3.5 w-1.5 rounded-full ${
                    i < state.swingsRemaining ? 'bg-amber-400' : 'bg-white/15'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1" title="Eagle Vision charges">
              <Eye className="h-3.5 w-3.5 text-amber-300" />
              {Array.from({ length: ev.maxCharges }).map((_, i) => (
                <span
                  key={i}
                  className={`h-2.5 w-2.5 rounded-full ${
                    i < ev.chargesRemaining ? 'bg-yellow-300' : 'bg-white/15'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header
      className={`pointer-events-auto absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 ${
        compact ? 'px-2.5 py-1.5' : 'px-3 py-2.5 sm:px-4'
      }`}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {/* Left: Round & Score */}
      <div className="flex items-center gap-2">
        <div className="glass-pill flex items-center gap-2.5 rounded-xl px-3 py-1.5">
          <span className="font-display text-xs font-extrabold uppercase tracking-wider text-amber-400 tabular-nums">
            ROUND {state.roundConfig.roundNumber}/{state.totalRounds}
          </span>
          <span
            aria-hidden="true"
            className="hidden h-3 w-px bg-amber-300/20 sm:inline-block"
          />
          <span className="hidden text-xs font-semibold text-amber-50 sm:inline">
            {state.roundConfig.title}
          </span>
        </div>

        <div className="glass-pill rounded-xl px-3 py-1.5 text-xs font-bold text-amber-100">
          <span className="text-amber-300/75">SCORE </span>
          <span className="font-display tabular-nums text-amber-50">
            {state.totalScore}
          </span>
        </div>

        {state.roundConfig.windGustsEnabled && (
          <div className="glass-pill hidden rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 md:block">
            {state.windGust.active
              ? `WIND ${state.windGust.direction > 0 ? '→' : '←'}`
              : 'CALM AIR'}
          </div>
        )}
      </div>

      {/* Center: Countdown Timer */}
      <div
        className={`glass-pill flex items-center gap-1.5 rounded-2xl font-display font-extrabold tabular-nums transition ${
          compact ? 'px-3 py-1 text-sm' : 'px-4 py-1.5 text-base'
        } ${
          isUrgent
            ? 'animate-urgent border-red-400/70 bg-red-950/75 text-red-200'
            : 'text-amber-50'
        }`}
      >
        <Clock className={`h-4 w-4 ${isUrgent ? 'text-red-400' : 'text-amber-400'}`} />
        {Math.ceil(state.timeRemaining)}s
      </div>

      {/* Right: Swings, Eagle Vision, Mute, Help */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <div
          className="glass-pill flex items-center gap-1 rounded-xl px-2.5 py-1.5"
          title="Bamboo Stick Swings Remaining"
        >
          <span className="mr-1 hidden text-[10px] font-bold uppercase tracking-wider text-amber-200/75 lg:inline">
            Sticks
          </span>
          {Array.from({ length: state.maxSwings }).map((_, i) => (
            <span
              key={i}
              className={`h-4 w-1.5 rounded-full transition ${
                i < state.swingsRemaining
                  ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.7)]'
                  : 'bg-white/15'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onTriggerEagleVision();
          }}
          disabled={!evReady || state.phase !== 'PLAYING'}
          title="Eagle Vision (Right-Click / Shift / E)"
          className={`glass-pill relative flex cursor-pointer items-center gap-1 overflow-hidden rounded-xl px-2.5 py-1.5 transition ${
            evReady && state.phase === 'PLAYING'
              ? 'border-amber-300/60 hover:bg-amber-500/20'
              : 'opacity-70'
          }`}
        >
          {ev.cooldownTimer > 0 && (
            <div
              className="pointer-events-none absolute inset-y-0 left-0 bg-amber-400/20"
              style={{ width: `${cooldownPct}%` }}
            />
          )}
          <Eye className="relative z-10 h-3.5 w-3.5 text-amber-300" />
          <div className="relative z-10 flex items-center gap-1">
            {Array.from({ length: ev.maxCharges }).map((_, i) => (
              <span
                key={i}
                className={`h-2.5 w-2.5 rounded-full transition ${
                  i < ev.chargesRemaining
                    ? 'bg-yellow-300 shadow-[0_0_6px_rgba(253,224,71,0.85)]'
                    : 'bg-white/15'
                }`}
              />
            ))}
          </div>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={state.muted ? 'Unmute spatial audio' : 'Mute spatial audio'}
          title={state.muted ? 'Unmute Audio (Mute-proof radar remains active)' : 'Mute Audio'}
          className="glass-pill cursor-pointer rounded-xl p-1.5 text-amber-100 transition hover:bg-white/15"
        >
          {state.muted ? (
            <VolumeX className="h-4 w-4 text-rose-300" />
          ) : (
            <Volume2 className="h-4 w-4 text-amber-300" />
          )}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onShowHelp();
          }}
          aria-label="How to Play"
          title="How to Play"
          className="glass-pill cursor-pointer rounded-xl p-1.5 text-amber-100 transition hover:bg-white/15"
        >
          <HelpCircle className="h-4 w-4 text-amber-300" />
        </button>
      </div>
    </header>
  );
}
