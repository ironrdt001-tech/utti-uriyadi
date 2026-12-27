import { ArrowRight, Home, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import type { GameState } from '../engine/types';

const VICTORY_HERITAGE_NOTE =
  'Across South India, communities gather in sunlit courtyards for Krishnashtami, Sankranti, Pongal, and Onam Utti Kottadam / Uriyadi: a joyous game of trust, rhythm, and mischief where blindfolded players swing bamboo sticks at a moving clay pot while neighbors cheer, tease, and tug the pulley rope.';

interface RoundSummaryProps {
  state: GameState;
  onNextRound: () => void;
  onRetryRound: () => void;
  onPlayAgain: () => void;
  onReturnToTitle: () => void;
}

/** Frosted-glass modal summarizing Round Clear, Round Fail, or Victory. */
export function RoundSummary({
  state,
  onNextRound,
  onRetryRound,
  onPlayAgain,
  onReturnToTitle,
}: RoundSummaryProps) {
  const isClear = state.phase === 'ROUND_CLEAR';
  const isFail = state.phase === 'ROUND_FAIL';
  const isVictory = state.phase === 'VICTORY';

  if (!isClear && !isFail && !isVictory) return null;

  const breakdown = state.lastRoundScore;
  const activeFactions = state.factions.filter((f) => f.isActive);

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-black/45 p-3 backdrop-blur-sm sm:p-4"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div
        className={`glass-panel max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-3xl text-center ${
          isVictory ? 'p-4 sm:p-5' : 'p-4 sm:p-7'
        }`}
      >
        {/* Header badge */}
        <div
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold uppercase tracking-widest ${
            isVictory ? 'mb-1 py-0.5' : 'mb-2 py-1'
          } ${
            isFail
              ? 'border-rose-400/40 bg-rose-500/20 text-rose-200'
              : 'border-amber-300/45 bg-amber-500/20 text-amber-200'
          }`}
        >
          {isVictory ? (
            <>
              <Trophy className="h-3.5 w-3.5 text-amber-300" />
              Festival Champion
            </>
          ) : isClear ? (
            <>
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Round {state.roundConfig.roundNumber} Cleared
            </>
          ) : (
            <>Round {state.roundConfig.roundNumber} Missed</>
          )}
        </div>

        {/* Main title */}
        <h2
          className={`font-display font-black tracking-tight text-amber-50 ${
            isVictory ? 'text-3xl' : 'text-4xl'
          }`}
        >
          {isVictory
            ? state.celebrationText ?? 'PWOLI!'
            : isClear
              ? state.celebrationText ?? 'KEKA HIT!'
              : 'SO CLOSE!'}
        </h2>

        {isFail && state.failReason && (
          <p className="mt-2 text-sm text-rose-200/90">{state.failReason}</p>
        )}

        {(isClear || isVictory) && (
          <p
            className={`text-xs font-semibold tracking-wide text-amber-200/85 ${
              isVictory ? 'mt-0.5' : 'mt-1.5'
            }`}
          >
            The whole courtyard erupts in cheers!
          </p>
        )}

        {/* Victory Grade + Best Score */}
        {isVictory && state.finalGrade && (
          <div className="mt-2.5 flex items-center justify-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-400 to-orange-500 font-display text-3xl font-black text-stone-950 shadow-lg">
              {state.finalGrade}
            </div>
            <div className="text-left leading-tight">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-200/75">
                Total Score
              </div>
              <div className="font-display text-2xl font-black text-amber-50">
                {state.totalScore}
              </div>
              <div className="text-[11px] text-amber-300">
                Best: {state.bestScore}
              </div>
            </div>
          </div>
        )}

        {/* Score Breakdown */}
        {breakdown && (
          <div
            className={`rounded-2xl border border-amber-300/20 bg-black/30 text-left text-xs ${
              isVictory ? 'mt-2.5 p-2.5' : 'mt-4 p-3.5'
            }`}
          >
            <div
              className={`flex justify-between font-bold text-amber-300 ${
                isVictory ? 'mb-1' : 'mb-2'
              }`}
            >
              <span>Round {state.roundConfig.roundNumber} Score Breakdown</span>
              <span>+{breakdown.roundTotal}</span>
            </div>
            <div className={isVictory ? 'space-y-0.5 text-amber-100/85' : 'space-y-1 text-amber-100/85'}>
              <Row
                label="Pot Shatter Base"
                value={`+${breakdown.basePoints}`}
                dimmed={breakdown.basePoints === 0}
              />
              <Row
                label={`Time Remaining (${breakdown.timeRemainingRounded}s × 25)`}
                value={`+${breakdown.timeBonus}`}
                dimmed={breakdown.timeBonus === 0}
              />
              <Row
                label={`Unused Swings (${breakdown.unusedSwings} × 150)`}
                value={`+${breakdown.swingsBonus}`}
                dimmed={breakdown.swingsBonus === 0}
              />
              <Row
                label={`Unused Eagle Vision (${breakdown.unusedEagleVision} × 100)`}
                value={`+${breakdown.eagleVisionBonus}`}
                dimmed={breakdown.eagleVisionBonus === 0}
              />
              <Row
                label={`Trolls Tuned Out (${breakdown.trollsTunedOut} × 100)`}
                value={`+${breakdown.trollTuneOutBonus}`}
                dimmed={breakdown.trollTuneOutBonus === 0}
              />
              {breakdown.honestTunedOut > 0 && (
                <Row
                  label={`Honest Tuned Out (${breakdown.honestTunedOut} × -50)`}
                  value={`-${breakdown.honestTuneOutPenalty}`}
                  negative
                />
              )}
            </div>
          </div>
        )}

        {/* Honest vs Troll Faction Reveal */}
        <div
          className={`rounded-2xl border border-amber-300/20 bg-black/25 text-left ${
            isVictory ? 'mt-2.5 p-2.5' : 'mt-4 p-3'
          }`}
        >
          <div
            className={`text-[11px] font-bold uppercase tracking-wider text-amber-200/75 ${
              isVictory ? 'mb-1.5' : 'mb-2'
            }`}
          >
            Crowd Faction Reveal
          </div>
          <div
            className={`grid grid-cols-1 gap-1.5 ${
              activeFactions.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
            }`}
          >
            {activeFactions.map((f) => (
              <div
                key={f.id}
                className={`flex rounded-lg bg-white/5 px-2.5 py-1.5 text-xs ${
                  activeFactions.length === 3
                    ? 'flex-col items-start gap-1'
                    : 'items-center justify-between'
                }`}
              >
                <span className="font-semibold text-amber-50">
                  {f.displayName}
                  {f.tunedOut && (
                    <span className="ml-1 text-[10px] text-stone-400">
                      (muted)
                    </span>
                  )}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                    f.isHonest
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {f.isHonest ? 'HONEST' : 'TROLL'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Cultural Heritage End-Card on Victory */}
        {isVictory && (
          <p className="mt-2.5 rounded-xl border border-amber-400/20 bg-amber-500/10 p-2.5 text-[11px] leading-snug text-amber-100/85 text-balance">
            {VICTORY_HERITAGE_NOTE}
          </p>
        )}

        {/* Primary Actions */}
        <div
          className={`flex flex-wrap items-center justify-center gap-3 ${
            isVictory ? 'mt-3.5' : 'mt-5'
          }`}
        >
          {isClear && (
            <button
              type="button"
              onClick={onNextRound}
              className="arcade-cta inline-flex cursor-pointer items-center gap-2 rounded-2xl px-7 py-3 text-sm font-extrabold tracking-wide transition"
            >
              Next Round
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
          {isFail && (
            <button
              type="button"
              onClick={onRetryRound}
              className="arcade-cta inline-flex cursor-pointer items-center gap-2 rounded-2xl px-7 py-3 text-sm font-extrabold tracking-wide transition"
            >
              <RotateCcw className="h-4 w-4" />
              Retry Round
            </button>
          )}
          {isVictory && (
            <button
              type="button"
              onClick={onPlayAgain}
              className="arcade-cta inline-flex cursor-pointer items-center gap-2 rounded-2xl px-7 py-3 text-sm font-extrabold tracking-wide transition"
            >
              <RotateCcw className="h-4 w-4" />
              Play Again
            </button>
          )}
          <button
            type="button"
            onClick={onReturnToTitle}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-[#f4c458]/35 bg-white/10 px-5 py-3 text-sm font-semibold text-amber-50 transition hover:bg-white/15"
          >
            <Home className="h-4 w-4 text-[#f4c458]" />
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  negative = false,
  dimmed = false,
}: {
  label: string;
  value: string;
  negative?: boolean;
  dimmed?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-2 ${
        dimmed ? 'opacity-45' : ''
      }`}
    >
      <span className="text-amber-100/75">{label}</span>
      <span
        className={`font-display font-bold tabular-nums ${
          negative ? 'text-rose-300' : 'text-amber-50'
        }`}
      >
        {value}
      </span>
    </div>
  );
}
