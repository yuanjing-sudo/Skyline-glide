import {Award, BookOpen, FlaskConical, Play, SlidersHorizontal} from 'lucide-react';
import {getChassisSpec} from '../game/systems/boardsCatalog';
import {
  getDailyChallengeSpec,
  RUN_MODES,
  type RunModeId,
} from '../game/systems/dailyChallenges';
import {DISTRICTS} from '../game/systems/districts';
import type {DeckChassisId, DistrictId} from '../game/types';

interface MainMenuOverlayProps {
  highScore: number;
  shardBank: number;
  equippedChassis: DeckChassisId;
  selectedRunMode: RunModeId;
  startingBiome: DistrictId;
  claimableMissionsCount: number;
  dailyClaimed: boolean;
  onSelectRunMode: (mode: RunModeId) => void;
  onSelectStartingBiome: (biome: DistrictId) => void;
  onStartRun: () => void;
  onOpenGarage: () => void;
  onOpenChallenges: () => void;
  onOpenCodex: () => void;
  onOpenTrickLab: () => void;
}

export function MainMenuOverlay({
  highScore,
  shardBank,
  equippedChassis,
  selectedRunMode,
  startingBiome,
  claimableMissionsCount,
  dailyClaimed,
  onSelectRunMode,
  onSelectStartingBiome,
  onStartRun,
  onOpenGarage,
  onOpenChallenges,
  onOpenCodex,
  onOpenTrickLab,
}: MainMenuOverlayProps) {
  const board = getChassisSpec(equippedChassis);
  const daily = getDailyChallengeSpec();

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center p-4">
      <div className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-white/15 bg-[#0b101b]/92 p-7 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-cyan-400">
            <span>Cyber Skyrail Runner</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-slate-300">
              Deck: {board.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-slate-300">
              Best {highScore.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenTrickLab}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-cyan-300"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              Trick Lab
            </button>
            <button
              type="button"
              onClick={onOpenCodex}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-cyan-300"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Field Guide
            </button>
          </div>
        </div>

        <h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
          Skate from cyber towers into galaxies &amp; blossom meadows.
        </h1>

        <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
          Carve past skyscrapers for memory shards, hit the night market for fresh fruits,
          grab potions past gradient slime monsters, catapult into a galaxy star run, and
          finish through a starry flower meadow collecting purple &amp; pink hearts.
        </p>

        {/* Starting Biome Selector */}
        <div className="mt-4">
          <div className="text-xs font-medium text-slate-400">
            Starting Biome (Seamless Progression or Direct Drop)
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
            {DISTRICTS.map((d) => {
              const active = startingBiome === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onSelectStartingBiome(d.id)}
                  className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                    active
                      ? 'border-cyan-400/70 bg-cyan-500/15 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <div className="font-mono-tabular text-[10px] text-cyan-300">
                    0{d.index}
                  </div>
                  <div className="truncate text-[11px] font-bold">{d.name}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Run Mode Selector */}
        <div className="mt-4">
          <div className="text-xs font-medium text-slate-400">Select Run Mode</div>
          <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {RUN_MODES.map((m) => {
              const active = selectedRunMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectRunMode(m.id)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-cyan-400/70 bg-cyan-500/15 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <div className="text-xs font-bold">{m.name}</div>
                  <div className="mt-0.5 text-[11px] text-slate-400 line-clamp-2">
                    {m.tagline}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Circuit Briefing */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/25 bg-amber-950/20 px-4 py-2.5 text-xs">
          <div>
            <span className="font-semibold text-amber-300">{daily.title}</span>
            <span className="ml-2 text-slate-300">{daily.description}</span>
          </div>
          <span className="font-mono-tabular font-semibold text-emerald-400">
            {dailyClaimed ? 'Completed' : `+${daily.bonusShards} Shards`}
          </span>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onStartRun}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-400"
          >
            <Play className="h-4 w-4 fill-current" />
            Start Run
          </button>
          <button
            type="button"
            onClick={onOpenGarage}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Garage ({shardBank})
          </button>
          <button
            type="button"
            onClick={onOpenChallenges}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
          >
            <Award className="h-4 w-4 text-amber-400" />
            Challenges
            {claimableMissionsCount > 0 && (
              <span className="font-mono-tabular text-xs font-bold text-emerald-400">
                +{claimableMissionsCount}
              </span>
            )}
          </button>
        </div>

        <div className="mt-4 border-t border-white/10 pt-3.5 text-xs leading-relaxed text-slate-400">
          Steer: A / D or Arrows · Jump: W / Space · Duck / Fast-Fall: S / Down · Mid-Air
          Tricks: Q (Kickflip), E (360 Shuvit), R (Grab), F (Overdrive Spin)
        </div>
      </div>
    </div>
  );
}
