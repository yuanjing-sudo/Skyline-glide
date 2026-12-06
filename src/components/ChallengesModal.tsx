import {useState} from 'react';
import {Award, CheckCircle2, History, Target, X} from 'lucide-react';
import {DISTRICTS} from '../game/systems/districts';
import {
  CHALLENGE_TIERS,
  type CareerStats,
  type MissionProgress,
  type RunHistoryEntry,
} from '../game/types';

interface ChallengesModalProps {
  highScore: number;
  missions: MissionProgress[];
  career: CareerStats;
  runHistory: RunHistoryEntry[];
  onClaimMission: (missionId: string) => void;
  onClose: () => void;
}

type ChallengeTab = 'missions' | 'ranks' | 'career';

export function ChallengesModal({
  highScore,
  missions,
  career,
  runHistory,
  onClaimMission,
  onClose,
}: ChallengesModalProps) {
  const [tab, setTab] = useState<ChallengeTab>('missions');

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Challenges and Career Telemetry"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-2xl border border-white/15 bg-[#0e1422] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">
              High-Score Challenges &amp; Career
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Complete run objectives for bonus Digital Memory Shards and climb the challenge ladder.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Close challenges"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-white/10 px-6 py-3">
          <button
            type="button"
            onClick={() => setTab('missions')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'missions'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Target className="h-3.5 w-3.5" />
            Missions
          </button>
          <button
            type="button"
            onClick={() => setTab('ranks')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'ranks'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            Challenge Ladder &amp; Sectors
          </button>
          <button
            type="button"
            onClick={() => setTab('career')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'career'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Career &amp; Runs
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {tab === 'missions' && (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {missions.map((m) => {
                const pct = Math.min(
                  100,
                  Math.round((m.current / Math.max(1, m.target)) * 100),
                );
                return (
                  <div
                    key={m.id}
                    className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#131b2e] p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-bold text-white">
                          {m.title}
                        </h3>
                        <span className="font-mono-tabular text-xs font-semibold text-cyan-400">
                          +{m.rewardShards} Shards
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-400">
                        {m.description}
                      </p>
                      <div className="mt-3 flex items-center justify-between text-[11px] font-mono-tabular text-slate-300">
                        <span>
                          {m.current.toLocaleString()} / {m.target.toLocaleString()}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className={`h-full ${
                            m.completed ? 'bg-emerald-400' : 'bg-cyan-400'
                          }`}
                          style={{width: `${pct}%`}}
                        />
                      </div>
                    </div>

                    <div className="mt-3.5 flex justify-end">
                      {m.claimed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Claimed
                        </span>
                      ) : m.completed ? (
                        <button
                          type="button"
                          onClick={() => onClaimMission(m.id)}
                          className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                        >
                          Claim +{m.rewardShards} Shards
                        </button>
                      ) : (
                        <span className="text-xs text-slate-500">In Progress</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'ranks' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-sm font-semibold text-white">
                  High-Score Challenge Ladder
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {CHALLENGE_TIERS.map((tier) => {
                    const cleared = highScore >= tier.target;
                    return (
                      <div
                        key={tier.rank}
                        className={`rounded-xl border p-3.5 ${
                          cleared
                            ? 'border-emerald-400/40 bg-emerald-950/20'
                            : 'border-white/10 bg-[#131b2e]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm font-bold text-white">
                            {tier.rank}
                          </span>
                          {cleared && (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          )}
                        </div>
                        <div className="mt-1 font-mono-tabular text-xs text-slate-300">
                          {tier.target.toLocaleString()} pts
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-white">
                  Cyber-City Sectors
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {DISTRICTS.map((d) => (
                    <div
                      key={d.id}
                      className="rounded-xl border border-white/10 bg-[#131b2e] p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-bold text-white">
                          0{d.index}. {d.name}
                        </span>
                        <span className="font-mono-tabular text-xs text-cyan-400">
                          {d.scoreBonusFactor.toFixed(2)}x Base
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{d.subtitle}</p>
                      <div className="mt-2 font-mono-tabular text-[11px] text-slate-400">
                        Starts at {d.startDistance.toLocaleString()}m
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'career' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-white/10 bg-[#131b2e] p-3.5">
                  <div className="text-[11px] text-slate-400">Best Score</div>
                  <div className="mt-1 font-mono-tabular text-lg font-bold text-white">
                    {highScore.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#131b2e] p-3.5">
                  <div className="text-[11px] text-slate-400">Total Distance</div>
                  <div className="mt-1 font-mono-tabular text-lg font-bold text-cyan-400">
                    {career.totalDistance.toLocaleString()}m
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#131b2e] p-3.5">
                  <div className="text-[11px] text-slate-400">Shards Mined</div>
                  <div className="mt-1 font-mono-tabular text-lg font-bold text-white">
                    {career.totalShardsMined.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#131b2e] p-3.5">
                  <div className="text-[11px] text-slate-400">Peak Velocity</div>
                  <div className="mt-1 font-mono-tabular text-lg font-bold text-amber-400">
                    {career.highestSpeedKmh} km/h
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#131b2e] p-3.5">
                  <div className="text-[11px] text-slate-400">Tricks Landed</div>
                  <div className="mt-1 font-mono-tabular text-lg font-bold text-white">
                    {career.totalTricksLanded}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#131b2e] p-3.5">
                  <div className="text-[11px] text-slate-400">Near Misses</div>
                  <div className="mt-1 font-mono-tabular text-lg font-bold text-white">
                    {career.totalNearMisses}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#131b2e] p-3.5">
                  <div className="text-[11px] text-slate-400">Rail Grind</div>
                  <div className="mt-1 font-mono-tabular text-lg font-bold text-white">
                    {career.totalGrindMeters}m
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#131b2e] p-3.5">
                  <div className="text-[11px] text-slate-400">Peak Multiplier</div>
                  <div className="mt-1 font-mono-tabular text-lg font-bold text-red-400">
                    {career.highestMultiplier}x
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-white">
                  Recent Runs
                </h3>
                {runHistory.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-400">
                    Complete a run to record telemetry history here.
                  </p>
                ) : (
                  <div className="mt-2.5 divide-y divide-white/10 rounded-xl border border-white/10 bg-[#131b2e]">
                    {runHistory.slice(0, 8).map((entry) => (
                      <div
                        key={entry.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono-tabular font-bold text-white">
                            {entry.score.toLocaleString()} pts
                          </span>
                          <span className="text-slate-400">{entry.rank}</span>
                          <span className="text-slate-500">·</span>
                          <span className="text-cyan-300">{entry.districtName}</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono-tabular text-slate-400">
                          <span>{entry.distance}m</span>
                          <span>{entry.shards} shards</span>
                          <span>{entry.peakMultiplier}x max</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
