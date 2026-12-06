import {useMemo, useState} from 'react';
import {BOARD_CHASSIS_CATALOG} from '../game/systems/boardsCatalog';
import {DISTRICTS} from '../game/systems/districts';
import {computeBoardPerformance} from '../game/systems/sectorBenchmarks';
import type {BoardUpgrades, DeckChassisId, DistrictId} from '../game/types';

interface SynergyMatrixPanelProps {
  equippedChassis: DeckChassisId;
  upgrades: BoardUpgrades;
}

export function SynergyMatrixPanel({
  equippedChassis,
  upgrades,
}: SynergyMatrixPanelProps) {
  const [selectedDistrictId, setSelectedDistrictId] =
    useState<DistrictId>('neon_transit');

  const selectedDistrict = useMemo(
    () =>
      DISTRICTS.find((d) => d.id === selectedDistrictId) ?? DISTRICTS[0],
    [selectedDistrictId],
  );

  const rows = useMemo(
    () =>
      BOARD_CHASSIS_CATALOG.map((chassis) => {
        const perf = computeBoardPerformance(
          chassis.id,
          upgrades,
          selectedDistrict,
        );
        return {
          chassis,
          perf,
          isEquipped: chassis.id === equippedChassis,
        };
      }),
    [equippedChassis, upgrades, selectedDistrict],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-sm font-bold text-white">
            Hover-Deck Performance Matrix
          </h3>
          <p className="text-xs text-slate-400">
            Live comparison across all six chassis frames with your current upgrade levels.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {DISTRICTS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedDistrictId(d.id)}
              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                selectedDistrictId === d.id
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              0{d.index}. {d.name}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#131b2e]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-[11px] text-slate-400">
              <th className="px-3.5 py-2.5 font-medium">Chassis</th>
              <th className="px-3 py-2.5 font-medium">Cruise T1</th>
              <th className="px-3 py-2.5 font-medium">Overdrive T4</th>
              <th className="px-3 py-2.5 font-medium">Boost Peak</th>
              <th className="px-3 py-2.5 font-medium">Carve ms</th>
              <th className="px-3 py-2.5 font-medium">Jump Apex</th>
              <th className="px-3 py-2.5 font-medium">Magnet</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10 font-mono-tabular">
            {rows.map(({chassis, perf, isEquipped}) => (
              <tr
                key={chassis.id}
                className={isEquipped ? 'bg-cyan-500/10 text-white' : 'text-slate-300'}
              >
                <td className="px-3.5 py-2.5 font-sans">
                  <div className="flex items-center gap-2 font-semibold">
                    <span>{chassis.name}</span>
                    {isEquipped && (
                      <span className="text-[11px] text-cyan-400">
                        Active
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-2.5">{perf.tierSpeedsKmh[0]} km/h</td>
                <td className="px-3 py-2.5 text-amber-300">
                  {perf.tierSpeedsKmh[3]} km/h
                </td>
                <td className="px-3 py-2.5 text-cyan-300">
                  {perf.boostPeakKmh} km/h
                </td>
                <td className="px-3 py-2.5">{perf.carveTransitionMs} ms</td>
                <td className="px-3 py-2.5">{perf.jumpApexMeters} m</td>
                <td className="px-3 py-2.5 text-emerald-300">
                  {perf.activeMagnetRadiusM} m
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#131b2e] p-3.5">
          <div className="text-[11px] text-slate-400">Capacitor Window</div>
          <div className="mt-1 font-mono-tabular text-base font-bold text-amber-400">
            {rows[0].perf.multiplierDurationSec}s
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            Duration for 2x / 3x / 6x score multipliers
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#131b2e] p-3.5">
          <div className="text-[11px] text-slate-400">Shield Recharge</div>
          <div className="mt-1 font-mono-tabular text-base font-bold text-emerald-400">
            {rows[0].perf.shieldCooldownSec}s
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            Recovery after absorbing a barrier or tram hit
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#131b2e] p-3.5">
          <div className="text-[11px] text-slate-400">Gyro Trick Multiplier</div>
          <div className="mt-1 font-mono-tabular text-base font-bold text-cyan-400">
            {rows[0].perf.gyroBonusFactor}x
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            Aerial flip, shuvit, grab &amp; spin score scaling
          </div>
        </div>
      </div>
    </div>
  );
}
