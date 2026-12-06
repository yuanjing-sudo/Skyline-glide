import type {RunModeId} from './systems/dailyChallenges';

export type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover';

export type AppMode = 'arcade' | 'genie';

export type DeckChassisId =
  | 'viper'
  | 'titan'
  | 'pulse'
  | 'specter'
  | 'apex'
  | 'quantum';

export type DeckLiveryId =
  | 'obsidian'
  | 'solar'
  | 'crimson'
  | 'glacier'
  | 'circuit'
  | 'prism';

export type DistrictId =
  | 'neon_transit'
  | 'night_city'
  | 'slimy_sewer'
  | 'galaxy_run'
  | 'blossom_meadow';

export type BiomeTheme =
  | 'cyber'
  | 'night_city'
  | 'sewer'
  | 'galaxy'
  | 'meadow';

export type TrickName =
  | 'Cyber Kickflip'
  | 'Heelflip Matrix'
  | '360 Mag-Shuvit'
  | 'Indy Rail Grab'
  | 'Overdrive Spin';

export interface BoardUpgrades {
  thrusterLevel: number; // 1..5: Increases base & max board speed
  carveLevel: number; // 1..5: Increases lane switch responsiveness
  magnetLevel: number; // 1..5: Increases digital memory shard pull radius
  capacitorLevel: number; // 1..5: Extends 2x/3x score multiplier duration
  shieldLevel: number; // 1..5: Starting energy shield & cooldown recovery
  gyroLevel: number; // 1..5: Aerial trick speed & trick score bonus
}

export interface CareerStats {
  totalRuns: number;
  totalDistance: number;
  totalShardsMined: number;
  totalTricksLanded: number;
  totalNearMisses: number;
  totalGrindMeters: number;
  highestSpeedKmh: number;
  highestMultiplier: number;
  bestCombo: number;
  bestDistance: number;
}

export interface RunHistoryEntry {
  id: string;
  timestamp: number;
  score: number;
  distance: number;
  shards: number;
  peakSpeedKmh: number;
  peakMultiplier: number;
  tricksLanded: number;
  districtName: string;
  rank: string;
}

export interface MissionProgress {
  id: string;
  title: string;
  description: string;
  metric:
    | 'shards_run'
    | 'distance_run'
    | 'tricks_run'
    | 'nearmiss_run'
    | 'grind_run'
    | 'multiplier_peak'
    | 'score_run'
    | 'speed_tier';
  target: number;
  rewardShards: number;
  current: number;
  completed: boolean;
  claimed: boolean;
}

export interface CalloutEvent {
  id: number;
  label: string;
  points: number;
  tone: 'cyan' | 'amber' | 'red' | 'emerald';
}

export interface RunTelemetry {
  score: number;
  highScore: number;
  distance: number;
  shardsCollected: number;
  totalShardBank: number;
  speedKmh: number;
  speedTier: number; // 1..4
  speedTierLabel: string;
  speedChargeProgress: number; // 0..1
  multiplier: number; // 1, 2, 3, 4, 6
  multiplierTimeLeft: number;
  multiplierMaxTime: number;
  comboCount: number;
  challengeTarget: number;
  challengeRank: string;
  districtId: DistrictId;
  districtName: string;
  districtIndex: number; // 1..5
  districtProgress: number; // 0..1
  biomeTheme: BiomeTheme;
  collectibleLabel: string;
  catapultActive: boolean;
  shieldActive: boolean;
  shieldRechargeProgress: number; // 0..1
  magnetActive: boolean;
  magnetTimeLeft: number;
  isGrinding: boolean;
  grindMeters: number;
  tricksLanded: number;
  nearMisses: number;
  trickScoreTotal: number;
  shardScoreTotal: number;
  distanceScoreTotal: number;
  multiplierBonusTotal: number;
  recentCallout: CalloutEvent | null;
  crashReason: string;
}

export interface SavedGameState {
  highScore: number;
  shardBank: number;
  upgrades: BoardUpgrades;
  equippedChassis: DeckChassisId;
  equippedLivery: DeckLiveryId;
  unlockedChassis: DeckChassisId[];
  unlockedLiveries: DeckLiveryId[];
  career: CareerStats;
  runHistory: RunHistoryEntry[];
  activeMissionIds: string[];
  completedMissionIds: string[];
  claimedMissionIds: string[];
  selectedRunMode: RunModeId;
  startingBiome: DistrictId;
  claimedDailyDates: string[];
  musicEnabled: boolean;
  sfxMuted: boolean;
}

export const DEFAULT_UPGRADES: BoardUpgrades = {
  thrusterLevel: 1,
  carveLevel: 1,
  magnetLevel: 1,
  capacitorLevel: 1,
  shieldLevel: 1,
  gyroLevel: 1,
};

export const DEFAULT_CAREER_STATS: CareerStats = {
  totalRuns: 0,
  totalDistance: 0,
  totalShardsMined: 0,
  totalTricksLanded: 0,
  totalNearMisses: 0,
  totalGrindMeters: 0,
  highestSpeedKmh: 0,
  highestMultiplier: 1,
  bestCombo: 0,
  bestDistance: 0,
};

export const UPGRADE_COSTS = [0, 25, 60, 120, 220];

export const CHALLENGE_TIERS = [
  {rank: 'Bronze', target: 2500},
  {rank: 'Silver', target: 7500},
  {rank: 'Gold', target: 15000},
  {rank: 'Platinum', target: 30000},
  {rank: 'Diamond', target: 50000},
  {rank: 'Apex', target: 85000},
] as const;

export function getChallengeInfo(score: number): {
  rank: string;
  nextTarget: number;
  completedTiers: number;
} {
  for (let i = 0; i < CHALLENGE_TIERS.length; i++) {
    const tier = CHALLENGE_TIERS[i];
    if (score < tier.target) {
      return {
        rank: tier.rank,
        nextTarget: tier.target,
        completedTiers: i,
      };
    }
  }
  return {
    rank: 'Apex Legend',
    nextTarget: 125000,
    completedTiers: CHALLENGE_TIERS.length,
  };
}
