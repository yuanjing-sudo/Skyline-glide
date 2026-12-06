import {Shield, Magnet} from 'lucide-react';
import type {RunTelemetry} from '../game/types';

interface TelemetryHudProps {
  telemetry: RunTelemetry;
}

export function TelemetryHud({telemetry}: TelemetryHudProps) {
  const multiplierAccent =
    telemetry.multiplier >= 6
      ? 'text-cyan-300 border-cyan-400/50'
      : telemetry.multiplier >= 4
        ? 'text-amber-300 border-amber-400/50'
        : telemetry.multiplier === 3
          ? 'text-red-400 border-red-400/50'
          : telemetry.multiplier === 2
            ? 'text-amber-400 border-amber-400/50'
            : 'text-slate-300 border-white/10';

  const multiplierBarColor =
    telemetry.multiplier >= 6
      ? 'bg-cyan-400'
      : telemetry.multiplier === 3
        ? 'bg-red-500'
        : 'bg-amber-400';

  const challengeProgress = Math.min(
    100,
    Math.round((telemetry.score / Math.max(1, telemetry.challengeTarget)) * 100),
  );

  const calloutToneClass =
    telemetry.recentCallout?.tone === 'red'
      ? 'text-red-300 border-red-400/40'
      : telemetry.recentCallout?.tone === 'amber'
        ? 'text-amber-300 border-amber-400/40'
        : telemetry.recentCallout?.tone === 'emerald'
          ? 'text-emerald-300 border-emerald-400/40'
          : 'text-cyan-300 border-cyan-400/40';

  return (
    <>
      <div className="pointer-events-auto hidden md:flex items-center gap-5 rounded-xl border border-white/12 bg-[#0b101b]/92 px-5 py-2">
        {/* Score & Challenge Progress */}
        <div>
          <div className="flex items-baseline gap-2 text-[11px] text-slate-400">
            <span>Score</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-slate-300">
              {telemetry.challengeRank} {telemetry.challengeTarget.toLocaleString()}
            </span>
          </div>
          <div className="font-display font-mono-tabular text-2xl font-bold leading-tight text-white">
            {telemetry.score.toLocaleString()}
          </div>
          <div className="mt-1 h-1 w-32 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-cyan-400"
              style={{width: `${challengeProgress}%`}}
            />
          </div>
        </div>

        <div className="h-9 w-px bg-white/10" aria-hidden="true" />

        {/* 2x / 3x / 6x Score Multiplier */}
        <div className={`rounded-lg border px-3 py-1 ${multiplierAccent}`}>
          <div className="text-[11px] text-slate-400">Multiplier</div>
          <div className="flex items-baseline gap-2">
            <span className="font-display font-mono-tabular text-xl font-bold">
              {telemetry.multiplier}x
            </span>
            {telemetry.multiplier > 1 && (
              <span className="font-mono-tabular text-xs text-slate-300">
                {telemetry.multiplierTimeLeft.toFixed(1)}s
              </span>
            )}
          </div>
          {telemetry.multiplier > 1 && (
            <div className="mt-1 h-1 w-16 overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full ${multiplierBarColor}`}
                style={{
                  width: `${Math.min(
                    100,
                    (telemetry.multiplierTimeLeft /
                      Math.max(1, telemetry.multiplierMaxTime)) *
                      100,
                  )}%`,
                }}
              />
            </div>
          )}
        </div>

        <div className="h-9 w-px bg-white/10" aria-hidden="true" />

        {/* Biome Collectibles & Speed Tier */}
        <div>
          <div className="flex items-baseline gap-2 text-[11px] text-slate-400">
            <span>{telemetry.collectibleLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="text-cyan-300">
              Tier {telemetry.speedTier} {telemetry.speedTierLabel}
            </span>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="font-display font-mono-tabular text-xl font-bold text-cyan-400">
              {telemetry.shardsCollected}
            </span>
            <span className="font-mono-tabular text-xs text-slate-300">
              {telemetry.speedKmh} km/h
            </span>
          </div>
          <div className="mt-1 h-1 w-28 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-cyan-400"
              style={{width: `${Math.round(telemetry.speedChargeProgress * 100)}%`}}
            />
          </div>
        </div>

        <div className="h-9 w-px bg-white/10" aria-hidden="true" />

        {/* Biome & Active Systems */}
        <div className="min-w-[132px]">
          <div className="text-[11px] text-slate-400">
            Biome 0{telemetry.districtIndex} · {telemetry.distance}m
          </div>
          <div className="text-xs font-semibold text-white">
            {telemetry.catapultActive ? 'Skyward Catapult!' : telemetry.districtName}
          </div>
          <div className="mt-1.5 flex items-center gap-3 text-[11px]">
            <span
              className={`inline-flex items-center gap-1 ${
                telemetry.shieldActive ? 'text-emerald-400' : 'text-slate-500'
              }`}
            >
              <Shield className="h-3 w-3" />
              {telemetry.shieldActive
                ? 'Shield Ready'
                : `${Math.round(telemetry.shieldRechargeProgress * 100)}%`}
            </span>
            {telemetry.magnetActive && (
              <span className="inline-flex items-center gap-1 font-mono-tabular text-cyan-300">
                <Magnet className="h-3 w-3" />
                {telemetry.magnetTimeLeft.toFixed(0)}s
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Transient Trick / Multiplier / Sector Callout Banner */}
      {telemetry.recentCallout && (
        <div
          key={telemetry.recentCallout.id}
          className={`pointer-events-none fixed left-1/2 top-22 z-20 -translate-x-1/2 rounded-lg border bg-[#0b101b]/92 px-4 py-1.5 text-xs font-semibold shadow-lg ${calloutToneClass}`}
        >
          <span>{telemetry.recentCallout.label}</span>
          {telemetry.recentCallout.points > 0 && (
            <span className="ml-2 font-mono-tabular text-white">
              +{telemetry.recentCallout.points.toLocaleString()}
            </span>
          )}
        </div>
      )}
    </>
  );
}
