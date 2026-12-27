import { VolumeX } from 'lucide-react';
import type { CrowdFaction } from '../engine/types';

interface TunedOutChipsProps {
  factions: CrowdFaction[];
}

/** Compact strip below the top bar reminding players which factions they muted. */
export function TunedOutChips({ factions }: TunedOutChipsProps) {
  const muted = factions.filter((f) => f.isActive && f.tunedOut);
  if (muted.length === 0) return null;

  return (
    <div className="pointer-events-none absolute left-3 top-14 z-10 flex flex-wrap items-center gap-1.5 sm:left-4">
      <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-rose-200/80">
        Tuned out
      </span>
      {muted.map((f) => (
        <span
          key={f.id}
          className="inline-flex items-center gap-1 rounded-full border border-rose-400/45 bg-stone-950/75 px-2 py-0.5 text-[10px] font-bold text-rose-200 backdrop-blur-sm"
        >
          <VolumeX className="h-3 w-3 text-rose-400" />
          {f.displayName}
        </span>
      ))}
    </div>
  );
}
