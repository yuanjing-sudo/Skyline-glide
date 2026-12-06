import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Music,
  Pause,
  Play,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {ChallengesModal} from './components/ChallengesModal';
import {GameOverOverlay, PauseOverlay} from './components/PauseAndGameOverOverlays';
import {GarageModal} from './components/GarageModal';
import {GenieWorldView} from './components/GenieWorldView';
import {MainMenuOverlay} from './components/MainMenuOverlay';
import {SectorCodexModal} from './components/SectorCodexModal';
import {TelemetryHud} from './components/TelemetryHud';
import {TrickComboBar} from './components/TrickComboBar';
import {TrickLabModal} from './components/TrickLabModal';
import {SoundEffects} from './game/audio';
import {CyberSkateEngine, type RunEndSummary} from './game/CyberSkateEngine';
import {
  getChassisSpec,
  getLiverySpec,
} from './game/systems/boardsCatalog';
import {
  getDailyChallengeSpec,
  type RunModeId,
} from './game/systems/dailyChallenges';
import {
  buildMissionList,
  MISSION_CATALOG,
  type RunMetricSnapshot,
} from './game/systems/missions';
import {
  createRunHistoryEntry,
  loadSavedState,
  mergeCareerStats,
  saveGameState,
} from './game/systems/runAnalytics';
import {
  UPGRADE_COSTS,
  type AppMode,
  type BoardUpgrades,
  type DeckChassisId,
  type DeckLiveryId,
  type DistrictId,
  type GamePhase,
  type RunTelemetry,
  type SavedGameState,
} from './game/types';

export default function App() {
  const initialSave = useRef<SavedGameState>(loadSavedState());
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CyberSkateEngine | null>(null);
  const audioRef = useRef<SoundEffects | null>(null);

  const [mode, setMode] = useState<AppMode>('arcade');
  const [phase, setPhase] = useState<GamePhase>('menu');
  const [saved, setSaved] = useState<SavedGameState>(initialSave.current);

  const [showGarage, setShowGarage] = useState<boolean>(false);
  const [showChallenges, setShowChallenges] = useState<boolean>(false);
  const [showCodex, setShowCodex] = useState<boolean>(false);
  const [showTrickLab, setShowTrickLab] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);
  const [lastRunSnapshot, setLastRunSnapshot] = useState<
    RunMetricSnapshot | undefined
  >(undefined);

  const daily = useMemo(() => getDailyChallengeSpec(), []);
  const dailyClaimed = saved.claimedDailyDates.includes(daily.dateKey);

  const [telemetry, setTelemetry] = useState<RunTelemetry>({
    score: 0,
    highScore: initialSave.current.highScore,
    distance: 0,
    shardsCollected: 0,
    totalShardBank: initialSave.current.shardBank,
    speedKmh: 79,
    speedTier: 1,
    speedTierLabel: 'Cruise',
    speedChargeProgress: 0,
    multiplier: 1,
    multiplierTimeLeft: 0,
    multiplierMaxTime: 10,
    comboCount: 0,
    challengeTarget: 2500,
    challengeRank: 'Bronze',
    districtId: 'neon_transit',
    districtName: 'Cyber Skyscrapers',
    districtIndex: 1,
    districtProgress: 0,
    biomeTheme: 'cyber',
    collectibleLabel: 'Memory Shards',
    catapultActive: false,
    shieldActive: true,
    shieldRechargeProgress: 1,
    magnetActive: false,
    magnetTimeLeft: 0,
    isGrinding: false,
    grindMeters: 0,
    tricksLanded: 0,
    nearMisses: 0,
    trickScoreTotal: 0,
    shardScoreTotal: 0,
    distanceScoreTotal: 0,
    multiplierBonusTotal: 0,
    recentCallout: null,
    crashReason: '',
  });

  // Persist entire save state cleanly
  useEffect(() => {
    saveGameState(saved);
  }, [saved]);

  // Keep engine synced with board upgrades, chassis, and livery
  useEffect(() => {
    engineRef.current?.setConfiguration(
      saved.upgrades,
      saved.equippedChassis,
      saved.equippedLivery,
    );
  }, [saved.upgrades, saved.equippedChassis, saved.equippedLivery]);

  useEffect(() => {
    engineRef.current?.syncShardBank(saved.shardBank);
  }, [saved.shardBank]);

  useEffect(() => {
    engineRef.current?.setRunMode(saved.selectedRunMode);
  }, [saved.selectedRunMode]);

  useEffect(() => {
    engineRef.current?.setStartingBiome(saved.startingBiome);
  }, [saved.startingBiome]);

  useEffect(() => {
    audioRef.current?.setMuted(saved.sfxMuted);
    audioRef.current?.setMusicEnabled(saved.musicEnabled);
  }, [saved.sfxMuted, saved.musicEnabled]);

  const evaluateMissionsForRun = useCallback((snap: RunMetricSnapshot) => {
    setSaved((prev) => {
      const nextCompleted = new Set(prev.completedMissionIds);
      let changed = false;
      for (const m of MISSION_CATALOG) {
        if (nextCompleted.has(m.id)) continue;
        let val = 0;
        switch (m.metric) {
          case 'shards_run':
            val = snap.shardsCollected;
            break;
          case 'distance_run':
            val = snap.distance;
            break;
          case 'tricks_run':
            val = snap.tricksLanded;
            break;
          case 'nearmiss_run':
            val = snap.nearMisses;
            break;
          case 'grind_run':
            val = snap.grindMeters;
            break;
          case 'multiplier_peak':
            val = snap.peakMultiplier;
            break;
          case 'score_run':
            val = snap.score;
            break;
          case 'speed_tier':
            val = snap.peakSpeedTier;
            break;
        }
        if (val >= m.target) {
          nextCompleted.add(m.id);
          changed = true;
        }
      }
      if (!changed) return prev;
      return {
        ...prev,
        completedMissionIds: Array.from(nextCompleted),
      };
    });
  }, []);

  const handleRunFinished = useCallback(
    (summary: RunEndSummary) => {
      const snap: RunMetricSnapshot = {
        shardsCollected: summary.shardsCollected,
        distance: summary.distance,
        tricksLanded: summary.tricksLanded,
        nearMisses: summary.nearMisses,
        grindMeters: summary.grindMeters,
        peakMultiplier: summary.peakMultiplier,
        score: summary.score,
        peakSpeedTier: summary.peakSpeedTier,
      };
      setLastRunSnapshot(snap);
      evaluateMissionsForRun(snap);

      setSaved((prev) => {
        const entry = createRunHistoryEntry({
          score: summary.score,
          distance: summary.distance,
          shards: summary.shardsCollected,
          peakSpeedKmh: summary.peakSpeedKmh,
          peakMultiplier: summary.peakMultiplier,
          tricksLanded: summary.tricksLanded,
          districtName: summary.districtName,
        });
        const clearedDaily =
          prev.selectedRunMode === daily.modeId &&
          summary.score >= daily.targetScore &&
          !prev.claimedDailyDates.includes(daily.dateKey);
        return {
          ...prev,
          highScore: Math.max(prev.highScore, summary.score),
          shardBank: clearedDaily
            ? prev.shardBank + daily.bonusShards
            : prev.shardBank,
          claimedDailyDates: clearedDaily
            ? [...prev.claimedDailyDates, daily.dateKey]
            : prev.claimedDailyDates,
          career: mergeCareerStats(prev.career, {
            distance: summary.distance,
            shards: summary.shardsCollected,
            tricks: summary.tricksLanded,
            nearMisses: summary.nearMisses,
            grindMeters: summary.grindMeters,
            peakSpeedKmh: summary.peakSpeedKmh,
            peakMultiplier: summary.peakMultiplier,
            peakCombo: summary.peakCombo,
          }),
          runHistory: [entry, ...prev.runHistory].slice(0, 20),
        };
      });
    },
    [evaluateMissionsForRun, daily],
  );

  // Mount Three.js engine in Arcade mode
  useEffect(() => {
    if (mode !== 'arcade' || !mountRef.current) return;

    const audio = new SoundEffects();
    audio.setMuted(saved.sfxMuted);
    audio.setMusicEnabled(saved.musicEnabled);
    audioRef.current = audio;

    const engine = new CyberSkateEngine(
      mountRef.current,
      saved.upgrades,
      saved.equippedChassis,
      saved.equippedLivery,
      saved.shardBank,
      saved.highScore,
      {
        onPhaseChange: (nextPhase) => {
          setPhase(nextPhase);
          if (nextPhase === 'playing') {
            setIsNewRecord(false);
          }
        },
        onTelemetry: (next) => {
          setTelemetry(next);
          if (next.highScore > saved.highScore) {
            setSaved((prev) => {
              if (next.highScore > prev.highScore) {
                setIsNewRecord(true);
                return {...prev, highScore: next.highScore};
              }
              return prev;
            });
          }
        },
        onBankChange: (newBank) => {
          setSaved((prev) => ({...prev, shardBank: newBank}));
        },
        onRunFinished: handleRunFinished,
      },
      audio,
    );
    engine.setRunMode(saved.selectedRunMode);
    engine.setStartingBiome(saved.startingBiome);

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
      audio.dispose();
      audioRef.current = null;
    };
    // Mount once per arcade session; state updates flow via explicit setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Global keyboard shortcuts (H = toggle bottom dock, Enter = quick start/restart)
  useEffect(() => {
    if (mode !== 'arcade') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (showGarage || showChallenges || showCodex || showTrickLab) {
        if (e.code === 'Escape') {
          setShowGarage(false);
          setShowChallenges(false);
          setShowCodex(false);
          setShowTrickLab(false);
        }
        return;
      }
      if (e.code === 'KeyH') {
        setDockCollapsed((prev) => !prev);
      } else if (
        e.code === 'Enter' &&
        (phase === 'menu' || phase === 'gameover')
      ) {
        e.preventDefault();
        engineRef.current?.startRun();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, phase, showGarage, showChallenges, showCodex, showTrickLab]);

  const handleUpgrade = useCallback((key: keyof BoardUpgrades) => {
    setSaved((prev) => {
      const level = prev.upgrades[key];
      if (level >= 5) return prev;
      const cost = UPGRADE_COSTS[level];
      if (prev.shardBank < cost) return prev;
      return {
        ...prev,
        shardBank: prev.shardBank - cost,
        upgrades: {
          ...prev.upgrades,
          [key]: level + 1,
        },
      };
    });
  }, []);

  const handleSelectChassis = useCallback((id: DeckChassisId) => {
    setSaved((prev) => {
      if (prev.unlockedChassis.includes(id)) {
        return {...prev, equippedChassis: id};
      }
      const spec = getChassisSpec(id);
      if (prev.shardBank < spec.unlockCost) return prev;
      return {
        ...prev,
        shardBank: prev.shardBank - spec.unlockCost,
        unlockedChassis: [...prev.unlockedChassis, id],
        equippedChassis: id,
      };
    });
  }, []);

  const handleSelectLivery = useCallback((id: DeckLiveryId) => {
    setSaved((prev) => {
      if (prev.unlockedLiveries.includes(id)) {
        return {...prev, equippedLivery: id};
      }
      const spec = getLiverySpec(id);
      if (prev.shardBank < spec.unlockCost) return prev;
      return {
        ...prev,
        shardBank: prev.shardBank - spec.unlockCost,
        unlockedLiveries: [...prev.unlockedLiveries, id],
        equippedLivery: id,
      };
    });
  }, []);

  const handleClaimMission = useCallback((missionId: string) => {
    const def = MISSION_CATALOG.find((m) => m.id === missionId);
    if (!def) return;
    setSaved((prev) => {
      if (prev.claimedMissionIds.includes(missionId)) return prev;
      if (!prev.completedMissionIds.includes(missionId)) return prev;
      return {
        ...prev,
        shardBank: prev.shardBank + def.rewardShards,
        claimedMissionIds: [...prev.claimedMissionIds, missionId],
      };
    });
  }, []);

  const missionsList = useMemo(
    () =>
      buildMissionList(
        saved.completedMissionIds,
        saved.claimedMissionIds,
        lastRunSnapshot,
      ),
    [saved.completedMissionIds, saved.claimedMissionIds, lastRunSnapshot],
  );

  const claimableMissionsCount = useMemo(
    () => missionsList.filter((m) => m.completed && !m.claimed).length,
    [missionsList],
  );

  const handleSelectRunMode = useCallback((nextMode: RunModeId) => {
    setSaved((prev) => ({...prev, selectedRunMode: nextMode}));
  }, []);

  const handleSelectStartingBiome = useCallback((nextBiome: DistrictId) => {
    setSaved((prev) => ({...prev, startingBiome: nextBiome}));
  }, []);

  const closeAllModals = useCallback(() => {
    setShowGarage(false);
    setShowChallenges(false);
    setShowCodex(false);
    setShowTrickLab(false);
  }, []);

  const handleStartRun = () => {
    closeAllModals();
    engineRef.current?.startRun();
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#080B12] text-slate-100">
      {/* 3D WebGL Viewport Container */}
      {mode === 'arcade' ? (
        <div
          ref={mountRef}
          className="absolute inset-0 h-full w-full"
          aria-label="3D Cyber City Skateboarding Viewport"
        />
      ) : (
        <GenieWorldView
          onBackToArcade={() => {
            setMode('arcade');
            setPhase('menu');
          }}
        />
      )}

      {/* Top Navigation & Minimalist Telemetry Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-5 py-3.5">
        <div className="pointer-events-auto flex items-center gap-6">
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            Skyline Skate
          </span>

          <div
            className="flex items-center gap-1 rounded-lg border border-white/12 bg-[#0b101b]/92 p-1"
            role="tablist"
            aria-label="Experience Mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'arcade'}
              onClick={() => setMode('arcade')}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'arcade'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              3D Arcade
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'genie'}
              onClick={() => setMode('genie')}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'genie'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Live World
            </button>
          </div>
        </div>

        {/* Live Run HUD Strip */}
        {mode === 'arcade' && phase !== 'menu' && (
          <TelemetryHud telemetry={telemetry} />
        )}

        {/* Right Bank & Quick Modal Actions */}
        <div className="pointer-events-auto flex items-center gap-3 text-xs text-slate-300">
          <div className="hidden xl:flex items-center gap-2 font-mono-tabular">
            <span>Best {saved.highScore.toLocaleString()}</span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="text-cyan-400">
              {saved.shardBank.toLocaleString()} Shards
            </span>
          </div>

          {mode === 'arcade' && (
            <>
              <button
                type="button"
                onClick={() => {
                  closeAllModals();
                  setShowTrickLab(true);
                }}
                className="hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/15 bg-[#0b101b]/92 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-300"
              >
                <FlaskConical className="h-3.5 w-3.5 text-cyan-400" />
                Trick Lab
              </button>
              <button
                type="button"
                onClick={() => {
                  closeAllModals();
                  setShowCodex(true);
                }}
                className="hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/15 bg-[#0b101b]/92 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-300"
              >
                <BookOpen className="h-3.5 w-3.5 text-slate-300" />
                Guide
              </button>
              <button
                type="button"
                onClick={() => {
                  closeAllModals();
                  setShowGarage(true);
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/15 bg-[#0b101b]/92 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-cyan-400/50 hover:text-cyan-300"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Garage
              </button>
              <button
                type="button"
                onClick={() => {
                  closeAllModals();
                  setShowChallenges(true);
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/15 bg-[#0b101b]/92 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-amber-400/50 hover:text-amber-300"
              >
                <Award className="h-3.5 w-3.5 text-amber-400" />
                Challenges
                {claimableMissionsCount > 0 && (
                  <span className="font-mono-tabular font-bold text-emerald-400">
                    +{claimableMissionsCount}
                  </span>
                )}
              </button>
            </>
          )}
        </div>
      </header>

      {/* Mobile Compact Score Strip */}
      {mode === 'arcade' && phase !== 'menu' && (
        <div className="pointer-events-none fixed inset-x-4 top-16 z-20 flex items-center justify-between rounded-xl border border-white/12 bg-[#0b101b]/92 px-4 py-2 md:hidden">
          <div className="font-mono-tabular text-sm font-bold text-white">
            {telemetry.score.toLocaleString()} pts
          </div>
          <div className="flex items-center gap-3 font-mono-tabular text-xs">
            <span
              className={
                telemetry.multiplier >= 3
                  ? 'font-bold text-red-400'
                  : telemetry.multiplier === 2
                    ? 'font-bold text-amber-400'
                    : 'text-slate-400'
              }
            >
              {telemetry.multiplier}x
            </span>
            <span className="text-cyan-400">
              {telemetry.shardsCollected} {telemetry.collectibleLabel}
            </span>
            <span className="text-slate-300">{telemetry.speedKmh} km/h</span>
          </div>
        </div>
      )}

      {/* Live Trick & Streak Telemetry Pill-Free Bar */}
      {mode === 'arcade' && phase === 'playing' && (
        <TrickComboBar telemetry={telemetry} />
      )}

      {/* Main Menu Overlay */}
      {mode === 'arcade' && phase === 'menu' && (
        <MainMenuOverlay
          highScore={saved.highScore}
          shardBank={saved.shardBank}
          equippedChassis={saved.equippedChassis}
          selectedRunMode={saved.selectedRunMode}
          startingBiome={saved.startingBiome}
          claimableMissionsCount={claimableMissionsCount}
          dailyClaimed={dailyClaimed}
          onSelectRunMode={handleSelectRunMode}
          onSelectStartingBiome={handleSelectStartingBiome}
          onStartRun={handleStartRun}
          onOpenGarage={() => {
            closeAllModals();
            setShowGarage(true);
          }}
          onOpenChallenges={() => {
            closeAllModals();
            setShowChallenges(true);
          }}
          onOpenCodex={() => {
            closeAllModals();
            setShowCodex(true);
          }}
          onOpenTrickLab={() => {
            closeAllModals();
            setShowTrickLab(true);
          }}
        />
      )}

      {/* Pause Overlay */}
      {mode === 'arcade' && phase === 'paused' && (
        <PauseOverlay
          telemetry={telemetry}
          onResume={() => engineRef.current?.togglePause()}
          onRestart={handleStartRun}
          onMainMenu={() => engineRef.current?.returnToMenu()}
        />
      )}

      {/* Game Over Overlay */}
      {mode === 'arcade' && phase === 'gameover' && (
        <GameOverOverlay
          telemetry={telemetry}
          shardBank={saved.shardBank}
          isNewRecord={isNewRecord}
          claimableMissionsCount={claimableMissionsCount}
          onPlayAgain={handleStartRun}
          onOpenGarage={() => setShowGarage(true)}
          onOpenChallenges={() => setShowChallenges(true)}
        />
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      {mode === 'arcade' && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((prev) => !prev)}
            className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 whitespace-nowrap rounded-t-lg border border-b-0 border-white/12 bg-[#0b101b]/92 px-3 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:text-white"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Show Controls
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Hide Controls
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="pointer-events-auto flex max-w-[94vw] items-center gap-2 rounded-xl border border-white/12 bg-[#0b101b]/92 px-3.5 py-2 shadow-xl">
              {phase === 'playing' || phase === 'paused' ? (
                <>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.steerLeft()}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                    aria-label="Carve Left"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.jump()}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                    aria-label="Ollie Jump"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.duck()}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                    aria-label="Duck Slide"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.steerRight()}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
                    aria-label="Carve Right"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <div className="mx-1 h-6 w-px bg-white/10" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => engineRef.current?.performTrick('flip')}
                    className="hidden sm:inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-cyan-400/25 bg-cyan-500/10 px-3 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Trick (Q)
                  </button>

                  <button
                    type="button"
                    onClick={() => engineRef.current?.togglePause()}
                    className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/12 bg-white/5 px-3 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    {phase === 'paused' ? (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        Resume
                      </>
                    ) : (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        Pause
                      </>
                    )}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleStartRun}
                  className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-cyan-500 px-4 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Start Run
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  setSaved((prev) => ({
                    ...prev,
                    musicEnabled: !prev.musicEnabled,
                  }))
                }
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-slate-200 hover:bg-white/10"
                aria-label={
                  saved.musicEnabled ? 'Disable Synth Music' : 'Enable Synth Music'
                }
              >
                <Music
                  className={`h-4 w-4 ${
                    saved.musicEnabled && !saved.sfxMuted
                      ? 'text-cyan-400'
                      : 'text-slate-500'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() =>
                  setSaved((prev) => ({...prev, sfxMuted: !prev.sfxMuted}))
                }
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-slate-200 hover:bg-white/10"
                aria-label={saved.sfxMuted ? 'Unmute Sound' : 'Mute Sound'}
              >
                {saved.sfxMuted ? (
                  <VolumeX className="h-4 w-4 text-slate-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-cyan-400" />
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Garage & Upgrades Modal */}
      {showGarage && (
        <GarageModal
          upgrades={saved.upgrades}
          shardBank={saved.shardBank}
          equippedChassis={saved.equippedChassis}
          equippedLivery={saved.equippedLivery}
          unlockedChassis={saved.unlockedChassis}
          unlockedLiveries={saved.unlockedLiveries}
          onUpgrade={handleUpgrade}
          onSelectChassis={handleSelectChassis}
          onSelectLivery={handleSelectLivery}
          onClose={() => setShowGarage(false)}
        />
      )}

      {/* High-Score Challenges & Career Modal */}
      {showChallenges && (
        <ChallengesModal
          highScore={saved.highScore}
          missions={missionsList}
          career={saved.career}
          runHistory={saved.runHistory}
          onClaimMission={handleClaimMission}
          onClose={() => setShowChallenges(false)}
        />
      )}

      {/* Field Guide & Sector Codex Modal */}
      {showCodex && (
        <SectorCodexModal onClose={() => setShowCodex(false)} />
      )}

      {/* 3D Trick Lab & High-Score Simulator Modal */}
      {showTrickLab && (
        <TrickLabModal
          chassisId={saved.equippedChassis}
          liveryId={saved.equippedLivery}
          upgrades={saved.upgrades}
          selectedRunMode={saved.selectedRunMode}
          onClose={() => setShowTrickLab(false)}
        />
      )}
    </div>
  );
}
