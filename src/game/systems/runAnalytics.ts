import {
  DEFAULT_CAREER_STATS,
  DEFAULT_UPGRADES,
  getChallengeInfo,
  type CareerStats,
  type RunHistoryEntry,
  type SavedGameState,
} from '../types';

export const STORAGE_KEY = 'skyline_skate_save_v2';

export function getDefaultSavedState(): SavedGameState {
  return {
    highScore: 0,
    shardBank: 0,
    upgrades: {...DEFAULT_UPGRADES},
    equippedChassis: 'viper',
    equippedLivery: 'obsidian',
    unlockedChassis: ['viper'],
    unlockedLiveries: ['obsidian'],
    career: {...DEFAULT_CAREER_STATS},
    runHistory: [],
    activeMissionIds: ['shards_25', 'tier_3', 'mult_3'],
    completedMissionIds: [],
    claimedMissionIds: [],
    selectedRunMode: 'standard',
    startingBiome: 'neon_transit',
    claimedDailyDates: [],
    musicEnabled: true,
    sfxMuted: false,
  };
}

export function loadSavedState(): SavedGameState {
  const defaults = getDefaultSavedState();
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem('skyline_skate_save_v1');
    if (!raw) return defaults;

    const parsed = JSON.parse(raw) as Partial<SavedGameState>;
    return {
      highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
      shardBank: typeof parsed.shardBank === 'number' ? parsed.shardBank : 0,
      upgrades: {
        thrusterLevel: parsed.upgrades?.thrusterLevel ?? 1,
        carveLevel: parsed.upgrades?.carveLevel ?? 1,
        magnetLevel: parsed.upgrades?.magnetLevel ?? 1,
        capacitorLevel: parsed.upgrades?.capacitorLevel ?? 1,
        shieldLevel: parsed.upgrades?.shieldLevel ?? 1,
        gyroLevel: parsed.upgrades?.gyroLevel ?? 1,
      },
      equippedChassis: parsed.equippedChassis ?? 'viper',
      equippedLivery: parsed.equippedLivery ?? 'obsidian',
      unlockedChassis: Array.isArray(parsed.unlockedChassis)
        ? parsed.unlockedChassis
        : ['viper'],
      unlockedLiveries: Array.isArray(parsed.unlockedLiveries)
        ? parsed.unlockedLiveries
        : ['obsidian'],
      career: {
        totalRuns: parsed.career?.totalRuns ?? 0,
        totalDistance: parsed.career?.totalDistance ?? 0,
        totalShardsMined: parsed.career?.totalShardsMined ?? 0,
        totalTricksLanded: parsed.career?.totalTricksLanded ?? 0,
        totalNearMisses: parsed.career?.totalNearMisses ?? 0,
        totalGrindMeters: parsed.career?.totalGrindMeters ?? 0,
        highestSpeedKmh: parsed.career?.highestSpeedKmh ?? 0,
        highestMultiplier: parsed.career?.highestMultiplier ?? 1,
        bestCombo: parsed.career?.bestCombo ?? 0,
        bestDistance: parsed.career?.bestDistance ?? 0,
      },
      runHistory: Array.isArray(parsed.runHistory) ? parsed.runHistory : [],
      activeMissionIds: Array.isArray(parsed.activeMissionIds)
        ? parsed.activeMissionIds
        : defaults.activeMissionIds,
      completedMissionIds: Array.isArray(parsed.completedMissionIds)
        ? parsed.completedMissionIds
        : [],
      claimedMissionIds: Array.isArray(parsed.claimedMissionIds)
        ? parsed.claimedMissionIds
        : [],
      selectedRunMode: parsed.selectedRunMode ?? 'standard',
      startingBiome: parsed.startingBiome ?? 'neon_transit',
      claimedDailyDates: Array.isArray(parsed.claimedDailyDates)
        ? parsed.claimedDailyDates
        : [],
      musicEnabled: parsed.musicEnabled ?? true,
      sfxMuted: parsed.sfxMuted ?? false,
    };
  } catch {
    return defaults;
  }
}

export function saveGameState(state: SavedGameState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota exceptions
  }
}

export function mergeCareerStats(
  prev: CareerStats,
  run: {
    distance: number;
    shards: number;
    tricks: number;
    nearMisses: number;
    grindMeters: number;
    peakSpeedKmh: number;
    peakMultiplier: number;
    peakCombo: number;
  },
): CareerStats {
  return {
    totalRuns: prev.totalRuns + 1,
    totalDistance: prev.totalDistance + Math.floor(run.distance),
    totalShardsMined: prev.totalShardsMined + run.shards,
    totalTricksLanded: prev.totalTricksLanded + run.tricks,
    totalNearMisses: prev.totalNearMisses + run.nearMisses,
    totalGrindMeters: prev.totalGrindMeters + Math.floor(run.grindMeters),
    highestSpeedKmh: Math.max(prev.highestSpeedKmh, run.peakSpeedKmh),
    highestMultiplier: Math.max(prev.highestMultiplier, run.peakMultiplier),
    bestCombo: Math.max(prev.bestCombo, run.peakCombo),
    bestDistance: Math.max(prev.bestDistance, Math.floor(run.distance)),
  };
}

export function createRunHistoryEntry(run: {
  score: number;
  distance: number;
  shards: number;
  peakSpeedKmh: number;
  peakMultiplier: number;
  tricksLanded: number;
  districtName: string;
}): RunHistoryEntry {
  const challenge = getChallengeInfo(run.score);
  return {
    id: `run_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    timestamp: Date.now(),
    score: Math.floor(run.score),
    distance: Math.floor(run.distance),
    shards: run.shards,
    peakSpeedKmh: run.peakSpeedKmh,
    peakMultiplier: run.peakMultiplier,
    tricksLanded: run.tricksLanded,
    districtName: run.districtName,
    rank: challenge.rank,
  };
}
