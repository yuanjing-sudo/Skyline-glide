import {useState} from 'react';
import {Check, Gauge, Layers, Palette, Sliders, X} from 'lucide-react';
import {
  BOARD_CHASSIS_CATALOG,
  BOARD_LIVERY_CATALOG,
  UPGRADE_CATALOG,
} from '../game/systems/boardsCatalog';
import {
  UPGRADE_COSTS,
  type BoardUpgrades,
  type DeckChassisId,
  type DeckLiveryId,
} from '../game/types';
import {BoardPreviewCanvas} from './BoardPreviewCanvas';

interface GarageModalProps {
  upgrades: BoardUpgrades;
  shardBank: number;
  equippedChassis: DeckChassisId;
  equippedLivery: DeckLiveryId;
  unlockedChassis: DeckChassisId[];
  unlockedLiveries: DeckLiveryId[];
  onUpgrade: (key: keyof BoardUpgrades) => void;
  onSelectChassis: (id: DeckChassisId) => void;
  onSelectLivery: (id: DeckLiveryId) => void;
  onClose: () => void;
}

type GarageTab = 'systems' | 'chassis' | 'liveries';

export function GarageModal({
  upgrades,
  shardBank,
  equippedChassis,
  equippedLivery,
  unlockedChassis,
  unlockedLiveries,
  onUpgrade,
  onSelectChassis,
  onSelectLivery,
  onClose,
}: GarageModalProps) {
  const [tab, setTab] = useState<GarageTab>('systems');

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Board Garage and Upgrades"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl border border-white/15 bg-[#0e1422] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">
              Board Garage &amp; Systems
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Invest digital memory shards into speed tiers, hover-deck frames, and liveries.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[11px] text-slate-400">Memory Shard Bank</div>
              <div className="font-mono-tabular text-lg font-bold text-cyan-400">
                {shardBank.toLocaleString()}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Close garage"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-white/10 px-6 py-3">
          <button
            type="button"
            onClick={() => setTab('systems')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'systems'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            System Upgrades
          </button>
          <button
            type="button"
            onClick={() => setTab('chassis')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'chassis'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Hover-Decks ({unlockedChassis.length}/{BOARD_CHASSIS_CATALOG.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('liveries')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'liveries'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Palette className="h-3.5 w-3.5" />
            Deck Liveries ({unlockedLiveries.length}/{BOARD_LIVERY_CATALOG.length})
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="overflow-y-auto p-6">
          {(tab === 'chassis' || tab === 'liveries') && (
            <div className="mb-5">
              <BoardPreviewCanvas
                chassisId={equippedChassis}
                liveryId={equippedLivery}
              />
            </div>
          )}
          {tab === 'systems' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {UPGRADE_CATALOG.map((item) => {
                const level = upgrades[item.key];
                const isMax = level >= 5;
                const cost = isMax ? 0 : UPGRADE_COSTS[level];
                const canAfford = !isMax && shardBank >= cost;

                return (
                  <div
                    key={item.key}
                    className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#131b2e] p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Gauge className="h-4 w-4 text-cyan-400" />
                          <h3 className="font-display text-base font-semibold text-white">
                            {item.title}
                          </h3>
                        </div>
                        <span className="font-mono-tabular text-xs font-medium text-slate-400">
                          Lv {level} / 5
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-400">
                        {item.effect}
                      </p>
                      <div className="mt-1.5 text-[11px] font-medium text-cyan-300">
                        {item.bonusPerLevel}
                      </div>

                      <div className="mt-3 flex gap-1.5">
                        {[1, 2, 3, 4, 5].map((pip) => (
                          <div
                            key={pip}
                            className={`h-1.5 flex-1 rounded-sm ${
                              pip <= level ? 'bg-cyan-400' : 'bg-white/10'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                      <span className="font-mono-tabular text-xs text-slate-300">
                        {isMax ? 'Max Level' : `${cost} Shards`}
                      </span>
                      <button
                        type="button"
                        disabled={isMax || !canAfford}
                        onClick={() => onUpgrade(item.key)}
                        className={`whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                          isMax
                            ? 'cursor-default bg-white/5 text-slate-500'
                            : canAfford
                              ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                              : 'cursor-not-allowed bg-white/5 text-slate-500'
                        }`}
                      >
                        {isMax ? 'Maxed' : 'Upgrade'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'chassis' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {BOARD_CHASSIS_CATALOG.map((board) => {
                const isUnlocked = unlockedChassis.includes(board.id);
                const isEquipped = equippedChassis === board.id;
                const canAfford = shardBank >= board.unlockCost;

                return (
                  <div
                    key={board.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 ${
                      isEquipped
                        ? 'border-cyan-400/60 bg-[#142238]'
                        : 'border-white/10 bg-[#131b2e]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-white">
                          {board.name}
                        </h3>
                        <span className="font-mono-tabular text-[11px] text-slate-400">
                          {board.thrusterCount} Thrusters
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                        {board.tagline}
                      </p>

                      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-slate-300 font-mono-tabular">
                        <span>Speed +{Math.round(board.baseSpeedBonus * 3.6)} km/h</span>
                        <span>Carve +{board.carveBonus.toFixed(1)}</span>
                        <span>Jump +{board.jumpBonus.toFixed(1)}</span>
                        <span>Magnet +{board.magnetBonus.toFixed(1)}m</span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                      <span className="font-mono-tabular text-xs text-slate-300">
                        {isUnlocked ? 'Unlocked' : `${board.unlockCost} Shards`}
                      </span>
                      <button
                        type="button"
                        disabled={!isUnlocked && !canAfford}
                        onClick={() => onSelectChassis(board.id)}
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                          isEquipped
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                            : isUnlocked
                              ? 'bg-white/10 text-white hover:bg-white/20'
                              : canAfford
                                ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                                : 'cursor-not-allowed bg-white/5 text-slate-500'
                        }`}
                      >
                        {isEquipped && <Check className="h-3.5 w-3.5" />}
                        {isEquipped
                          ? 'Equipped'
                          : isUnlocked
                            ? 'Equip Deck'
                            : 'Unlock Deck'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'liveries' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {BOARD_LIVERY_CATALOG.map((livery) => {
                const isUnlocked = unlockedLiveries.includes(livery.id);
                const isEquipped = equippedLivery === livery.id;
                const canAfford = shardBank >= livery.unlockCost;

                return (
                  <div
                    key={livery.id}
                    className={`flex items-center justify-between gap-4 rounded-xl border p-4 ${
                      isEquipped
                        ? 'border-cyan-400/60 bg-[#142238]'
                        : 'border-white/10 bg-[#131b2e]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="h-9 w-9 shrink-0 rounded-lg border border-white/20"
                        style={{backgroundColor: livery.swatchCss}}
                        aria-hidden="true"
                      />
                      <div>
                        <h3 className="font-display text-sm font-bold text-white">
                          {livery.name}
                        </h3>
                        <div className="font-mono-tabular text-xs text-slate-400">
                          {isUnlocked ? 'Unlocked' : `${livery.unlockCost} Shards`}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!isUnlocked && !canAfford}
                      onClick={() => onSelectLivery(livery.id)}
                      className={`whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                        isEquipped
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                          : isUnlocked
                            ? 'bg-white/10 text-white hover:bg-white/20'
                            : canAfford
                              ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                              : 'cursor-not-allowed bg-white/5 text-slate-500'
                      }`}
                    >
                      {isEquipped ? 'Equipped' : isUnlocked ? 'Equip' : 'Unlock'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
