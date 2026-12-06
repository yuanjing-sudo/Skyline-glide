import {useState} from 'react';
import {BookOpen, Cpu, ShieldAlert, Sparkles, X} from 'lucide-react';
import {DISTRICTS} from '../game/systems/districts';
import {TRICK_CATALOG} from '../game/systems/trickSystem';

interface SectorCodexModalProps {
  onClose: () => void;
}

type CodexTab = 'pickups' | 'hazards' | 'sectors';

const PICKUP_GUIDE = [
  {
    name: 'Digital Memory Shard (Cyber Skyscrapers)',
    color: 'text-cyan-400',
    summary:
      'Primary cyber-currency scattered across lanes, jump arcs, and tram roofs. Banks permanently for Garage upgrades and charges your in-run Speed Tier every 12 pickups.',
  },
  {
    name: 'Fresh Night-Market Fruits (Strawberry · Banana · Watermelon)',
    color: 'text-rose-400',
    summary:
      'Collected throughout Night City Market. Charges speed tiers and grants +30 base score scaled by your active score multiplier.',
  },
  {
    name: 'Alchemical Sewer Potions (Crimson · Cobalt · Emerald · Violet · Gold)',
    color: 'text-emerald-400',
    summary:
      'Glowing glass flasks hidden along slime channels and overhead tunnel pipes. Grants +35 base score and upgrades your speed tier.',
  },
  {
    name: 'Galaxy Yellow Stars & Meadow Purple / Pink Hearts',
    color: 'text-yellow-300',
    summary:
      'Radiant golden stars along star-to-star sky bridges and luminous purple & pink hearts drifting over meadow flower fields (+45 base score).',
  },
  {
    name: '2x / 3x Score Multipliers, Magnet & Shock Shield',
    color: 'text-amber-400',
    summary:
      'Power medallions appearing across every biome: double or triple all points (stackable to 6x), magnetize lane pickups, or recharge your impact shield.',
  },
];

const HAZARD_GUIDE = [
  {
    name: 'Maglev Express Trams & Laser Gates',
    action: 'Carve, ollie ramps onto roofs, or duck laser beams',
    detail:
      'Cyber Skyscrapers patrol obstacles. Grinding tram roofs or tubular skyrails builds rapid trick combos.',
  },
  {
    name: 'Night-Market Trash Cans & Dumpsters',
    action: 'Carve to open lanes or ollie cleanly over',
    detail:
      'Overflowing metal bins and heavy street dumpsters flanking midnight apartment blocks.',
  },
  {
    name: 'Gradient Slime Monsters',
    action: 'Weave sideways or jump high above the slime wave',
    detail:
      'Gelatinous sewer dwellers featuring head-to-toe color gradients that squish and patrol across lanes.',
  },
  {
    name: 'Dull Space Meteors (Galaxy Run)',
    action: 'Dodge dark asteroids while grabbing bright yellow stars',
    detail:
      'Tumbling non-luminous charcoal asteroids contrasting against the glowing ringed planets and yellow star collectibles.',
  },
  {
    name: 'Fallen Meadow Tree Trunks',
    action: 'Ollie over mossy logs (W / Up / Space)',
    detail:
      'Felled tree trunks across the flower-strewn meadow trail — time your jumps to stay clear and scoop purple & pink hearts.',
  },
  {
    name: 'Sewer Exit Auto-Catapult & Boost Pads',
    action: 'Hit the glowing launch zone automatically at 1,080m',
    detail:
      'Launches your skater skyward out of the underground sewer straight into deep space surrounded by stars and ringed planets.',
  },
];

export function SectorCodexModal({onClose}: SectorCodexModalProps) {
  const [tab, setTab] = useState<CodexTab>('pickups');

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Field Guide and Sector Codex"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-2xl border border-white/15 bg-[#0e1422] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">
              Skyrail Field Guide &amp; Codex
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Master memory shard speed tiers, 2x/3x multiplier stacking, rail grinds, and aerial tricks.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Close codex"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-white/10 px-6 py-3">
          <button
            type="button"
            onClick={() => setTab('pickups')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'pickups'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Shards &amp; Multipliers
          </button>
          <button
            type="button"
            onClick={() => setTab('hazards')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'hazards'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Obstacles &amp; Tricks
          </button>
          <button
            type="button"
            onClick={() => setTab('sectors')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'sectors'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            City Sectors
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {tab === 'pickups' && (
            <div className="space-y-3">
              {PICKUP_GUIDE.map((item) => (
                <div
                  key={item.name}
                  className="rounded-xl border border-white/10 bg-[#131b2e] p-4"
                >
                  <h3 className={`font-display text-sm font-bold ${item.color}`}>
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    {item.summary}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === 'hazards' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {HAZARD_GUIDE.map((h) => (
                  <div
                    key={h.name}
                    className="rounded-xl border border-white/10 bg-[#131b2e] p-4"
                  >
                    <h3 className="font-display text-sm font-bold text-white">
                      {h.name}
                    </h3>
                    <div className="mt-1 text-[11px] font-medium text-cyan-300">
                      {h.action}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      {h.detail}
                    </p>
                  </div>
                ))}
              </div>

              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Cpu className="h-4 w-4 text-cyan-400" />
                  <span>Aerial Trick Moveset (Press while airborne)</span>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {Object.entries(TRICK_CATALOG).map(([key, def]) => (
                    <div
                      key={key}
                      className="rounded-xl border border-white/10 bg-[#131b2e] p-3"
                    >
                      <div className="text-xs font-bold text-white">{def.name}</div>
                      <div className="mt-1 font-mono-tabular text-[11px] text-emerald-400">
                        +{def.basePoints} base pts
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        Key:{' '}
                        {key === 'flip'
                          ? 'Q'
                          : key === 'shuvit'
                            ? 'E'
                            : key === 'grab'
                              ? 'R'
                              : 'F'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'sectors' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {DISTRICTS.map((d) => (
                <div
                  key={d.id}
                  className="rounded-xl border border-white/10 bg-[#131b2e] p-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-white">
                      0{d.index}. {d.name}
                    </h3>
                    <span className="font-mono-tabular text-xs font-semibold text-cyan-400">
                      {d.scoreBonusFactor.toFixed(2)}x Score
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">{d.subtitle}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-2.5 font-mono-tabular text-[11px] text-slate-300">
                    <span>Entry: {d.startDistance}m</span>
                    <span>Speed +{Math.round(d.speedBonus * 3.6)} km/h</span>
                    <span>Moving Trams: {Math.round(d.movingTramChance * 100)}%</span>
                    <span>Drones: {Math.round(d.droneChance * 100)}%</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
