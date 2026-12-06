import {Award, RotateCcw, SlidersHorizontal} from 'lucide-react';
import type {RunTelemetry} from '../game/types';

interface PauseOverlayProps {
  telemetry: RunTelemetry;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export function PauseOverlay({
  telemetry,
  onResume,
  onRestart,
  onMainMenu,
}: PauseOverlayProps) {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/65 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#0e1422] p-6 text-center shadow-2xl">
        <h2 className="font-display text-2xl font-bold text-white">Run Paused</h2>
        <p className="mt-1 font-mono-tabular text-xs text-slate-400">
          {telemetry.score.toLocaleString()} pts · {telemetry.distance}m ·{' '}
          {telemetry.shardsCollected} shards
        </p>
        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400"
          >
            Resume Run
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
          >
            Restart Run
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="w-full rounded-xl border border-white/10 px-5 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/5"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverOverlayProps {
  telemetry: RunTelemetry;
  shardBank: number;
  isNewRecord: boolean;
  claimableMissionsCount: number;
  onPlayAgain: () => void;
  onOpenGarage: () => void;
  onOpenChallenges: () => void;
}

export function GameOverOverlay({
  telemetry,
  shardBank,
  isNewRecord,
  claimableMissionsCount,
  onPlayAgain,
  onOpenGarage,
  onOpenChallenges,
}: GameOverOverlayProps) {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0e1422] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            Run Complete · Sector 0{telemetry.districtIndex} {telemetry.districtName}
          </span>
          {isNewRecord && (
            <span className="font-semibold text-amber-400">New High Score</span>
          )}
        </div>

        <div className="mt-2 flex items-baseline justify-between gap-4">
          <h2 className="font-display font-mono-tabular text-4xl font-bold text-white">
            {telemetry.score.toLocaleString()}
          </h2>
          <span className="text-xs font-semibold text-cyan-400">
            {telemetry.challengeRank} Challenge
          </span>
        </div>

        {telemetry.crashReason && (
          <p className="mt-2 text-xs text-red-300">{telemetry.crashReason}</p>
        )}

        <div className="mt-4 grid grid-cols-4 gap-2 border-y border-white/10 py-3.5 text-center">
          <div>
            <div className="text-[11px] text-slate-400">Distance</div>
            <div className="mt-0.5 font-mono-tabular text-sm font-bold text-white">
              {telemetry.distance}m
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Shards</div>
            <div className="mt-0.5 font-mono-tabular text-sm font-bold text-cyan-400">
              +{telemetry.shardsCollected}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Tricks / Grinds</div>
            <div className="mt-0.5 font-mono-tabular text-sm font-bold text-emerald-400">
              {telemetry.tricksLanded} / {telemetry.grindMeters}m
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Peak Speed</div>
            <div className="mt-0.5 font-mono-tabular text-sm font-bold text-amber-400">
              {telemetry.speedKmh} km/h
            </div>
          </div>
        </div>

        {/* Score Breakdown */}
        <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-slate-400 font-mono-tabular">
          <div className="flex justify-between">
            <span>Distance Base</span>
            <span className="text-slate-200">
              {telemetry.distanceScoreTotal.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Shard Yield</span>
            <span className="text-cyan-300">
              {telemetry.shardScoreTotal.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Tricks &amp; Near Misses</span>
            <span className="text-emerald-300">
              {telemetry.trickScoreTotal.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between">
            <span>2x / 3x Multiplier Bonus</span>
            <span className="text-amber-300">
              +{telemetry.multiplierBonusTotal.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
          <button
            type="button"
            onClick={onOpenGarage}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Garage ({shardBank})
          </button>
          <button
            type="button"
            onClick={onOpenChallenges}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10"
          >
            <Award className="h-4 w-4 text-amber-400" />
            Missions
            {claimableMissionsCount > 0 && (
              <span className="font-mono-tabular text-xs font-bold text-emerald-400">
                +{claimableMissionsCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
