import type {RunTelemetry} from '../game/types';

interface TrickComboBarProps {
  telemetry: RunTelemetry;
}

export function TrickComboBar({telemetry}: TrickComboBarProps) {
  if (
    telemetry.comboCount === 0 &&
    !telemetry.isGrinding &&
    telemetry.tricksLanded === 0 &&
    telemetry.nearMisses === 0
  ) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed bottom-20 left-5 z-10 hidden sm:flex flex-col gap-1.5 rounded-xl border border-white/12 bg-[#0b101b]/88 px-4 py-2.5 text-xs">
      <div className="flex items-center gap-3 font-mono-tabular">
        {telemetry.comboCount > 0 && (
          <span className="font-bold text-cyan-400">
            {telemetry.comboCount} Shard Streak
          </span>
        )}
        {telemetry.isGrinding && (
          <span className="font-bold text-amber-400">Grinding Rail</span>
        )}
      </div>

      <div className="flex items-center gap-3 font-mono-tabular text-[11px] text-slate-300">
        <span>Tricks {telemetry.tricksLanded}</span>
        <span className="text-slate-600" aria-hidden="true">
          ·
        </span>
        <span>Grind {telemetry.grindMeters}m</span>
        <span className="text-slate-600" aria-hidden="true">
          ·
        </span>
        <span>Near Miss {telemetry.nearMisses}</span>
      </div>
    </div>
  );
}
