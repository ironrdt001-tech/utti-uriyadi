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
  onToggleMute: () => void;
  onShowHelp: () => void;
  onTriggerEagleVision: () => void;
}

/** Sleek frosted-glass top HUD bar tracking round, score, timer, charges, and audio. */
export function TopBar({
  state,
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

  return (
    <header
      className="pointer-events-auto absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 py-2.5 sm:px-4"
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {/* Left: Round & Score */}
      <div className="flex items-center gap-2">
        <div className="glass-pill flex items-center gap-2.5 rounded-xl px-3 py-1.5">
          <span className="font-display text-xs font-extrabold uppercase tracking-wider text-amber-400">
            R{state.roundConfig.roundNumber}/{state.totalRounds}
          </span>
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
        className={`glass-pill flex items-center gap-1.5 rounded-2xl px-4 py-1.5 font-display text-base font-extrabold tabular-nums transition ${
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
        {/* Swings left */}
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

        {/* Eagle Vision charges */}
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

        {/* Web Audio Mute / Unmute */}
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

        {/* How to Play */}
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
