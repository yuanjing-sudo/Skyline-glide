import type {MissionProgress} from '../types';

export interface MissionDefinition {
  id: string;
  title: string;
  description: string;
  metric: MissionProgress['metric'];
  target: number;
  rewardShards: number;
}

export const MISSION_CATALOG: MissionDefinition[] = [
  {
    id: 'shards_25',
    title: 'Memory Harvester',
    description: 'Collect 25 Digital Memory Shards in a single run.',
    metric: 'shards_run',
    target: 25,
    rewardShards: 18,
  },
  {
    id: 'tier_3',
    title: 'Hyper Velocity',
    description: 'Charge your board up to Speed Tier 3 (Hyper) in one run.',
    metric: 'speed_tier',
    target: 3,
    rewardShards: 22,
  },
  {
    id: 'mult_3',
    title: 'Triple Yield',
    description: 'Activate a 3x or higher score multiplier during a run.',
    metric: 'multiplier_peak',
    target: 3,
    rewardShards: 20,
  },
  {
    id: 'tricks_4',
    title: 'Skyrail Stylist',
    description: 'Land 4 aerial board tricks in a single run.',
    metric: 'tricks_run',
    target: 4,
    rewardShards: 24,
  },
  {
    id: 'grind_80',
    title: 'Sparks on Steel',
    description: 'Grind 80 meters across skyrails or cyber tram roofs.',
    metric: 'grind_run',
    target: 80,
    rewardShards: 26,
  },
  {
    id: 'nearmiss_3',
    title: 'Razor Carve',
    description: 'Execute 3 Near-Miss carves past oncoming obstacles.',
    metric: 'nearmiss_run',
    target: 3,
    rewardShards: 28,
  },
  {
    id: 'dist_700',
    title: 'Foundry Crossing',
    description: 'Travel 700 meters to enter Sector 02 Data Foundry.',
    metric: 'distance_run',
    target: 700,
    rewardShards: 32,
  },
  {
    id: 'mult_6',
    title: 'Overcharge Synergy',
    description: 'Stack a 2x and 3x pickup together for a 6x multiplier.',
    metric: 'multiplier_peak',
    target: 6,
    rewardShards: 45,
  },
  {
    id: 'score_15k',
    title: 'Gold Challenge Runner',
    description: 'Score 15,000 points in a single high-score challenge run.',
    metric: 'score_run',
    target: 15000,
    rewardShards: 50,
  },
  {
    id: 'shards_70',
    title: 'Core Overflow',
    description: 'Collect 70 Digital Memory Shards in a single run.',
    metric: 'shards_run',
    target: 70,
    rewardShards: 60,
  },
  {
    id: 'dist_1600',
    title: 'Orbital Ascent',
    description: 'Reach 1,600 meters to enter Sector 03 Orbital Spire.',
    metric: 'distance_run',
    target: 1600,
    rewardShards: 70,
  },
  {
    id: 'score_35k',
    title: 'Apex Challenger',
    description: 'Break 35,000 points in a single run.',
    metric: 'score_run',
    target: 35000,
    rewardShards: 95,
  },
];

export interface RunMetricSnapshot {
  shardsCollected: number;
  distance: number;
  tricksLanded: number;
  nearMisses: number;
  grindMeters: number;
  peakMultiplier: number;
  score: number;
  peakSpeedTier: number;
}

export function getMissionValue(
  metric: MissionProgress['metric'],
  snap: RunMetricSnapshot,
): number {
  switch (metric) {
    case 'shards_run':
      return snap.shardsCollected;
    case 'distance_run':
      return snap.distance;
    case 'tricks_run':
      return snap.tricksLanded;
    case 'nearmiss_run':
      return snap.nearMisses;
    case 'grind_run':
      return Math.floor(snap.grindMeters);
    case 'multiplier_peak':
      return snap.peakMultiplier;
    case 'score_run':
      return snap.score;
    case 'speed_tier':
      return snap.peakSpeedTier;
  }
}

export function selectActiveMissions(
  claimedIds: string[],
  count = 3,
): MissionDefinition[] {
  const claimedSet = new Set(claimedIds);
  const available = MISSION_CATALOG.filter((m) => !claimedSet.has(m.id));
  if (available.length >= count) {
    return available.slice(0, count);
  }
  return MISSION_CATALOG.slice(-count);
}

export function buildMissionList(
  completedIds: string[],
  claimedIds: string[],
  lastRunSnap?: RunMetricSnapshot,
): MissionProgress[] {
  const completedSet = new Set(completedIds);
  const claimedSet = new Set(claimedIds);

  return MISSION_CATALOG.map((def) => {
    const isCompleted = completedSet.has(def.id);
    const isClaimed = claimedSet.has(def.id);
    const liveVal = lastRunSnap ? getMissionValue(def.metric, lastRunSnap) : 0;
    const current = isCompleted ? def.target : Math.min(def.target, liveVal);
    return {
      ...def,
      current,
      completed: isCompleted || liveVal >= def.target,
      claimed: isClaimed,
    };
  });
}
